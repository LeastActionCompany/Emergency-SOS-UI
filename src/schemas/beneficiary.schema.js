import mongoose from "mongoose";
import { BeneficiaryStatus } from "../common/constants/enums.js";

const { Schema } = mongoose;

export const beneficiarySchema = new Schema(
  {
    createdByUserId: { type: Schema.Types.ObjectId, ref: "User" },
    caretakerId: { type: Schema.Types.ObjectId, ref: "CaretakerProfile" },
    ngoId: { type: Schema.Types.ObjectId, ref: "NgoProfile" },
    fullName: { type: String, required: true },
    age: { type: Number, required: true, min: 0 },
    gender: { type: String, required: true },
    medicalCondition: { type: String, required: true },
    story: { type: String, required: true },
    diaperNeededPerMonth: { type: Number, required: true, min: 1 },
    currentCollected: { type: Number, default: 0 },
    requiredAmount: { type: Number, required: true, min: 0 },
    profilePhoto: String,
    medicalDocuments: { type: [String], default: [] },
    verifiedBadge: { type: Boolean, default: false },
    status: {
      type: String,
      enum: Object.values(BeneficiaryStatus),
      default: BeneficiaryStatus.DRAFT,
    },
  },
  { timestamps: true },
);
