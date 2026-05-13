import type { AuthUser } from "../users/user.types.js";
import { getDashboardSummary } from "./dashboard.repository.js";
import type { DashboardSummary } from "./dashboard.types.js";

export async function getDashboardSummaryForUser(
  user: AuthUser
): Promise<DashboardSummary> {
  return getDashboardSummary(user.role === "Technician" ? user.id : undefined);
}
