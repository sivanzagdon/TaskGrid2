export const USER_ROLES = ["Admin", "Manager", "Technician"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  active: boolean;
};

export type UserRecord = AuthUser & {
  passwordHash: string;
};
