import mongoose from "mongoose";

const { Schema } = mongoose;

export const ngoProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    ngoName: { type: String, required: true, trim: true },
    registrationNumber: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    documents: { type: [String], default: [] },
    isApproved: { type: Boolean, default: false },
    monthlyNeedEstimate: { type: Number, default: 0 },
    supportedRegions: { type: [String], default: [] },
    notes: String,
  },
  { timestamps: true },
);
