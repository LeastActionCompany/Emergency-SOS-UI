import { httpError } from "../common/utils/http-error.js";

export async function getAdminDashboard(req, res) {
  const { User, Beneficiary, Donation, NgoProfile, PaymentStatus } = req.ctx;
  const [users, beneficiaries, donations, ngos, donationVolume] = await Promise.all([
    User.countDocuments(),
    Beneficiary.countDocuments(),
    Donation.countDocuments(),
    NgoProfile.countDocuments(),
    Donation.aggregate([
      { $match: { paymentStatus: PaymentStatus.COMPLETED } },
      { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
    ]),
  ]);

  res.json({
    users,
    beneficiaries,
    donations,
    ngos,
    totalDonationVolume: donationVolume[0]?.totalAmount || 0,
  });
}

export async function verifyBeneficiary(req, res) {
  const { Beneficiary, BeneficiaryStatus } = req.ctx;
  const beneficiary = await Beneficiary.findByIdAndUpdate(
    req.params.id,
    { verifiedBadge: true, status: BeneficiaryStatus.ACTIVE },
    { returnDocument: "after" },
  );

  if (!beneficiary) {
    throw httpError(404, "Beneficiary not found");
  }

  res.json(beneficiary);
}

export async function blockUser(req, res) {
  const { User, sanitizeUser } = req.ctx;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked: req.body.isBlocked !== false },
    { returnDocument: "after" },
  );

  if (!user) {
    throw httpError(404, "User not found");
  }

  res.json(sanitizeUser(user));
}

export async function getAdminReports(req, res) {
  const { Beneficiary, Donation, PaymentStatus, User } = req.ctx;
  const [verifiedBeneficiaries, blockedUsers, pendingPayments] = await Promise.all([
    Beneficiary.countDocuments({ verifiedBadge: true }),
    User.countDocuments({ isBlocked: true }),
    Donation.countDocuments({ paymentStatus: PaymentStatus.PENDING }),
  ]);

  res.json({ verifiedBeneficiaries, blockedUsers, pendingPayments });
}

export async function getDonationAnalytics(req, res) {
  const { Donation } = req.ctx;
  const items = await Donation.aggregate([
    {
      $group: {
        _id: "$paymentStatus",
        totalAmount: { $sum: "$amount" },
        totalCount: { $sum: 1 },
      },
    },
  ]);

  res.json({ items, generatedAt: new Date().toISOString() });
}
