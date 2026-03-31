import express from "express";
import * as controller from "../controllers/deliveries.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createDeliveriesRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.post(
    "/create",
    requireAuth,
    requireRoles("ADMIN", "NGO", "DELIVERY_AGENT"),
    asyncHandler(controller.createDelivery),
  );
  router.put(
    "/update-status/:id",
    requireAuth,
    requireRoles("ADMIN", "DELIVERY_AGENT"),
    asyncHandler(controller.updateDeliveryStatus),
  );
  router.get("/tracking/:id", requireAuth, asyncHandler(controller.getDeliveryTracking));

  return router;
}
