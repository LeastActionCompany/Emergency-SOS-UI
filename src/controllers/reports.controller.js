import { httpError } from "../common/utils/http-error.js";

export async function getTransparencyReport(req, res) {
  const { Donation, Delivery, Beneficiary } = req.ctx;
  const donation = await Donation.findById(req.params.donationId).lean();

  if (!donation) {
    throw httpError(404, "Donation not found");
  }

  const [delivery, beneficiary] = await Promise.all([
    Delivery.findOne({ donationId: req.params.donationId }).lean(),
    Beneficiary.findById(donation.beneficiaryId).lean(),
  ]);

  res.json({
    donation,
    beneficiary,
    timeline: [
      "donation received",
      "procurement planned",
      delivery ? "delivery proof workflow active" : "awaiting delivery creation",
      beneficiary ? "beneficiary confirmation pending" : "beneficiary unavailable",
      "monthly report ready for generation",
    ],
    delivery,
  });
}
