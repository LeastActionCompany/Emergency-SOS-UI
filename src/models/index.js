import mongoose from "mongoose";
import {
  Role,
  BeneficiaryStatus,
  DonationType,
  PaymentStatus,
  DeliveryStatus,
} from "../common/constants/enums.js";
import { userSchema } from "../schemas/user.schema.js";
import { ngoProfileSchema } from "../schemas/ngo.schema.js";
import { caretakerProfileSchema } from "../schemas/caretaker.schema.js";
import { beneficiarySchema } from "../schemas/beneficiary.schema.js";
import { donationSchema } from "../schemas/donation.schema.js";
import { deliverySchema } from "../schemas/delivery.schema.js";
import { rewardSchema } from "../schemas/reward.schema.js";
import { otpSchema } from "../schemas/otp.schema.js";
import { webhookEventSchema } from "../schemas/webhook-event.schema.js";

export const User = mongoose.models.User || mongoose.model("User", userSchema);
export const NgoProfile =
  mongoose.models.NgoProfile || mongoose.model("NgoProfile", ngoProfileSchema);
export const CaretakerProfile =
  mongoose.models.CaretakerProfile ||
  mongoose.model("CaretakerProfile", caretakerProfileSchema);
export const Beneficiary =
  mongoose.models.Beneficiary || mongoose.model("Beneficiary", beneficiarySchema);
export const Donation =
  mongoose.models.Donation || mongoose.model("Donation", donationSchema);
export const Delivery =
  mongoose.models.Delivery || mongoose.model("Delivery", deliverySchema);
export const Reward = mongoose.models.Reward || mongoose.model("Reward", rewardSchema);
export const OtpToken = mongoose.models.OtpToken || mongoose.model("OtpToken", otpSchema);
export const WebhookEvent =
  mongoose.models.WebhookEvent ||
  mongoose.model("WebhookEvent", webhookEventSchema);

export {
  mongoose,
  Role,
  BeneficiaryStatus,
  DonationType,
  PaymentStatus,
  DeliveryStatus,
};
