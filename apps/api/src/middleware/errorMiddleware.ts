import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

type HttpError = Error & {
  statusCode?: number;
};

function isDatabaseUnavailableError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const err = error as NodeJS.ErrnoException & { errors?: unknown[] };
  if (err.code === "ECONNREFUSED" || err.code === "ETIMEDOUT" || err.code === "ENOTFOUND") {
    return true;
  }

  if (error instanceof AggregateError && Array.isArray(err.errors)) {
    return err.errors.some(
      (inner) =>
        typeof inner === "object" &&
        inner !== null &&
        ["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND"].includes(
          (inner as NodeJS.ErrnoException).code ?? ""
        )
    );
  }

  return false;
}

export const errorMiddleware: ErrorRequestHandler = (error: HttpError, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Validation failed",
      issues: error.issues
    });
    return;
  }

  if (isDatabaseUnavailableError(error)) {
    console.error("Database connection failed.", error);
    res.status(503).json({
      message:
        "Cannot connect to PostgreSQL. Start the database service, confirm DATABASE_URL in .env, then run npm run db:schema and npm run db:seed."
    });
    return;
  }

  const statusCode = error.statusCode ?? 500;
  const message = statusCode >= 500 ? "Internal server error" : error.message;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({ message });
};
