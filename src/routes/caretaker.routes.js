import express from "express";
import * as caretakerController from "../controllers/caretaker.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createCaretakerRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.post(
    "/profile",
    requireAuth,
    requireRoles("CARETAKER", "SPECIAL_CHILD_GUARDIAN"),
    asyncHandler(caretakerController.upsertCaretakerProfile),
  );
  router.get(
    "/profile",
    requireAuth,
    requireRoles("CARETAKER", "SPECIAL_CHILD_GUARDIAN"),
    asyncHandler(caretakerController.getCaretakerProfile),
  );

  return router;
}
