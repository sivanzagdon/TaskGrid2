import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card } from "../components/ui/Card";
import { useAuth } from "../features/auth/AuthProvider";
import { fetchServiceRequests } from "../features/requests/requestApi";
import type { RequestPriority, RequestStatus } from "../features/requests/requestTypes";
import { cn } from "../lib/cn";

const statusStyles: Record<RequestStatus, string> = {
  Open: "bg-sky-50 text-sky-700 border-sky-200",
  "In Progress": "bg-amber-50 text-amber-700 border-amber-200",
  Resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Closed: "bg-slate-100 text-slate-600 border-slate-200"
};

const priorityStyles: Record<RequestPriority, string> = {
  Low: "bg-slate-50 text-slate-600 border-slate-200",
  Medium: "bg-blue-50 text-blue-700 border-blue-200",
  High: "bg-orange-50 text-orange-700 border-orange-200",
  Urgent: "bg-red-50 text-red-700 border-red-200"
};

function Badge({ children, className }: { children: string; className: string }) {
  return (
    <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", className)}>
      {children}
    </span>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function RequestsPage() {
  const { user } = useAuth();
  const canCreate = user?.role === "Admin" || user?.role === "Manager";
  const requestsQuery = useQuery({
    queryKey: ["service-requests"],
    queryFn: fetchServiceRequests
  });
  const requests = requestsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
            Service Requests
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Active operational work
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review customer work, open request details, and track assignments through
            activity history.
          </p>
        </div>

        {canCreate ? (
          <Link
            className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-medium text-white transition hover:bg-slate-800"
            to="/requests/new"
          >
            New request
          </Link>
        ) : null}
      </div>

      <Card className="overflow-hidden">
        {requestsQuery.isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading service requests...</div>
        ) : requestsQuery.isError ? (
          <div className="p-6 text-sm text-red-600">Unable to load service requests.</div>
        ) : requests.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="text-lg font-semibold">No service requests yet</h3>
            <p className="mt-2 text-sm text-slate-500">
              {canCreate
                ? "Create the first request to start tracking service work."
                : "Assigned service requests will appear here."}
            </p>
            {canCreate ? (
              <Link
                className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-medium text-white transition hover:bg-slate-800"
                to="/requests/new"
              >
                Create request
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Request</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Priority</th>
                  <th className="px-5 py-3 font-semibold">Assignee</th>
                  <th className="px-5 py-3 font-semibold">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {requests.map((request) => (
                  <tr className="hover:bg-slate-50" key={request.id}>
                    <td className="px-5 py-4">
                      <Link
                        className="font-semibold text-slate-950 hover:text-slate-700"
                        to={`/requests/${request.id}`}
                      >
                        {request.title}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">{request.department.name}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <p className="font-medium">{request.customer.name}</p>
                      <p className="text-xs text-slate-500">
                        {request.customer.companyName ?? request.customer.email}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge className={statusStyles[request.status]}>
                        {request.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Badge className={priorityStyles[request.priority]}>
                        {request.priority}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {request.assignedTechnician?.name ?? "Unassigned"}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {formatDate(request.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
