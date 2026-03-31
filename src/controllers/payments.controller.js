import { httpError } from "../common/utils/http-error.js";
import { createRazorpayOrder, verifyRazorpayPaymentSignature, verifyRazorpayWebhookSignature } from "../services/razorpay.service.js";
import { getEnv } from "../config/env.js";
import { sendDonationInitiatedEmail, sendDonationSuccessEmails } from "../services/mail.service.js";

async function resolveReceiverContact(ctx, beneficiary) {
  const { NgoProfile, CaretakerProfile, User } = ctx;

  if (beneficiary.ngoId) {
    const ngoProfile = await NgoProfile.findById(beneficiary.ngoId).populate("userId");
    if (ngoProfile?.userId) {
      return {
        userId: ngoProfile.userId._id,
        name: ngoProfile.userId.fullName || ngoProfile.ngoName || "NGO",
        email: ngoProfile.userId.email,
      };
    }
  }

  if (beneficiary.caretakerId) {
    const caretakerProfile = await CaretakerProfile.findById(beneficiary.caretakerId).populate("userId");
    if (caretakerProfile?.userId) {
      return {
        userId: caretakerProfile.userId._id,
        name: caretakerProfile.userId.fullName || "Caretaker",
        email: caretakerProfile.userId.email,
      };
    }
  }

  if (beneficiary.createdByUserId) {
    const createdByUser = await User.findById(beneficiary.createdByUserId);
    if (createdByUser) {
      return {
        userId: createdByUser._id,
        name: createdByUser.fullName || "Beneficiary owner",
        email: createdByUser.email,
      };
    }
  }

  return {
    userId: null,
    name: "Beneficiary owner",
    email: null,
  };
}

export async function createPaymentIntent(req, res) {
  const { Donation, Beneficiary, DonationType, PaymentStatus, User } = req.ctx;
  const amount = Number(req.body.amount);
  const currency = req.body.currency || "INR";

  if (!req.body.beneficiaryId || !Number.isFinite(amount) || amount <= 0) {
    throw httpError(400, "beneficiaryId and a valid amount are required");
  }

  const [donor, beneficiary] = await Promise.all([
    User.findById(req.user.sub),
    Beneficiary.findById(req.body.beneficiaryId),
  ]);

  if (!beneficiary) {
    throw httpError(404, "Beneficiary not found");
  }

  const donation = await Donation.create({
    donorId: req.user.sub,
    beneficiaryId: beneficiary._id,
    amount,
    currency,
    donationType: req.body.donationType || DonationType.ONE_TIME,
    anonymous: req.body.anonymous === true,
    recurringIntervalDays: req.body.recurringIntervalDays || undefined,
    paymentStatus: PaymentStatus.PENDING,
    donorSnapshot: {
      name: donor?.fullName,
      email: donor?.email,
      phone: donor?.phone,
    },
    notes: {
      message: req.body.message,
      purpose: req.body.purpose,
    },
  });

  const receipt = `don_${String(donation._id).slice(-10)}_${Date.now()}`.slice(0, 40);
  const order = await createRazorpayOrder({
    amount,
    currency,
    receipt,
    notes: {
      donationId: donation._id.toString(),
      beneficiaryId: beneficiary._id.toString(),
      donorId: req.user.sub,
    },
  });

  donation.razorpayOrderId = order.id;
  donation.receipt = receipt;
  await donation.save();

  if (donor?.email) {
    await sendDonationInitiatedEmail({
      to: donor.email,
      donorName: donor.fullName || "Donor",
      amount,
      beneficiaryName: beneficiary.fullName,
      orderId: order.id,
    });
  }

  res.status(201).json({
    donationId: donation._id,
    gateway: "RAZORPAY",
    keyId: getEnv().razorpayKeyId,
    orderId: order.id,
    amount: order.amount,
    displayAmount: amount,
    currency: order.currency,
    beneficiary: {
      id: beneficiary._id,
      fullName: beneficiary.fullName,
    },
    donor: donation.donorSnapshot,
    status: donation.paymentStatus,
  });
}

