import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export function getEnv() {
  return {
    port: Number(process.env.PORT || 3000),
    mongoUri:
      process.env.MONGO_URI ||
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/guardian-diaper",
    jwtSecret: process.env.JWT_SECRET || "guardian-diaper-secret",
    jwtAccessTtl: process.env.JWT_ACCESS_TTL || "1d",
    jwtRefreshTtl: process.env.JWT_REFRESH_TTL || "7d",
    clientUrl: process.env.CLIENT_URL || "*",
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
    razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
    smtpHost: process.env.SMTP_HOST || "",
    smtpPort: Number(process.env.SMTP_PORT || 587),
    smtpSecure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    smtpUser: process.env.SMTP_USER || "",
    smtpPass: process.env.SMTP_PASS || "",
    smtpFrom: process.env.SMTP_FROM || process.env.SMTP_USER || "",
    adminEmail: process.env.ADMIN_EMAIL || "",
    otpExpiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES || 10),
    otpResendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60),
    googleClientIds: String(process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    googleHostedDomain: process.env.GOOGLE_HOSTED_DOMAIN || "",
  };
}
