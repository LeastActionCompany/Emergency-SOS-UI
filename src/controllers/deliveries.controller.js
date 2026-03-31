import { httpError } from "../common/utils/http-error.js";

export async function createDelivery(req, res) {
  const { Delivery, DeliveryStatus } = req.ctx;
  const delivery = await Delivery.create({
    donationId: req.body.donationId,
    beneficiaryId: req.body.beneficiaryId,
    status: req.body.status || DeliveryStatus.PENDING,
    expectedDate: req.body.expectedDate ? new Date(req.body.expectedDate) : undefined,
    remarks: req.body.remarks,
  });

  res.status(201).json(delivery);
}

export async function updateDeliveryStatus(req, res) {
  const { Delivery } = req.ctx;
  const updated = await Delivery.findByIdAndUpdate(
    req.params.id,
    {
      ...req.body,
      expectedDate: req.body.expectedDate ? new Date(req.body.expectedDate) : undefined,
      deliveredDate: req.body.deliveredDate ? new Date(req.body.deliveredDate) : undefined,
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw httpError(404, "Delivery record not found");
  }

  res.json(updated);
}

export async function getDeliveryTracking(req, res) {
  const { Delivery } = req.ctx;
  const delivery = await Delivery.findById(req.params.id);

  if (!delivery) {
    throw httpError(404, "Delivery record not found");
  }

  res.json(delivery);
}
