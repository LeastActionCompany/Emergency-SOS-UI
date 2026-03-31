import express from "express";
import * as authController from "../controllers/auth.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createAuthRouter() {
  const router = express.Router();

  router.post("/signup", asyncHandler(authController.signup));
  router.post("/login", asyncHandler(authController.login));
  router.post("/send-otp", asyncHandler(authController.sendOtp));
  router.post("/verify-otp", asyncHandler(authController.verifyOtp));
  router.post("/google-login", asyncHandler(authController.googleLogin));
  router.post("/forgot-password", asyncHandler(authController.forgotPassword));
  router.post("/reset-password", asyncHandler(authController.resetPassword));
  router.post("/refresh-token", asyncHandler(authController.refreshToken));

  return router;
}
