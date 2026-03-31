import express from "express";
import * as controller from "../controllers/notifications.controller.js";

export function createNotificationsRouter(requireAuth) {
  const router = express.Router();

  router.get("/", requireAuth, controller.getNotifications);
  router.post("/test-push", requireAuth, controller.sendTestPush);

  return router;
}
