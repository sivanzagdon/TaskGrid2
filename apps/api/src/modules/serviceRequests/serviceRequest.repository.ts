import type { Queryable } from "../../db/pool.js";
import { pool } from "../../db/pool.js";
import {
  mapActivityLog,
  mapCustomer,
  mapDepartment,
  mapServiceRequest,
  mapUser,
  type ActivityLogRow,
  type ServiceRequestRow
} from "./serviceRequest.mapper.js";
import type {
  ActivityLog,
  CustomerSummary,
  DepartmentSummary,
  RequestPriority,
  RequestStatus,
  ServiceRequest,
  ServiceRequestOptions,
  UserSummary
} from "./serviceRequest.types.js";

const requestSelect = `
  SELECT
    sr.id,
    sr.title,
    sr.description,
    sr.status,
    sr.priority,
    sr.created_at,
    sr.updated_at,
    c.id AS customer_id,
    c.name AS customer_name,
    c.email AS customer_email,
    c.phone AS customer_phone,
    c.company_name AS customer_company_name,
    d.id AS department_id,
    d.name AS department_name,
    assignee.id AS assignee_id,
    assignee.name AS assignee_name,
    assignee.email AS assignee_email,
    assignee.role AS assignee_role,
    creator.id AS created_by_id,
    creator.name AS created_by_name,
    creator.email AS created_by_email,
    creator.role AS created_by_role
  FROM service_requests sr
  INNER JOIN customers c ON c.id = sr.customer_id
  INNER JOIN departments d ON d.id = sr.department_id
  LEFT JOIN users assignee ON assignee.id = sr.assigned_technician_id
  INNER JOIN users creator ON creator.id = sr.created_by_id
`;

type InsertServiceRequestValues = {
  title: string;
  description: string;
  customerId: string;
  departmentId: string;
  assignedTechnicianId: string | null;
  priority: RequestPriority;
  createdById: string;
};

type UpdateServiceRequestValues = Partial<{
  title: string;
  description: string;
  customerId: string;
  departmentId: string;
  assignedTechnicianId: string | null;
  status: RequestStatus;
  priority: RequestPriority;
}>;

type CreateActivityLogValues = {
  requestId: string;
  actorId: string;
  action: string;
  message: string;
};

export async function listServiceRequests(
  assignedTechnicianId?: string,
  db: Queryable = pool
): Promise<ServiceRequest[]> {
  const params = assignedTechnicianId ? [assignedTechnicianId] : [];
  const result = await db.query<ServiceRequestRow>(
    `
      ${requestSelect}
      ${assignedTechnicianId ? "WHERE sr.assigned_technician_id = $1" : ""}
      ORDER BY sr.updated_at DESC, sr.created_at DESC
    `,
    params
  );

  return result.rows.map(mapServiceRequest);
}

export async function findServiceRequestById(
  id: string,
  db: Queryable = pool
): Promise<ServiceRequest | null> {
  const result = await db.query<ServiceRequestRow>(
    `
      ${requestSelect}
      WHERE sr.id = $1
      LIMIT 1
    `,
    [id]
  );

  return result.rows[0] ? mapServiceRequest(result.rows[0]) : null;
}

export async function createServiceRequestRecord(
  values: InsertServiceRequestValues,
  db: Queryable = pool
): Promise<string> {
  const result = await db.query<{ id: string }>(
    `
      INSERT INTO service_requests (
        title,
        description,
        customer_id,
        department_id,
        assigned_technician_id,
        priority,
        created_by_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `,
    [
      values.title,
      values.description,
      values.customerId,
      values.departmentId,
      values.assignedTechnicianId,
      values.priority,
      values.createdById
    ]
  );

  return result.rows[0]!.id;
}

