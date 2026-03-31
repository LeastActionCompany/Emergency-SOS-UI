import path from "node:path";
import cors from "cors";
import express from "express";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { apiDocs } from "./docs/api-docs.js";
import { swaggerDocument } from "./docs/openapi.js";
import { attachRequestContext } from "./common/middleware/request-context.js";
import {
  errorHandler,
  notFoundHandler,
} from "./common/middleware/error-handler.js";
import { requireAuth, requireRoles } from "./common/middleware/auth.js";
import { createApiRouter } from "./routes/index.js";
import legacyCaretakerRoutes from "../routes/Caretakerroute.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );
  app.use("/api/v1/payments/webhook", express.raw({ type: "application/json" }));
  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan("dev"));
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  app.get("/docs-info", (_req, res) => {
    res.json(apiDocs);
  });
  app.get("/docs-json", (_req, res) => {
    res.json(swaggerDocument);
  });
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  app.use(attachRequestContext);
  app.use("/api/v1", createApiRouter(requireAuth, requireRoles));
  app.use("/api/caretaker", legacyCaretakerRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
