import express from "express";
import * as controller from "../controllers/donations.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createDonationsRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.post(
    "/create",
    requireAuth,
    requireRoles("DONOR", "ADMIN"),
    asyncHandler(controller.createDonation),
  );
  router.post(
    "/recurring",
    requireAuth,
    requireRoles("DONOR", "ADMIN"),
    asyncHandler(controller.createRecurringDonation),
  );
  router.get(
    "/history",
    requireAuth,
    requireRoles("DONOR", "ADMIN"),
    asyncHandler(controller.getDonationHistory),
  );
  router.get("/tracking/:id", requireAuth, asyncHandler(controller.getDonationTracking));

  return router;
}
