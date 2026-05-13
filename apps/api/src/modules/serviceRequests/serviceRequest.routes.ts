import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/authMiddleware.js";
import {
  createServiceRequestSchema,
  updateServiceRequestSchema
} from "./serviceRequest.schemas.js";
import {
  createRequestForUser,
  getRequestDetailForUser,
  getRequestFormOptionsForUser,
  listRequestsForUser,
  updateRequestForUser
} from "./serviceRequest.service.js";

export const serviceRequestRouter = Router();

serviceRequestRouter.use(requireAuth);

serviceRequestRouter.get("/", async (req, res, next) => {
  try {
    const requests = await listRequestsForUser(req.user!);
    res.json({ requests });
  } catch (error) {
    next(error);
  }
});

serviceRequestRouter.get("/options", requireRole("Admin", "Manager"), async (req, res, next) => {
  try {
    const options = await getRequestFormOptionsForUser(req.user!);
    res.json(options);
  } catch (error) {
    next(error);
  }
});

serviceRequestRouter.post("/", requireRole("Admin", "Manager"), async (req, res, next) => {
  try {
    const input = createServiceRequestSchema.parse(req.body);
    const request = await createRequestForUser(input, req.user!);
    res.status(201).json({ request });
  } catch (error) {
    next(error);
  }
});

serviceRequestRouter.get("/:id", async (req, res, next) => {
  try {
    const request = await getRequestDetailForUser(req.params.id, req.user!);
    res.json({ request });
  } catch (error) {
    next(error);
  }
});

serviceRequestRouter.patch("/:id", async (req, res, next) => {
  try {
    const input = updateServiceRequestSchema.parse(req.body);
    const request = await updateRequestForUser(req.params.id, input, req.user!);
    res.json({ request });
  } catch (error) {
    next(error);
  }
});
