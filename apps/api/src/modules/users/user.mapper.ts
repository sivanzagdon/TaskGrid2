import type { AuthUser, UserRecord, UserRole } from "./user.types.js";

type UserRow = {
  id: string;
  name: string;
  email: string;
  password_hash?: string;
  role: UserRole;
  department_id: string | null;
  active: boolean;
};

export function mapAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    departmentId: row.department_id,
    active: row.active
  };
}

export function mapUserRecord(row: UserRow & { password_hash: string }): UserRecord {
  return {
    ...mapAuthUser(row),
    passwordHash: row.password_hash
  };
}
