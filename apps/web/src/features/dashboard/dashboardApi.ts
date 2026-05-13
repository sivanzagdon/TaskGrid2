import { apiFetch } from "../../lib/api";
import type { DashboardSummary } from "./dashboardTypes";

export async function fetchDashboardSummary() {
  const response = await apiFetch<{ summary: DashboardSummary }>("/dashboard/summary");
  return response.summary;
}