export async function verifyPayment(req, res) {
  const { Donation, Beneficiary, PaymentStatus, User } = req.ctx;
  const {
    donationId,
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body;

  if (!donationId || !orderId || !paymentId || !signature) {
    throw httpError(
      400,
      "donationId, razorpay_order_id, razorpay_payment_id and razorpay_signature are required",
    );
  }

  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw httpError(404, "Donation not found");
  }

  if (donation.paymentStatus === PaymentStatus.COMPLETED) {
    return res.json({
      message: "Payment already verified",
      donation,
    });
  }

  if (donation.razorpayOrderId !== orderId) {
    throw httpError(400, "Razorpay order mismatch");
  }

  const isValid = verifyRazorpayPaymentSignature({
    orderId,
    paymentId,
    signature,
  });

  if (!isValid) {
    donation.paymentStatus = PaymentStatus.FAILED;
    await donation.save();
    throw httpError(400, "Invalid Razorpay payment signature");
  }

  donation.paymentStatus = PaymentStatus.COMPLETED;
  donation.paymentId = paymentId;
  donation.razorpaySignature = signature;
  donation.paidAt = new Date();
  await donation.save();

  const [beneficiary, donor] = await Promise.all([
    Beneficiary.findByIdAndUpdate(
      donation.beneficiaryId,
      { $inc: { currentCollected: donation.amount } },
      { returnDocument: "after" },
    ),
    User.findById(donation.donorId),
  ]);

  const receiver = beneficiary
    ? await resolveReceiverContact(req.ctx, beneficiary)
    : { email: null, name: "Beneficiary owner" };

  const mailResults = await sendDonationSuccessEmails({
    donorEmail: donor?.email || donation.donorSnapshot?.email,
    donorName: donor?.fullName || donation.donorSnapshot?.name || "Donor",
    receiverEmail: receiver.email,
    receiverName: receiver.name,
    adminEmail: getEnv().adminEmail,
    beneficiaryName: beneficiary?.fullName || "Beneficiary",
    amount: donation.amount,
    paymentId,
  });

  donation.notifications = {
    donorReceiptSent: mailResults.some((item) => item?.accepted?.includes(donor?.email || donation.donorSnapshot?.email)),
    receiverNoticeSent: mailResults.some((item) => item?.accepted?.includes(receiver.email)),
    adminNoticeSent: mailResults.some((item) => item?.accepted?.includes(getEnv().adminEmail)),
  };
  await donation.save();

  res.json({
    message: "Payment verified successfully",
    donation,
    beneficiary,
  });
}

export async function paymentWebhook(req, res) {
  const { Donation, Beneficiary, PaymentStatus, WebhookEvent } = req.ctx;
  const signature = req.headers["x-razorpay-signature"];
  const eventId = req.headers["x-razorpay-event-id"];
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));

  if (getEnv().razorpayWebhookSecret) {
    const verified = verifyRazorpayWebhookSignature(rawBody, signature || "");
    if (!verified) {
      throw httpError(400, "Invalid Razorpay webhook signature");
    }
  }

  const event = Buffer.isBuffer(req.body)
    ? JSON.parse(req.body.toString("utf8"))
    : req.body;

  if (eventId) {
    const existingEvent = await WebhookEvent.findOne({ provider: "RAZORPAY", eventId });
    if (existingEvent) {
      return res.json({
        received: true,
        duplicate: true,
        event: event.event,
      });
    }
  }

  const paymentEntity = event?.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;

  if (!orderId) {
    return res.json({
      received: true,
      ignored: true,
      reason: "No order id in webhook payload",
    });
  }

  const donation = await Donation.findOne({ razorpayOrderId: orderId });
  if (!donation) {
    return res.json({
      received: true,
      ignored: true,
      reason: "Donation not found for order id",
    });
  }

  if (eventId) {
    await WebhookEvent.create({
      provider: "RAZORPAY",
      eventId,
      eventType: event.event,
      donationId: donation._id,
    });
  }

  if (event.event === "payment.captured" && donation.paymentStatus !== PaymentStatus.COMPLETED) {
    donation.paymentStatus = PaymentStatus.COMPLETED;
    donation.paymentId = paymentEntity.id;
    donation.paidAt = new Date();
    await donation.save();

    await Beneficiary.findByIdAndUpdate(donation.beneficiaryId, {
      $inc: { currentCollected: donation.amount },
    });
  }

  if (event.event === "payment.failed") {
    donation.paymentStatus = PaymentStatus.FAILED;
    donation.paymentId = paymentEntity?.id;
    await donation.save();
  }

  res.json({
    received: true,
    event: event.event,
    donationId: donation._id,
    paymentStatus: donation.paymentStatus,
  });
}
