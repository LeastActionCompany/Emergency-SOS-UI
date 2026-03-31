import mongoose from "mongoose";

const { Schema } = mongoose;

export const webhookEventSchema = new Schema(
  {
    provider: { type: String, required: true },
    eventId: { type: String, required: true, unique: true },
    eventType: { type: String, required: true },
    donationId: { type: Schema.Types.ObjectId, ref: "Donation" },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
