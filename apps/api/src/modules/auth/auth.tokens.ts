import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import type { UserRole } from "../users/user.types.js";

export const authCookieName = "ops_session";

type SessionPayload = {
  sub: string;
  role: UserRole;
};

export function signSessionToken(payload: SessionPayload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: "7d",
    issuer: "ops-mvp"
  });
}

export function verifySessionToken(token: string): SessionPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: "ops-mvp"
  });

  if (typeof decoded === "string" || typeof decoded.sub !== "string") {
    throw new Error("Invalid session token");
  }

  return {
    sub: decoded.sub,
    role: decoded.role as UserRole
  };
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/"
};

export const expiredSessionCookieOptions = {
  ...sessionCookieOptions,
  maxAge: 0
};
