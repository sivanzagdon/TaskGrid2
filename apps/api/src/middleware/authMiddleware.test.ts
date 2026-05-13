import assert from "node:assert/strict";
import test from "node:test";
import type { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthorizedError, requireRole } from "./authMiddleware.js";

function runRequireRole(req: Partial<Request>) {
  let nextError: unknown;
  const next: NextFunction = (error?: unknown) => {
    nextError = error;
  };

  requireRole("Admin", "Manager")(req as Request, {} as Response, next);
  return nextError;
}

test("requireRole rejects unauthenticated requests", () => {
  const error = runRequireRole({});

  assert.ok(error instanceof UnauthorizedError);
});

test("requireRole rejects authenticated users outside the allowed roles", () => {
  const error = runRequireRole({
    user: {
      id: "00000000-0000-0000-0000-000000000003",
      name: "Theo Technician",
      email: "tech@ops.local",
      role: "Technician",
      departmentId: null,
      active: true
    }
  } as Partial<Request>);

  assert.ok(error instanceof ForbiddenError);
});

test("requireRole allows authenticated users with a matching role", () => {
  const error = runRequireRole({
    user: {
      id: "00000000-0000-0000-0000-000000000002",
      name: "Maya Manager",
      email: "manager@ops.local",
      role: "Manager",
      departmentId: null,
      active: true
    }
  } as Partial<Request>);

  assert.equal(error, undefined);
});
