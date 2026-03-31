export async function getRewards(req, res) {
  const { Donation, PaymentStatus, Reward, mongoose } = req.ctx;
  const [rewards, summary] = await Promise.all([
    Reward.find({ donorId: req.user.sub }).sort({ achievedAt: -1 }),
    Donation.aggregate([
      {
        $match: {
          donorId: new mongoose.Types.ObjectId(req.user.sub),
          paymentStatus: PaymentStatus.COMPLETED,
        },
      },
      {
        $group: {
          _id: "$donorId",
          totalAmount: { $sum: "$amount" },
          totalCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const totals = summary[0] || { totalAmount: 0, totalCount: 0 };
  const nextMilestone =
    [1000, 5000, 10000, 25000].find((value) => value > totals.totalAmount) || null;

  res.json({ rewards, summary: totals, nextMilestone });
}
