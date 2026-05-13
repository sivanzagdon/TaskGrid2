import type { UserRole } from "../auth/authTypes";

export const REQUEST_STATUSES = ["Open", "In Progress", "Resolved", "Closed"] as const;
export const REQUEST_PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type RequestPriority = (typeof REQUEST_PRIORITIES)[number];

export type CustomerSummary = {
  id: string;
  name: string;
  email: string;
  phone: string;
  companyName: string | null;
};

export type DepartmentSummary = {
  id: string;
  name: string;
};

export type UserSummary = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type ServiceRequest = {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  priority: RequestPriority;
  customer: CustomerSummary;
  department: DepartmentSummary;
  assignedTechnician: UserSummary | null;
  createdBy: UserSummary;
  createdAt: string;
  updatedAt: string;
};

export type ActivityLog = {
  id: string;
  action: string;
  message: string;
  actor: UserSummary;
  createdAt: string;
};

export type ServiceRequestDetail = ServiceRequest & {
  activityLogs: ActivityLog[];
};

export type ServiceRequestOptions = {
  customers: CustomerSummary[];
  departments: DepartmentSummary[];
  technicians: UserSummary[];
};

export type CreateServiceRequestPayload = {
  title: string;
  description: string;
  customerId: string;
  departmentId: string;
  assignedTechnicianId: string | null;
  priority: RequestPriority;
};

export type UpdateServiceRequestPayload = Partial<{
  title: string;
  description: string;
  customerId: string;
  departmentId: string;
  assignedTechnicianId: string | null;
  status: RequestStatus;
  priority: RequestPriority;
}>;
