import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { requireAuth, requireRole } from "./middleware/authMiddleware.js";
import { errorMiddleware } from "./middleware/errorMiddleware.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { serviceRequestRouter } from "./modules/serviceRequests/serviceRequest.routes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true
    })
  );
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/auth", authRouter);
  app.use("/dashboard", dashboardRouter);
  app.use("/service-requests", serviceRequestRouter);

  app.get("/protected/ping", requireAuth, (req, res) => {
    res.json({
      ok: true,
      user: req.user
    });
  });

  app.get("/admin/ping", requireAuth, requireRole("Admin"), (_req, res) => {
    res.json({ ok: true });
  });

  app.use(errorMiddleware);

  return app;
}