export async function updateServiceRequestRecord(
  id: string,
  values: UpdateServiceRequestValues,
  db: Queryable = pool
): Promise<void> {
  const assignments: string[] = [];
  const params: Array<string | null> = [];

  function addAssignment(column: string, value: string | null) {
    params.push(value);
    assignments.push(`${column} = $${params.length}`);
  }

  if (values.title !== undefined) {
    addAssignment("title", values.title);
  }
  if (values.description !== undefined) {
    addAssignment("description", values.description);
  }
  if (values.customerId !== undefined) {
    addAssignment("customer_id", values.customerId);
  }
  if (values.departmentId !== undefined) {
    addAssignment("department_id", values.departmentId);
  }
  if (values.assignedTechnicianId !== undefined) {
    addAssignment("assigned_technician_id", values.assignedTechnicianId);
  }
  if (values.status !== undefined) {
    addAssignment("status", values.status);
  }
  if (values.priority !== undefined) {
    addAssignment("priority", values.priority);
  }

  params.push(id);

  await db.query(
    `
      UPDATE service_requests
      SET ${assignments.join(", ")}, updated_at = NOW()
      WHERE id = $${params.length}
    `,
    params
  );
}

export async function listActivityLogs(
  requestId: string,
  db: Queryable = pool
): Promise<ActivityLog[]> {
  const result = await db.query<ActivityLogRow>(
    `
      SELECT
        al.id,
        al.action,
        al.message,
        al.created_at,
        actor.id AS actor_id,
        actor.name AS actor_name,
        actor.email AS actor_email,
        actor.role AS actor_role
      FROM activity_logs al
      INNER JOIN users actor ON actor.id = al.actor_id
      WHERE al.request_id = $1
      ORDER BY al.created_at DESC
    `,
    [requestId]
  );

  return result.rows.map(mapActivityLog);
}

export async function createActivityLog(
  values: CreateActivityLogValues,
  db: Queryable = pool
): Promise<void> {
  await db.query(
    `
      INSERT INTO activity_logs (request_id, actor_id, action, message)
      VALUES ($1, $2, $3, $4)
    `,
    [values.requestId, values.actorId, values.action, values.message]
  );
}

export async function getServiceRequestOptions(
  db: Queryable = pool
): Promise<ServiceRequestOptions> {
  const [customers, departments, technicians] = await Promise.all([
    db.query<{
      id: string;
      name: string;
      email: string;
      phone: string;
      company_name: string | null;
    }>(
      `
        SELECT id, name, email, phone, company_name
        FROM customers
        WHERE status = 'Active'
        ORDER BY name
      `
    ),
    db.query<{ id: string; name: string }>(
      `
        SELECT id, name
        FROM departments
        ORDER BY name
      `
    ),
    db.query<{ id: string; name: string; email: string; role: "Technician" }>(
      `
        SELECT id, name, email, role
        FROM users
        WHERE role = 'Technician' AND active = TRUE
        ORDER BY name
      `
    )
  ]);

  return {
    customers: customers.rows.map(mapCustomer),
    departments: departments.rows.map(mapDepartment),
    technicians: technicians.rows.map(mapUser)
  };
}

export async function activeCustomerExists(
  customerId: string,
  db: Queryable = pool
): Promise<boolean> {
  const result = await db.query<{ exists: boolean }>(
    "SELECT EXISTS(SELECT 1 FROM customers WHERE id = $1 AND status = 'Active')",
    [customerId]
  );

  return result.rows[0]?.exists ?? false;
}

export async function departmentExists(
  departmentId: string,
  db: Queryable = pool
): Promise<boolean> {
  const result = await db.query<{ exists: boolean }>(
    "SELECT EXISTS(SELECT 1 FROM departments WHERE id = $1)",
    [departmentId]
  );

  return result.rows[0]?.exists ?? false;
}

export async function activeTechnicianExists(
  technicianId: string,
  db: Queryable = pool
): Promise<boolean> {
  const result = await db.query<{ exists: boolean }>(
    "SELECT EXISTS(SELECT 1 FROM users WHERE id = $1 AND role = 'Technician' AND active = TRUE)",
    [technicianId]
  );

  return result.rows[0]?.exists ?? false;
}
