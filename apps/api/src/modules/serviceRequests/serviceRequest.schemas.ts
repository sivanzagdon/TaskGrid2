import { z } from "zod";
import { REQUEST_PRIORITIES, REQUEST_STATUSES } from "./serviceRequest.types.js";

const optionalNullableUuid = z.preprocess(
  (value) => (value === "" ? null : value),
  z.string().uuid().nullable().optional()
);

export const createServiceRequestSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  customerId: z.string().uuid(),
  departmentId: z.string().uuid(),
  assignedTechnicianId: optionalNullableUuid,
  priority: z.enum(REQUEST_PRIORITIES)
});

export const updateServiceRequestSchema = z
  .object({
    title: z.string().trim().min(3).optional(),
    description: z.string().trim().min(10).optional(),
    customerId: z.string().uuid().optional(),
    departmentId: z.string().uuid().optional(),
    assignedTechnicianId: optionalNullableUuid,
    status: z.enum(REQUEST_STATUSES).optional(),
    priority: z.enum(REQUEST_PRIORITIES).optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided"
  });

export type CreateServiceRequestInput = z.infer<typeof createServiceRequestSchema>;
export type UpdateServiceRequestInput = z.infer<typeof updateServiceRequestSchema>;
