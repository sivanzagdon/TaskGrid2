import bcrypt from "bcryptjs";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(currentDir, "schema.sql");
const defaultPassword = "Password123!";

async function seed() {
  const schema = await readFile(schemaPath, "utf8");
  await pool.query(schema);

  const passwordHash = await bcrypt.hash(defaultPassword, 12);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const departments = await Promise.all(
      ["Field Operations", "Customer Support", "Facilities"].map(async (name) => {
        const result = await client.query<{ id: string }>(
          `
            INSERT INTO departments (name)
            VALUES ($1)
            ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
            RETURNING id
          `,
          [name]
        );

        return { name, id: result.rows[0]!.id };
      })
    );

    const fieldOpsId = departments.find((department) => department.name === "Field Operations")!.id;
    const supportId = departments.find((department) => department.name === "Customer Support")!.id;

    const users = [
      {
        name: "Avery Admin",
        email: "admin@ops.local",
        role: "Admin",
        departmentId: fieldOpsId
      },
      {
        name: "Maya Manager",
        email: "manager@ops.local",
        role: "Manager",
        departmentId: supportId
      },
      {
        name: "Theo Technician",
        email: "tech@ops.local",
        role: "Technician",
        departmentId: fieldOpsId
      }
    ] as const;

    const seededUsers = await Promise.all(
      users.map(async (user) => {
        const result = await client.query<{ id: string }>(
          `
            INSERT INTO users (name, email, password_hash, role, department_id, active)
            VALUES ($1, $2, $3, $4, $5, TRUE)
            ON CONFLICT (email) DO UPDATE SET
              name = EXCLUDED.name,
              password_hash = EXCLUDED.password_hash,
              role = EXCLUDED.role,
              department_id = EXCLUDED.department_id,
              active = TRUE,
              updated_at = NOW()
            RETURNING id
          `,
          [user.name, user.email, passwordHash, user.role, user.departmentId]
        );

        return { ...user, id: result.rows[0]!.id };
      })
    );

    const customers = await Promise.all(
      [
        {
          name: "Jordan Lee",
          email: "jordan@example.com",
          phone: "555-0101",
          address: "742 Evergreen Terrace",
          companyName: "Northwind Services"
        },
        {
          name: "Priya Shah",
          email: "priya@example.com",
          phone: "555-0199",
          address: "18 Market Street",
          companyName: "Contoso Retail"
        }
      ].map(async (customer) => {
        const result = await client.query<{ id: string }>(
          `
            INSERT INTO customers (name, email, phone, address, company_name, status)
            VALUES ($1, $2, $3, $4, $5, 'Active')
            ON CONFLICT DO NOTHING
            RETURNING id
          `,
          [
            customer.name,
            customer.email,
            customer.phone,
            customer.address,
            customer.companyName
          ]
        );

        if (result.rows[0]) {
          return { ...customer, id: result.rows[0].id };
        }

        const existing = await client.query<{ id: string }>(
          "SELECT id FROM customers WHERE email = $1 LIMIT 1",
          [customer.email]
        );
        return { ...customer, id: existing.rows[0]!.id };
      })
    );

    const manager = seededUsers.find((user) => user.role === "Manager")!;
    const technician = seededUsers.find((user) => user.role === "Technician")!;
    const customer = customers[0]!;

    const request = await client.query<{ id: string }>(
      `
        INSERT INTO service_requests (
          title,
          description,
          customer_id,
          department_id,
          assigned_technician_id,
          status,
          priority,
          created_by_id
        )
        SELECT $1, $2, $3, $4, $5, $6, $7, $8
        WHERE NOT EXISTS (
          SELECT 1 FROM service_requests WHERE title = $1 AND customer_id = $3
        )
        RETURNING id
      `,
      [
        "HVAC inspection",
        "Customer reported irregular airflow in the main office.",
        customer.id,
        fieldOpsId,
        technician.id,
        "Open",
        "High",
        manager.id
      ]
    );

    if (request.rows[0]) {
      await client.query(
        `
          INSERT INTO activity_logs (request_id, actor_id, action, message)
          VALUES ($1, $2, $3, $4)
        `,
        [request.rows[0].id, manager.id, "created", "Seeded initial service request."]
      );
    }

    await client.query("COMMIT");
    console.log("Seed data is ready.");
    console.log(`Demo users all use password: ${defaultPassword}`);
    console.log("admin@ops.local, manager@ops.local, tech@ops.local");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

seed()
  .catch((error: unknown) => {
    console.error("Failed to seed database.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
