import express from "express";
import * as controller from "../controllers/admin.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createAdminRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.get(
    "/dashboard",
    requireAuth,
    requireRoles("ADMIN", "SUPER_ADMIN"),
    asyncHandler(controller.getAdminDashboard),
  );
  router.put(
    "/verify-beneficiary/:id",
    requireAuth,
    requireRoles("ADMIN", "SUPER_ADMIN"),
    asyncHandler(controller.verifyBeneficiary),
  );
  router.put(
    "/block-user/:id",
    requireAuth,
    requireRoles("ADMIN", "SUPER_ADMIN"),
    asyncHandler(controller.blockUser),
  );
  router.get(
    "/reports",
    requireAuth,
    requireRoles("ADMIN", "SUPER_ADMIN"),
    asyncHandler(controller.getAdminReports),
  );
  router.get(
    "/donation-analytics",
    requireAuth,
    requireRoles("ADMIN", "SUPER_ADMIN"),
    asyncHandler(controller.getDonationAnalytics),
  );

  return router;
}
