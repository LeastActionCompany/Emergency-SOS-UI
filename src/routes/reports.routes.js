import express from "express";
import { getTransparencyReport } from "../controllers/reports.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createReportsRouter(requireAuth) {
  const router = express.Router();

  router.get("/transparency/:donationId", requireAuth, asyncHandler(getTransparencyReport));

  return router;
}
