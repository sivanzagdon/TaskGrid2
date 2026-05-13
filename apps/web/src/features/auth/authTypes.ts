export type UserRole = "Admin" | "Manager" | "Technician";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  active: boolean;
};

export type AuthResponse = {
  user: AuthUser;
};
