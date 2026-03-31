import crypto from "node:crypto";
import { getEnv } from "../config/env.js";
import { OtpToken } from "../models/index.js";
import { httpError } from "../common/utils/http-error.js";

function normalizeIdentifier(identifier) {
  return String(identifier || "").trim().toLowerCase();
}

function hashOtp(identifier, otp) {
  return crypto
    .createHash("sha256")
    .update(`${normalizeIdentifier(identifier)}:${otp}:${getEnv().jwtSecret}`)
    .digest("hex");
}

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export async function issueOtp({ identifier, purpose, userId }) {
  const env = getEnv();
  const normalizedIdentifier = normalizeIdentifier(identifier);

  if (!normalizedIdentifier.includes("@")) {
    throw httpError(400, "Email OTP requires a valid email address");
  }

  const latest = await OtpToken.findOne({
    identifier: normalizedIdentifier,
    purpose,
    consumedAt: null,
  }).sort({ createdAt: -1 });

  if (latest) {
    const cooldownEndsAt =
      latest.createdAt.getTime() + env.otpResendCooldownSeconds * 1000;

    if (cooldownEndsAt > Date.now()) {
      throw httpError(
        429,
        `Please wait ${env.otpResendCooldownSeconds} seconds before requesting another OTP`,
      );
    }
  }

  const otp = generateOtp();
  await OtpToken.updateMany(
    { identifier: normalizedIdentifier, purpose, consumedAt: null },
    { consumedAt: new Date() },
  );

  await OtpToken.create({
    identifier: normalizedIdentifier,
    purpose,
    userId,
    codeHash: hashOtp(normalizedIdentifier, otp),
    expiresAt: new Date(Date.now() + env.otpExpiryMinutes * 60 * 1000),
  });

  return {
    otp,
    identifier: normalizedIdentifier,
    expiresInMinutes: env.otpExpiryMinutes,
  };
}

export async function consumeOtp({ identifier, purpose, otp }) {
  const normalizedIdentifier = normalizeIdentifier(identifier);
  const record = await OtpToken.findOne({
    identifier: normalizedIdentifier,
    purpose,
    consumedAt: null,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!record) {
    throw httpError(401, "OTP expired or not found");
  }

  const incomingHash = hashOtp(normalizedIdentifier, otp);
  if (incomingHash !== record.codeHash) {
    record.attempts += 1;
    await record.save();
    throw httpError(401, "Invalid OTP");
  }

  record.consumedAt = new Date();
  await record.save();

  return record;
}
