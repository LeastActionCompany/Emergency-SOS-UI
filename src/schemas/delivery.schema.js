import mongoose from "mongoose";
import { DeliveryStatus } from "../common/constants/enums.js";

const { Schema } = mongoose;

export const deliverySchema = new Schema(
  {
    donationId: { type: Schema.Types.ObjectId, ref: "Donation", required: true },
    beneficiaryId: { type: Schema.Types.ObjectId, ref: "Beneficiary", required: true },
    status: {
      type: String,
      enum: Object.values(DeliveryStatus),
      default: DeliveryStatus.PENDING,
    },
    expectedDate: Date,
    deliveredDate: Date,
    proofImage: String,
    remarks: String,
  },
  { timestamps: true },
);
