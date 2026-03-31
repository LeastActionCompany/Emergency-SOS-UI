import mongoose from "mongoose";
import { DonationType, PaymentStatus } from "../common/constants/enums.js";

const { Schema } = mongoose;

export const donationSchema = new Schema(
  {
    donorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    beneficiaryId: { type: Schema.Types.ObjectId, ref: "Beneficiary", required: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },
    donationType: {
      type: String,
      enum: Object.values(DonationType),
      default: DonationType.ONE_TIME,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(PaymentStatus),
      default: PaymentStatus.PENDING,
    },
    paymentId: String,
    gateway: { type: String, default: "RAZORPAY" },
    razorpayOrderId: String,
    razorpaySignature: String,
    receipt: String,
    paidAt: Date,
    anonymous: { type: Boolean, default: false },
    recurringIntervalDays: Number,
    donorSnapshot: {
      name: String,
      email: String,
      phone: String,
    },
    notes: {
      message: String,
      purpose: String,
    },
    notifications: {
      donorReceiptSent: { type: Boolean, default: false },
      receiverNoticeSent: { type: Boolean, default: false },
      adminNoticeSent: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);
