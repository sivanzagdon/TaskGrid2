import { useQuery } from "@tanstack/react-query";
import { Card } from "../components/ui/Card";
import { useAuth } from "../features/auth/AuthProvider";
import { fetchDashboardSummary } from "../features/dashboard/dashboardApi";
import type { DashboardSummary } from "../features/dashboard/dashboardTypes";

const roleCapabilities = {
  Admin: ["Manage all users", "View every department", "Override assignments"],
  Manager: ["Create requests", "Assign technicians", "Update priorities"],
  Technician: ["View assigned work", "Update request status", "Add activity notes"]
};

export function DashboardPage() {
  const { user } = useAuth();
  const capabilities = user ? roleCapabilities[user.role] : [];
  const summaryQuery = useQuery({
    queryKey: ["dashboard", "summary"],
    queryFn: fetchDashboardSummary
  });
  const summary = summaryQuery.data;
  const isTechnician = user?.role === "Technician";

  const metricCards = buildMetricCards(summary, isTechnician);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
          Dashboard
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">
          Operations dashboard
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          {isTechnician
            ? "Track your assigned service work and keep statuses current."
            : "Monitor request volume, urgency, assignments, and completion across the team."}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Current user</p>
          <p className="mt-2 text-2xl font-semibold">{user?.name}</p>
          <p className="mt-1 text-sm text-slate-500">{user?.email}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Role foundation</p>
          <p className="mt-2 text-2xl font-semibold">{user?.role}</p>
          <p className="mt-1 text-sm text-slate-500">Protected by API middleware</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Session status</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-600">Active</p>
          <p className="mt-1 text-sm text-slate-500">JWT stored as httpOnly cookie</p>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {summaryQuery.isLoading ? (
          <Card className="p-5 text-sm text-slate-500 md:col-span-2 xl:col-span-5">
            Loading dashboard counts...
          </Card>
        ) : summaryQuery.isError ? (
          <Card className="p-5 text-sm text-red-600 md:col-span-2 xl:col-span-5">
            Unable to load dashboard counts.
          </Card>
        ) : (
          metricCards.map((metric) => (
            <Card className="p-5" key={metric.label}>
              <p className="text-sm text-slate-500">{metric.label}</p>
              <p className="mt-2 text-3xl font-semibold">{metric.value}</p>
              <p className="mt-1 text-sm text-slate-500">{metric.description}</p>
            </Card>
          ))
        )}
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold">Available role actions</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {capabilities.map((capability) => (
            <div
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700"
              key={capability}
            >
              {capability}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function buildMetricCards(summary: DashboardSummary | undefined, isTechnician: boolean) {
  const counts = summary ?? {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    urgent: 0,
    unassigned: 0
  };

  return [
    {
      label: isTechnician ? "Assigned to you" : "Total requests",
      value: counts.total,
      description: isTechnician ? "Visible technician workload" : "All active service work"
    },
    {
      label: "Open",
      value: counts.open,
      description: "Requests waiting to start"
    },
    {
      label: "In progress",
      value: counts.inProgress,
      description: "Work currently underway"
    },
    {
      label: "Resolved",
      value: counts.resolved,
      description: "Completed but not closed"
    },
    {
      label: isTechnician ? "Urgent assigned" : "Unassigned",
      value: isTechnician ? counts.urgent : counts.unassigned,
      description: isTechnician ? "Highest-priority work" : "Needs technician assignment"
    }
  ];
}
