import express from "express";
import { upload } from "../common/middleware/upload.js";
import { uploadFile } from "../controllers/uploads.controller.js";

export function createUploadsRouter(requireAuth) {
  const router = express.Router();

  router.post("/", requireAuth, upload.single("file"), uploadFile);

  return router;
}
