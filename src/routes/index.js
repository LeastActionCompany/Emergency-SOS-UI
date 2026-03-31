import express from "express";
import { createSystemRouter } from "./system.routes.js";
import { createAuthRouter } from "./auth.routes.js";
import { createUsersRouter } from "./users.routes.js";
import { createNgoRouter } from "./ngo.routes.js";
import { createCaretakerRouter } from "./caretaker.routes.js";
import { createBeneficiariesRouter } from "./beneficiaries.routes.js";
import { createDonationsRouter } from "./donations.routes.js";
import { createPaymentsRouter } from "./payments.routes.js";
import { createDeliveriesRouter } from "./deliveries.routes.js";
import { createRewardsRouter } from "./rewards.routes.js";
import { createNotificationsRouter } from "./notifications.routes.js";
import { createReportsRouter } from "./reports.routes.js";
import { createAdminRouter } from "./admin.routes.js";
import { createUploadsRouter } from "./uploads.routes.js";

export function createApiRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.use("/", createSystemRouter());
  router.use("/auth", createAuthRouter(requireAuth, requireRoles));
  router.use("/users", createUsersRouter(requireAuth, requireRoles));
  router.use("/ngo", createNgoRouter(requireAuth, requireRoles));
  router.use("/caretaker", createCaretakerRouter(requireAuth, requireRoles));
  router.use("/beneficiaries", createBeneficiariesRouter(requireAuth, requireRoles));
  router.use("/donations", createDonationsRouter(requireAuth, requireRoles));
  router.use("/payments", createPaymentsRouter(requireAuth, requireRoles));
  router.use("/delivery", createDeliveriesRouter(requireAuth, requireRoles));
  router.use("/rewards", createRewardsRouter(requireAuth, requireRoles));
  router.use("/notifications", createNotificationsRouter(requireAuth, requireRoles));
  router.use("/reports", createReportsRouter(requireAuth, requireRoles));
  router.use("/admin", createAdminRouter(requireAuth, requireRoles));
  router.use("/uploads", createUploadsRouter(requireAuth, requireRoles));

  return router;
}
