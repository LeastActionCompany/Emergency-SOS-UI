import express from "express";
import * as ngoController from "../controllers/ngo.controller.js";
import { asyncHandler } from "../common/utils/async-handler.js";
import { upload } from "../common/middleware/upload.js";

export function createNgoRouter(requireAuth, requireRoles) {
  const router = express.Router();

  router.post("/register", requireAuth, requireRoles("NGO"), asyncHandler(ngoController.registerNgo));
  router.post(
    "/upload-documents",
    requireAuth,
    requireRoles("NGO"),
    upload.single("file"),
    asyncHandler(ngoController.uploadNgoDocuments),
  );
  router.put(
    "/update-needs",
    requireAuth,
    requireRoles("NGO"),
    asyncHandler(ngoController.updateNgoNeeds),
  );
  router.get(
    "/dashboard",
    requireAuth,
    requireRoles("NGO"),
    asyncHandler(ngoController.getNgoDashboard),
  );

  return router;
}
