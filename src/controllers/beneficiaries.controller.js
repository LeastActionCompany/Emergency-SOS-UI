import { httpError } from "../common/utils/http-error.js";

export async function listBeneficiaries(req, res) {
  const { Beneficiary } = req.ctx;
  const filter = {};

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    filter.$or = [
      { fullName: { $regex: req.query.search, $options: "i" } },
      { story: { $regex: req.query.search, $options: "i" } },
      { medicalCondition: { $regex: req.query.search, $options: "i" } },
    ];
  }

  if (req.query.mine === "true") {
    filter.createdByUserId = req.user.sub;
  }

  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 100);

  const [items, total] = await Promise.all([
    Beneficiary.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Beneficiary.countDocuments(filter),
  ]);

  res.json({
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function getBeneficiary(req, res) {
  const { Beneficiary } = req.ctx;
  const beneficiary = await Beneficiary.findById(req.params.id);

  if (!beneficiary) {
    throw httpError(404, "Beneficiary not found");
  }

  res.json(beneficiary);
}

export async function createBeneficiary(req, res) {
  const { Beneficiary, NgoProfile, CaretakerProfile } = req.ctx;
  const payload = {
    ...req.body,
    createdByUserId: req.user.sub,
    currentCollected: 0,
    medicalDocuments: req.body.medicalDocuments || [],
    profilePhoto: req.body.profilePhoto || req.body.photo,
    fullName: req.body.fullName || req.body.name,
    diaperNeededPerMonth:
      req.body.diaperNeededPerMonth || req.body.diapersPerMonth,
    requiredAmount:
      req.body.requiredAmount ||
      Number(req.body.diaperNeededPerMonth || req.body.diapersPerMonth || 0) * 10,
    story: req.body.story || req.body.medicalCondition || "Needs diaper support",
    gender: req.body.gender || "UNSPECIFIED",
  };

  if (req.user.role === "NGO") {
    const ngoProfile = await NgoProfile.findOne({ userId: req.user.sub });
    if (ngoProfile) {
      payload.ngoId = ngoProfile._id;
    }
  }

  if (["CARETAKER", "SPECIAL_CHILD_GUARDIAN"].includes(req.user.role)) {
    const caretakerProfile = await CaretakerProfile.findOne({ userId: req.user.sub });
    if (caretakerProfile) {
      payload.caretakerId = caretakerProfile._id;
    }
  }

  const beneficiary = await Beneficiary.create(payload);
  res.status(201).json(beneficiary);
}

export async function updateBeneficiary(req, res) {
  const { Beneficiary } = req.ctx;
  const updates = {
    ...req.body,
    ...(req.body.name ? { fullName: req.body.name } : {}),
    ...(req.body.diapersPerMonth
      ? { diaperNeededPerMonth: req.body.diapersPerMonth }
      : {}),
    ...(req.body.photo ? { profilePhoto: req.body.photo } : {}),
  };

  const updated = await Beneficiary.findByIdAndUpdate(req.params.id, updates, {
    new: true,
  });

  if (!updated) {
    throw httpError(404, "Beneficiary not found");
  }

  res.json(updated);
}

export async function deleteBeneficiary(req, res) {
  const { Beneficiary } = req.ctx;
  const deleted = await Beneficiary.findByIdAndDelete(req.params.id);

  if (!deleted) {
    throw httpError(404, "Beneficiary not found");
  }

  res.json({ deleted: true, id: req.params.id });
}
