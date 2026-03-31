import express from "express";
import { getApiInfo, getHealth } from "../controllers/system.controller.js";

export function createSystemRouter() {
  const router = express.Router();

  router.get("/", getApiInfo);
  router.get("/health", getHealth);

  return router;
}
