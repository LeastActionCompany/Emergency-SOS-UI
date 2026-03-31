import mongoose from "mongoose";
import { Role } from "../common/constants/enums.js";

const { Schema } = mongoose;

export const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    phone: { type: String, trim: true, unique: true, sparse: true },
    password: { type: String, required: true },
    role: { type: String, enum: Object.values(Role), default: Role.DONOR },
    authProvider: { type: String, default: "LOCAL" },
    googleSub: { type: String, unique: true, sparse: true },
    profileImage: String,
    isVerified: { type: Boolean, default: false },
    emailVerifiedAt: Date,
    isBlocked: { type: Boolean, default: false },
    lastLoginAt: Date,
  },
  { timestamps: true },
);
