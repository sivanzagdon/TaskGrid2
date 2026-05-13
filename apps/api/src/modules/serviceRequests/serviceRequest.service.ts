import { pool, type Queryable } from "../../db/pool.js";
import { ForbiddenError } from "../../middleware/authMiddleware.js";
import type { AuthUser } from "../users/user.types.js";
import type {
  CreateServiceRequestInput,
  UpdateServiceRequestInput
} from "./serviceRequest.schemas.js";
import {
  activeCustomerExists,
  activeTechnicianExists,
  createActivityLog,
  createServiceRequestRecord,
  departmentExists,
  findServiceRequestById,
  getServiceRequestOptions,
  listActivityLogs,
  listServiceRequests,
  updateServiceRequestRecord
} from "./serviceRequest.repository.js";
import type {
  ServiceRequest,
  ServiceRequestDetail,
  ServiceRequestOptions
} from "./serviceRequest.types.js";

export class NotFoundError extends Error {
  statusCode = 404;

  constructor(message = "Service request not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class BadRequestError extends Error {
  statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "BadRequestError";
  }
}

export function canManageRequests(user: AuthUser) {
  return user.role === "Admin" || user.role === "Manager";
}

export function getForbiddenTechnicianUpdateField(input: UpdateServiceRequestInput) {
  const allowedKeys = new Set(["status"]);
  return Object.keys(input).find((key) => !allowedKeys.has(key));
}

function ensureCanViewRequest(user: AuthUser, request: ServiceRequest) {
  if (canManageRequests(user)) {
    return;
  }

  if (request.assignedTechnician?.id !== user.id) {
    throw new NotFoundError();
  }
}

async function validateReferences(
  input: {
    customerId?: string;
    departmentId?: string;
    assignedTechnicianId?: string | null;
  },
  db: Queryable = pool
) {
  if (input.customerId && !(await activeCustomerExists(input.customerId, db))) {
    throw new BadRequestError("Selected customer is not available");
  }

  if (input.departmentId && !(await departmentExists(input.departmentId, db))) {
    throw new BadRequestError("Selected department is not available");
  }

  if (
    input.assignedTechnicianId &&
    !(await activeTechnicianExists(input.assignedTechnicianId, db))
  ) {
    throw new BadRequestError("Selected technician is not available");
  }
}

async function withActivityLogs(
  request: ServiceRequest,
  db: Queryable = pool
): Promise<ServiceRequestDetail> {
  return {
    ...request,
    activityLogs: await listActivityLogs(request.id, db)
  };
}

export async function listRequestsForUser(user: AuthUser): Promise<ServiceRequest[]> {
  return listServiceRequests(user.role === "Technician" ? user.id : undefined);
}

export async function getRequestDetailForUser(
  id: string,
  user: AuthUser
): Promise<ServiceRequestDetail> {
  const request = await findServiceRequestById(id);

  if (!request) {
    throw new NotFoundError();
  }

  ensureCanViewRequest(user, request);
  return withActivityLogs(request);
}

export async function getRequestFormOptionsForUser(
  user: AuthUser
): Promise<ServiceRequestOptions> {
  if (!canManageRequests(user)) {
    throw new ForbiddenError();
  }

  return getServiceRequestOptions();
}

export async function createRequestForUser(
  input: CreateServiceRequestInput,
  user: AuthUser
): Promise<ServiceRequestDetail> {
  if (!canManageRequests(user)) {
    throw new ForbiddenError();
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await validateReferences(input, client);

    const requestId = await createServiceRequestRecord(
      {
        ...input,
        assignedTechnicianId: input.assignedTechnicianId ?? null,
        createdById: user.id
      },
      client
    );

    await createActivityLog(
      {
        requestId,
        actorId: user.id,
        action: "created",
        message: `${user.name} created the request.`
      },
      client
    );

    const created = await findServiceRequestById(requestId, client);

    if (!created) {
      throw new NotFoundError();
    }

    const detail = await withActivityLogs(created, client);
    await client.query("COMMIT");
    return detail;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateRequestForUser(
  id: string,
  input: UpdateServiceRequestInput,
  user: AuthUser
): Promise<ServiceRequestDetail> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await findServiceRequestById(id, client);

    if (!existing) {
      throw new NotFoundError();
    }

    if (!canManageRequests(user)) {
      ensureCanViewRequest(user, existing);

      const illegalField = getForbiddenTechnicianUpdateField(input);

      if (illegalField) {
        throw new ForbiddenError("Technicians can only update request status");
      }
    } else {
      await validateReferences(input, client);
    }

    await updateServiceRequestRecord(id, input, client);

    const updated = await findServiceRequestById(id, client);

    if (!updated) {
      throw new NotFoundError();
    }

    const entries = buildActivityEntries(existing, updated, input);

    for (const entry of entries) {
      await createActivityLog(
        {
          requestId: id,
          actorId: user.id,
          action: entry.action,
          message: entry.message
        },
        client
      );
    }

    const detail = await withActivityLogs(updated, client);
    await client.query("COMMIT");
    return detail;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function buildActivityEntries(
  existing: ServiceRequest,
  updated: ServiceRequest,
  input: UpdateServiceRequestInput
) {
  const entries: Array<{ action: string; message: string }> = [];

  if (input.status !== undefined && existing.status !== updated.status) {
    entries.push({
      action: "status_changed",
      message: `Status changed from ${existing.status} to ${updated.status}.`
    });
  }

  if (input.priority !== undefined && existing.priority !== updated.priority) {
    entries.push({
      action: "priority_changed",
      message: `Priority changed from ${existing.priority} to ${updated.priority}.`
    });
  }

  if (
    input.assignedTechnicianId !== undefined &&
    existing.assignedTechnician?.id !== updated.assignedTechnician?.id
  ) {
    const previous = existing.assignedTechnician?.name ?? "Unassigned";
    const next = updated.assignedTechnician?.name ?? "Unassigned";

    entries.push({
      action: "assignment_changed",
      message: `Assignment changed from ${previous} to ${next}.`
    });
  }

  if (
    (input.title !== undefined && existing.title !== updated.title) ||
    (input.description !== undefined && existing.description !== updated.description) ||
    (input.customerId !== undefined && existing.customer.id !== updated.customer.id) ||
    (input.departmentId !== undefined && existing.department.id !== updated.department.id)
  ) {
    entries.push({
      action: "details_updated",
      message: "Request details were updated."
    });
  }

  return entries;
}
