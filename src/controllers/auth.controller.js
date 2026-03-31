import { getEnv } from "../config/env.js";
import { httpError } from "../common/utils/http-error.js";
import { pickIdentifierQuery } from "../common/utils/pick-identifier-query.js";
import { consumeOtp, issueOtp } from "../services/otp.service.js";
import { sendOtpEmail, sendWelcomeEmail } from "../services/mail.service.js";
import { verifyGoogleIdToken } from "../services/google-auth.service.js";

export async function signup(req, res) {
  const { User, Role, bcrypt, sanitizeUser, signTokens } = req.ctx;
  const { fullName, email, phone, password, role = Role.DONOR, profileImage } = req.body;

  if (!fullName || !password || (!email && !phone)) {
    throw httpError(400, "fullName, password, and email or phone are required");
  }

  if ([Role.ADMIN, Role.SUPER_ADMIN].includes(role)) {
    throw httpError(409, "Admin roles cannot be self-registered");
  }

  const duplicate = await User.findOne({
    $or: [
      ...(email ? [{ email: email.toLowerCase() }] : []),
      ...(phone ? [{ phone }] : []),
    ],
  });

  if (duplicate) {
    throw httpError(409, "A user with this email or phone already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    fullName,
    email: email?.toLowerCase(),
    phone,
    password: hashedPassword,
    role,
    profileImage,
    isVerified: false,
    isBlocked: false,
  });

  let otpMeta = null;
  let otpMailResult = null;
  if (user.email) {
    otpMeta = await issueOtp({
      identifier: user.email,
      purpose: "EMAIL_VERIFICATION",
      userId: user._id,
    });

    otpMailResult = await sendOtpEmail({
      to: user.email,
      otp: otpMeta.otp,
      purpose: "EMAIL_VERIFICATION",
      expiresInMinutes: otpMeta.expiresInMinutes,
    });
  }

  res.status(201).json({
    ...signTokens(user),
    user: sanitizeUser(user),
    verificationRequired: Boolean(user.email),
    otpSent: Boolean(otpMailResult?.sent),
  });
}

export async function login(req, res) {
  const { User, bcrypt, sanitizeUser, signTokens } = req.ctx;
  const { identifier, password } = req.body;
  const user = await User.findOne({ $or: pickIdentifierQuery(identifier || "") });

  if (!user || user.isBlocked) {
    throw httpError(401, "Invalid credentials");
  }

  const isValid = await bcrypt.compare(password || "", user.password);
  if (!isValid) {
    throw httpError(401, "Invalid credentials");
  }

  if (user.email && !user.isVerified) {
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

    return res.status(403).json({
      message: "Account is not verified. A verification OTP has been sent to email.",
      verificationRequired: true,
      otpSent: Boolean(otpMailResult?.sent),
      identifier: user.email,
    });
  }

  user.lastLoginAt = new Date();
  await user.save();

  res.json({
    ...signTokens(user),
    user: sanitizeUser(user),
  });
}

export async function sendOtp(req, res) {
  const { User } = req.ctx;
  const { identifier, purpose = "EMAIL_VERIFICATION" } = req.body;
  const normalizedIdentifier = String(identifier || "").trim().toLowerCase();

  if (!normalizedIdentifier) {
    throw httpError(400, "identifier is required");
  }

  const user = await User.findOne({
    $or: pickIdentifierQuery(normalizedIdentifier),
  });

  if (purpose === "PASSWORD_RESET" && !user) {
    throw httpError(404, "User not found");
  }

  const otpMeta = await issueOtp({
    identifier: normalizedIdentifier,
    purpose,
    userId: user?._id,
  });

  const otpMailResult = await sendOtpEmail({
    to: normalizedIdentifier,
    otp: otpMeta.otp,
    purpose,
    expiresInMinutes: otpMeta.expiresInMinutes,
  });

  res.json({
    message: "OTP sent successfully",
    identifier: normalizedIdentifier,
    purpose,
    expiresInMinutes: otpMeta.expiresInMinutes,
    otpSent: Boolean(otpMailResult?.sent),
  });
}

