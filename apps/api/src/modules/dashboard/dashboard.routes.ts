import { Router } from "express";
import { requireAuth } from "../../middleware/authMiddleware.js";
import { getDashboardSummaryForUser } from "./dashboard.service.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get("/summary", async (req, res, next) => {
  try {
    const summary = await getDashboardSummaryForUser(req.user!);
    res.json({ summary });
  } catch (error) {
    next(error);
  }
});
