import express from "express";
import * as controller from "../controllers/beneficiaries.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";

export function createBeneficiariesRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.get("/", requireAuth, asyncHandler(controller.listBeneficiaries));
  router.get("/:id", requireAuth, asyncHandler(controller.getBeneficiary));
  router.post(
    "/",
    requireAuth,
    requireRoles("NGO", "CARETAKER", "SPECIAL_CHILD_GUARDIAN", "ADMIN"),
    asyncHandler(controller.createBeneficiary),
  );
  router.put(
    "/:id",
    requireAuth,
    requireRoles("NGO", "CARETAKER", "SPECIAL_CHILD_GUARDIAN", "ADMIN"),
    asyncHandler(controller.updateBeneficiary),
  );
  router.delete(
    "/:id",
    requireAuth,
    requireRoles("ADMIN", "NGO"),
    asyncHandler(controller.deleteBeneficiary),
  );

  return router;
}
