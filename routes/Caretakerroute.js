import express from "express";

const router = express.Router();

import {
  addBeneficiary,
  uploadDocuments,
  updateBeneficiary,
  getMyBeneficiaries,createCaretaker
} from "../controllers/caretakerController.js";

import authMiddleware from "../middleware/auth.js";
import upload from "../middleware/multer.js";

router.post(
  "/",
  createCaretaker
);

// ➕ Add Beneficiary
router.post(
  "/beneficiary",
  authMiddleware,
  upload.single("photo"),
  addBeneficiary
);

// 📄 Upload Documents
router.post(
  "/documents",
  authMiddleware,
  upload.single("file"),
  uploadDocuments
);

// 🔄 Update Beneficiary
router.put(
  "/beneficiary/:id",
  authMiddleware,
  updateBeneficiary
);

// 📋 Get NGO Beneficiaries
router.get(
  "/beneficiary",
  authMiddleware,
  getMyBeneficiaries
);

export default router;