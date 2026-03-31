import express from "express";
import * as controller from "../controllers/payments.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createPaymentsRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.post(
    "/create-intent",
    requireAuth,
    requireRoles("DONOR", "ADMIN"),
    asyncHandler(controller.createPaymentIntent),
  );
  router.post(
    "/verify",
    requireAuth,
    requireRoles("DONOR", "ADMIN"),
    asyncHandler(controller.verifyPayment),
  );
  router.post("/webhook", asyncHandler(controller.paymentWebhook));

  return router;
}
