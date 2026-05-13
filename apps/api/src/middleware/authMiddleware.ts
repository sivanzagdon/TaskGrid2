import type { NextFunction, Request, Response } from "express";
import { findActiveUserById } from "../modules/users/user.repository.js";
import { authCookieName, verifySessionToken } from "../modules/auth/auth.tokens.js";
import type { UserRole } from "../modules/users/user.types.js";

export class UnauthorizedError extends Error {
  statusCode = 401;

  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  statusCode = 403;

  constructor(message = "You do not have permission to perform this action") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[authCookieName];

    if (!token) {
      throw new UnauthorizedError();
    }

    const payload = verifySessionToken(token);
    const user = await findActiveUserById(payload.sub);

    if (!user) {
      throw new UnauthorizedError();
    }

    req.user = user;
    next();
  } catch (error) {
    next(error instanceof UnauthorizedError ? error : new UnauthorizedError());
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError());
      return;
    }

    next();
  };
}
