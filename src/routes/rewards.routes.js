import express from "express";
import { getRewards } from "../controllers/rewards.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createRewardsRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.get("/me", requireAuth, requireRoles("DONOR", "ADMIN"), asyncHandler(getRewards));

  return router;
}
