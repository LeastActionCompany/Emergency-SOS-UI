import mongoose from "mongoose";

const { Schema } = mongoose;

export const otpSchema = new Schema(
  {
    identifier: { type: String, required: true, trim: true, index: true },
    purpose: {
      type: String,
      required: true,
      enum: ["EMAIL_VERIFICATION", "LOGIN", "PASSWORD_RESET"],
    },
    codeHash: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    expiresAt: { type: Date, required: true, expires: 0 },
    attempts: { type: Number, default: 0 },
    consumedAt: Date,
  },
  { timestamps: true },
);
