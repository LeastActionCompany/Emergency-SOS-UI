import express from "express";
import {
  addBeneficiary,
  uploadDocuments,
  updateBeneficiary,
  getMyBeneficiaries,
  createCaretaker,
} from "../controllers/caretakerController.js";
import authMiddleware from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const router = express.Router();

router.post("/", createCaretaker);

router.post(
  "/beneficiary",
  authMiddleware,
  upload.single("photo"),
  addBeneficiary,
);

router.post(
  "/documents",
  authMiddleware,
  upload.single("file"),
  uploadDocuments,
);

router.put(
  "/beneficiary/:id",
  authMiddleware,
  updateBeneficiary,
);

router.get(
  "/beneficiary",
  authMiddleware,
  getMyBeneficiaries,
);

export default router;
