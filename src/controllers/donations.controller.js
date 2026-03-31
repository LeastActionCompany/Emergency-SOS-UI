import { httpError } from "../common/utils/http-error.js";

export async function createDonation(req, res) {
  const { Donation, DonationType, PaymentStatus, Beneficiary, User } = req.ctx;
  const donor = await User.findById(req.user.sub);
  const donation = await Donation.create({
    donorId: req.user.sub,
    beneficiaryId: req.body.beneficiaryId,
    amount: req.body.amount,
    currency: req.body.currency || "INR",
    donationType: req.body.donationType || DonationType.ONE_TIME,
    paymentId: req.body.paymentId,
    gateway: req.body.gateway || "MANUAL",
    anonymous: req.body.anonymous === true,
    paymentStatus: req.body.paymentId ? PaymentStatus.COMPLETED : PaymentStatus.PENDING,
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

  if (donation.paymentStatus === PaymentStatus.COMPLETED) {
    await Beneficiary.findByIdAndUpdate(req.body.beneficiaryId, {
      $inc: { currentCollected: req.body.amount },
    });
  }

  res.status(201).json(donation);
}

export async function createRecurringDonation(req, res) {
  const { Donation, DonationType, PaymentStatus, Beneficiary, User } = req.ctx;
  const donor = await User.findById(req.user.sub);
  const donation = await Donation.create({
    donorId: req.user.sub,
    beneficiaryId: req.body.beneficiaryId,
    amount: req.body.amount,
    currency: req.body.currency || "INR",
    donationType: DonationType.RECURRING,
    paymentId: req.body.paymentId,
    gateway: req.body.gateway || "MANUAL",
    anonymous: req.body.anonymous === true,
    recurringIntervalDays: req.body.recurringIntervalDays || 30,
    paymentStatus: req.body.paymentId ? PaymentStatus.COMPLETED : PaymentStatus.PENDING,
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

  if (donation.paymentStatus === PaymentStatus.COMPLETED) {
    await Beneficiary.findByIdAndUpdate(req.body.beneficiaryId, {
      $inc: { currentCollected: req.body.amount },
    });
  }

  res.status(201).json(donation);
}

export async function getDonationHistory(req, res) {
  const { Donation } = req.ctx;
  const filter = { donorId: req.user.sub };

  if (req.query.paymentStatus) {
    filter.paymentStatus = req.query.paymentStatus;
  }

  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 100);

  const [items, total] = await Promise.all([
    Donation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Donation.countDocuments(filter),
  ]);

  res.json({ items, meta: { page, limit, total } });
}

export async function getDonationTracking(req, res) {
  const { Donation, Delivery } = req.ctx;
  const donation = await Donation.findById(req.params.id).lean();

  if (!donation) {
    throw httpError(404, "Donation not found");
  }

  const delivery = await Delivery.findOne({ donationId: req.params.id }).lean();
  res.json({ donation, delivery });
}
