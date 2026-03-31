import {
  Beneficiary,
  CaretakerProfile,
  NgoProfile,
  Role,
  User,
} from "../src/models/index.js";
import {
  bcrypt,
  sanitizeUser,
  signTokens,
} from "../src/common/middleware/auth.js";
import { issueOtp } from "../src/services/otp.service.js";
import { sendOtpEmail } from "../src/services/mail.service.js";

function mapLegacyRole(role = "caretaker") {
  const normalized = String(role).toUpperCase();

  if (normalized === "NGO") {
    return Role.NGO;
  }

  if (normalized === "SPECIAL_CHILD_GUARDIAN") {
    return Role.SPECIAL_CHILD_GUARDIAN;
  }

  return Role.CARETAKER;
}

export async function createCaretaker(req, res) {
  try {
    const {
      name,
      fullName,
      email,
      phone,
      password,
      role,
      organizationName,
      ngoName,
      registrationNumber,
      relationType,
      patientCount,
      address,
      city,
      state,
      supportedRegions,
      monthlyNeedEstimate,
      notes,
      idProof,
    } = req.body;

    if (!(fullName || name) || (!email && !phone)) {
      return res.status(400).json({
        message: "name/fullName and either email or phone are required",
      });
    }

    const resolvedRole = mapLegacyRole(role);
    const existingUser = await User.findOne({
      $or: [
        ...(email ? [{ email: email.toLowerCase() }] : []),
        ...(phone ? [{ phone }] : []),
      ],
    });

    if (existingUser) {
      return res.status(409).json({ message: "User with this email or phone already exists" });
    }

    const generatedPassword =
      password || `Temp@${Math.random().toString(36).slice(-8)}1`;
    const hashedPassword = await bcrypt.hash(generatedPassword, 10);

    const user = await User.create({
      fullName: fullName || name,
      email: email?.toLowerCase(),
      phone,
      password: hashedPassword,
      role: resolvedRole,
      isVerified: false,
    });

    let profile;
    if (resolvedRole === Role.NGO) {
      profile = await NgoProfile.create({
        userId: user._id,
        ngoName: ngoName || organizationName || fullName || name,
        registrationNumber: registrationNumber || `NGO-${Date.now()}`,
        address: address || "Not provided",
        city: city || "Not provided",
        state: state || "Not provided",
        supportedRegions: supportedRegions || [],
        monthlyNeedEstimate: monthlyNeedEstimate || 0,
        notes,
      });
    } else {
      profile = await CaretakerProfile.create({
        userId: user._id,
        relationType: relationType || "Caretaker",
        patientCount: patientCount || 1,
        address: address || "Not provided",
        idProof,
      });
    }

    let otpSent = false;
    if (user.email) {
      const otpMeta = await issueOtp({
        identifier: user.email,
        purpose: "EMAIL_VERIFICATION",
        userId: user._id,
      });

      const otpMailResult = await sendOtpEmail({
        to: user.email,
        otp: otpMeta.otp,
        purpose: "EMAIL_VERIFICATION",
        expiresInMinutes: otpMeta.expiresInMinutes,
      });

      otpSent = Boolean(otpMailResult?.sent);
    }

    return res.status(201).json({
      message: "Account created successfully",
      user: sanitizeUser(user),
      profile,
      ...signTokens(user),
      verificationRequired: Boolean(user.email),
      otpSent,
      ...(password ? {} : { temporaryPassword: generatedPassword }),
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function addBeneficiary(req, res) {
  try {
    const payload = {
      fullName: req.body.fullName || req.body.name,
      age: req.body.age,
      gender: req.body.gender || "UNSPECIFIED",
      medicalCondition: req.body.medicalCondition,
      story: req.body.story || req.body.medicalCondition || "Needs diaper support",
      diaperNeededPerMonth:
        req.body.diaperNeededPerMonth || req.body.diapersPerMonth,
      requiredAmount:
        req.body.requiredAmount ||
        Number(req.body.diaperNeededPerMonth || req.body.diapersPerMonth || 0) * 10,
      profilePhoto: req.file ? req.file.path : req.body.profilePhoto || req.body.photo,
      createdByUserId: req.user.sub,
      currentCollected: 0,
    };

    const [ngoProfile, caretakerProfile] = await Promise.all([
      NgoProfile.findOne({ userId: req.user.sub }),
      CaretakerProfile.findOne({ userId: req.user.sub }),
    ]);

    if (ngoProfile) {
      payload.ngoId = ngoProfile._id;
    }

    if (caretakerProfile) {
      payload.caretakerId = caretakerProfile._id;
    }

    const beneficiary = await Beneficiary.create(payload);

    return res.status(201).json({
      message: "Beneficiary added successfully",
      data: beneficiary,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function uploadDocuments(req, res) {
  try {
    const filePath = req.file?.path;
    if (!filePath) {
      return res.status(400).json({ message: "File upload is required" });
    }

    if (req.user.role === Role.NGO) {
      const ngoProfile = await NgoProfile.findOneAndUpdate(
        { userId: req.user.sub },
        { $addToSet: { documents: filePath } },
        { returnDocument: "after" },
      );

      if (!ngoProfile) {
        return res.status(404).json({ message: "NGO profile not found" });
      }

      return res.json({ message: "Document uploaded", data: ngoProfile });
    }

    const caretakerProfile = await CaretakerProfile.findOneAndUpdate(
      { userId: req.user.sub },
      {
        $push: {
          documents: {
            docType: req.body.docType || "GENERAL",
            fileUrl: filePath,
          },
        },
        ...(req.body.docType === "ID_PROOF" ? { idProof: filePath } : {}),
      },
      { returnDocument: "after" },
    );

    if (!caretakerProfile) {
      return res.status(404).json({ message: "Caretaker profile not found" });
    }

    return res.json({ message: "Document uploaded", data: caretakerProfile });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function updateBeneficiary(req, res) {
  try {
    const updated = await Beneficiary.findOneAndUpdate(
      { _id: req.params.id, createdByUserId: req.user.sub },
      {
        ...req.body,
        ...(req.body.name ? { fullName: req.body.name } : {}),
        ...(req.body.diapersPerMonth
          ? { diaperNeededPerMonth: req.body.diapersPerMonth }
          : {}),
      },
      { returnDocument: "after" },
    );

    if (!updated) {
      return res.status(404).json({ message: "Beneficiary not found" });
    }

    return res.json({
      message: "Updated successfully",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export async function getMyBeneficiaries(req, res) {
  try {
    const data = await Beneficiary.find({
      createdByUserId: req.user.sub,
    }).sort({ createdAt: -1 });

    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
