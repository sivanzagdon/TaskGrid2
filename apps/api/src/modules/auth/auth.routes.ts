import { Router } from "express";
import { requireAuth } from "../../middleware/authMiddleware.js";
import { loginSchema } from "./auth.schemas.js";
import {
  authCookieName,
  expiredSessionCookieOptions,
  sessionCookieOptions
} from "./auth.tokens.js";
import { login } from "./auth.service.js";

export const authRouter = Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await login(input);

    res
      .cookie(authCookieName, result.token, sessionCookieOptions)
      .status(200)
      .json({ user: result.user });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.post("/logout", (_req, res) => {
  res
    .cookie(authCookieName, "", expiredSessionCookieOptions)
    .status(200)
    .json({ ok: true });
});
