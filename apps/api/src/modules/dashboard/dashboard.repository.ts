import { pool, type Queryable } from "../../db/pool.js";
import type { DashboardSummary } from "./dashboard.types.js";

type DashboardSummaryRow = {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  urgent: number;
  unassigned: number;
};

export async function getDashboardSummary(
  assignedTechnicianId?: string,
  db: Queryable = pool
): Promise<DashboardSummary> {
  const params = assignedTechnicianId ? [assignedTechnicianId] : [];
  const result = await db.query<DashboardSummaryRow>(
    `
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'Open')::int AS open,
        COUNT(*) FILTER (WHERE status = 'In Progress')::int AS in_progress,
        COUNT(*) FILTER (WHERE status = 'Resolved')::int AS resolved,
        COUNT(*) FILTER (WHERE priority = 'Urgent')::int AS urgent,
        COUNT(*) FILTER (WHERE assigned_technician_id IS NULL)::int AS unassigned
      FROM service_requests
      ${assignedTechnicianId ? "WHERE assigned_technician_id = $1" : ""}
    `,
    params
  );

  const row = result.rows[0];

  return {
    total: row?.total ?? 0,
    open: row?.open ?? 0,
    inProgress: row?.in_progress ?? 0,
    resolved: row?.resolved ?? 0,
    urgent: row?.urgent ?? 0,
    unassigned: row?.unassigned ?? 0
  };
}
