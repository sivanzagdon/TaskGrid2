import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(currentDir, "schema.sql");

async function runSchema() {
  const schema = await readFile(schemaPath, "utf8");
  await pool.query(schema);
  console.log("Database schema is ready.");
}

runSchema()
  .catch((error: unknown) => {
    console.error("Failed to apply schema.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
