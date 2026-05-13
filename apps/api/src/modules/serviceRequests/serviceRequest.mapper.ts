import type {
  ActivityLog,
  CustomerSummary,
  DepartmentSummary,
  RequestPriority,
  RequestStatus,
  ServiceRequest,
  UserSummary
} from "./serviceRequest.types.js";
import type { UserRole } from "../users/user.types.js";

export type ServiceRequestRow = {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  priority: RequestPriority;
  created_at: Date;
  updated_at: Date;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_company_name: string | null;
  department_id: string;
  department_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_email: string | null;
  assignee_role: UserRole | null;
  created_by_id: string;
  created_by_name: string;
  created_by_email: string;
  created_by_role: UserRole;
};

export type ActivityLogRow = {
  id: string;
  action: string;
  message: string;
  created_at: Date;
  actor_id: string;
  actor_name: string;
  actor_email: string;
  actor_role: UserRole;
};

export function mapCustomer(row: {
  id: string;
  name: string;
  email: string;
  phone: string;
  company_name: string | null;
}): CustomerSummary {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    companyName: row.company_name
  };
}

export function mapDepartment(row: { id: string; name: string }): DepartmentSummary {
  return {
    id: row.id,
    name: row.name
  };
}

export function mapUser(row: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}): UserSummary {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role
  };
}

export function mapServiceRequest(row: ServiceRequestRow): ServiceRequest {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    customer: {
      id: row.customer_id,
      name: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone,
      companyName: row.customer_company_name
    },
    department: {
      id: row.department_id,
      name: row.department_name
    },
    assignedTechnician:
      row.assignee_id && row.assignee_name && row.assignee_email && row.assignee_role
        ? {
            id: row.assignee_id,
            name: row.assignee_name,
            email: row.assignee_email,
            role: row.assignee_role
          }
        : null,
    createdBy: {
      id: row.created_by_id,
      name: row.created_by_name,
      email: row.created_by_email,
      role: row.created_by_role
    },
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString()
  };
}

export function mapActivityLog(row: ActivityLogRow): ActivityLog {
  return {
    id: row.id,
    action: row.action,
    message: row.message,
    actor: {
      id: row.actor_id,
      name: row.actor_name,
      email: row.actor_email,
      role: row.actor_role
    },
    createdAt: row.created_at.toISOString()
  };
}
