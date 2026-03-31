import express from "express";
import { getCurrentUser } from "../controllers/users.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createUsersRouter(requireAuth) {
  const router = express.Router();

  router.get("/me", requireAuth, asyncHandler(getCurrentUser));

  return router;
}
