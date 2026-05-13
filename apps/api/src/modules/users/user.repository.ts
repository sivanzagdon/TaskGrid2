import type { Queryable } from "../../db/pool.js";
import { pool } from "../../db/pool.js";
import { mapAuthUser, mapUserRecord } from "./user.mapper.js";
import type { AuthUser, UserRecord } from "./user.types.js";

const authUserFields = `
  id,
  name,
  email,
  role,
  department_id,
  active
`;

export async function findActiveUserById(
  id: string,
  db: Queryable = pool
): Promise<AuthUser | null> {
  const result = await db.query(
    `
      SELECT ${authUserFields}
      FROM users
      WHERE id = $1 AND active = TRUE
    `,
    [id]
  );

  return result.rows[0] ? mapAuthUser(result.rows[0]) : null;
}

export async function findUserWithPasswordByEmail(
  email: string,
  db: Queryable = pool
): Promise<UserRecord | null> {
  const result = await db.query(
    `
      SELECT ${authUserFields}, password_hash
      FROM users
      WHERE LOWER(email) = LOWER($1) AND active = TRUE
    `,
    [email]
  );

  return result.rows[0] ? mapUserRecord(result.rows[0]) : null;
}
