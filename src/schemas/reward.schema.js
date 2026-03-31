import mongoose from "mongoose";

const { Schema } = mongoose;

export const rewardSchema = new Schema(
  {
    donorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    badgeType: { type: String, required: true },
    milestoneAmount: { type: Number, required: true, min: 0 },
    achievedAt: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);
