export function getNotifications(req, res) {
  res.json({
    unreadCount: 2,
    items: [
      {
        id: "notif_1",
        title: "Donation received",
        message: "A donor completed a contribution toward a beneficiary.",
        audience: req.user.role,
      },
      {
        id: "notif_2",
        title: "Delivery updated",
        message: "Tracking status moved to dispatched.",
        audience: req.user.role,
      },
    ],
  });
}

export function sendTestPush(req, res) {
  res.json({
    delivered: true,
    userId: req.user.sub,
    timestamp: new Date().toISOString(),
  });
}