export async function verifyOtp(req, res) {
  const { User, Role, bcrypt, sanitizeUser, signTokens } = req.ctx;
  const {
    identifier,
    otp,
    fullName,
    purpose = "EMAIL_VERIFICATION",
  } = req.body;

  await consumeOtp({ identifier, purpose, otp });

  let user = await User.findOne({ $or: pickIdentifierQuery(identifier || "") });
  if (!user) {
    const password = await bcrypt.hash("otp-session-password", 10);
    user = await User.create({
      fullName: fullName || "Guardian User",
      email: identifier?.includes("@") ? identifier.toLowerCase() : undefined,
      phone: identifier?.includes("@") ? undefined : identifier,
      password,
      role: Role.DONOR,
      isVerified: true,
      emailVerifiedAt: new Date(),
    });
    if (user.email) {
      await sendWelcomeEmail({ to: user.email, fullName: user.fullName });
    }
  } else if (!user.isVerified && purpose !== "PASSWORD_RESET") {
    user.isVerified = true;
    user.emailVerifiedAt = new Date();
    await user.save();

    if (user.email) {
      await sendWelcomeEmail({ to: user.email, fullName: user.fullName });
    }
  }

  res.json({
    ...signTokens(user),
    user: sanitizeUser(user),
  });
}

export async function googleLogin(req, res) {
  const { User, Role, bcrypt, sanitizeUser, signTokens } = req.ctx;
  const { idToken, role = Role.DONOR } = req.body;

  if ([Role.ADMIN, Role.SUPER_ADMIN].includes(role)) {
    throw httpError(409, "Admin roles cannot be self-registered");
  }

  const googleProfile = await verifyGoogleIdToken(idToken);

  let user = await User.findOne({
    $or: [{ googleSub: googleProfile.sub }, { email: googleProfile.email }],
  });

  if (!user) {
    user = await User.create({
      fullName: googleProfile.fullName,
      email: googleProfile.email,
      password: await bcrypt.hash("google-oauth-placeholder", 10),
      role,
      authProvider: "GOOGLE",
      googleSub: googleProfile.sub,
      profileImage: googleProfile.profileImage,
      isVerified: true,
      emailVerifiedAt: new Date(),
    });
  } else {
    if (user.isBlocked) {
      throw httpError(403, "This user account is blocked");
    }

    user.googleSub = user.googleSub || googleProfile.sub;
    user.authProvider = user.authProvider || "GOOGLE";
    user.email = googleProfile.email;
    user.fullName = user.fullName || googleProfile.fullName;
    user.profileImage = googleProfile.profileImage || user.profileImage;
    user.isVerified = true;
    user.emailVerifiedAt = user.emailVerifiedAt || new Date();
    user.lastLoginAt = new Date();
    await user.save();
  }

  res.json({
    ...signTokens(user),
    user: sanitizeUser(user),
  });
}

export async function refreshToken(req, res) {
  const { User, jwt, sanitizeUser, signTokens } = req.ctx;
  const { refreshToken: token } = req.body;

  try {
    const payload = jwt.verify(token, getEnv().jwtSecret);
    const user = await User.findById(payload.sub);

    if (!user) {
      throw httpError(401, "Invalid refresh token");
    }

    res.json({
      ...signTokens(user),
      user: sanitizeUser(user),
    });
  } catch {
    throw httpError(401, "Invalid refresh token");
  }
}

export async function forgotPassword(req, res) {
  const { User } = req.ctx;
  const { identifier } = req.body;

  if (!identifier) {
    throw httpError(400, "identifier is required");
  }

  const normalizedIdentifier = String(identifier).trim().toLowerCase();
  const user = await User.findOne({ $or: pickIdentifierQuery(normalizedIdentifier) });

  if (!user || !user.email) {
    throw httpError(404, "User with email not found");
  }

  const otpMeta = await issueOtp({
    identifier: user.email,
    purpose: "PASSWORD_RESET",
    userId: user._id,
  });

  const otpMailResult = await sendOtpEmail({
    to: user.email,
    otp: otpMeta.otp,
    purpose: "PASSWORD_RESET",
    expiresInMinutes: otpMeta.expiresInMinutes,
  });

  res.json({
    message: "Password reset OTP sent successfully",
    identifier: user.email,
    expiresInMinutes: otpMeta.expiresInMinutes,
    otpSent: Boolean(otpMailResult?.sent),
  });
}

export async function resetPassword(req, res) {
  const { User, bcrypt } = req.ctx;
  const { identifier, otp, newPassword } = req.body;

  if (!identifier || !otp || !newPassword) {
    throw httpError(400, "identifier, otp and newPassword are required");
  }

  await consumeOtp({
    identifier,
    purpose: "PASSWORD_RESET",
    otp,
  });

  const user = await User.findOne({
    $or: pickIdentifierQuery(String(identifier).trim().toLowerCase()),
  });

  if (!user) {
    throw httpError(404, "User not found");
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({
    message: "Password reset successfully",
  });
}
