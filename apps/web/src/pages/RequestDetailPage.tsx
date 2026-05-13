import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useAuth } from "../features/auth/AuthProvider";
import {
  fetchServiceRequest,
  fetchServiceRequestOptions,
  updateServiceRequest
} from "../features/requests/requestApi";
import {
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  type RequestPriority,
  type RequestStatus,
  type UpdateServiceRequestPayload
} from "../features/requests/requestTypes";
import { ApiError } from "../lib/api";
import { cn } from "../lib/cn";

type FormState = {
  title: string;
  description: string;
  customerId: string;
  departmentId: string;
  assignedTechnicianId: string;
  status: RequestStatus;
  priority: RequestPriority;
};

const initialForm: FormState = {
  title: "",
  description: "",
  customerId: "",
  departmentId: "",
  assignedTechnicianId: "",
  status: "Open",
  priority: "Medium"
};

const statusStyles: Record<RequestStatus, string> = {
  Open: "bg-sky-50 text-sky-700 border-sky-200",
  "In Progress": "bg-amber-50 text-amber-700 border-amber-200",
  Resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Closed: "bg-slate-100 text-slate-600 border-slate-200"
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function RequestDetailPage() {
  const { requestId } = useParams();
  const { user } = useAuth();
  const canManage = user?.role === "Admin" || user?.role === "Manager";
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState<string | null>(null);

  const requestQuery = useQuery({
    queryKey: ["service-requests", requestId],
    queryFn: () => fetchServiceRequest(requestId ?? ""),
    enabled: Boolean(requestId)
  });

  const optionsQuery = useQuery({
    queryKey: ["service-requests", "options"],
    queryFn: fetchServiceRequestOptions,
    enabled: canManage
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateServiceRequestPayload) =>
      updateServiceRequest(requestId ?? "", payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard", "summary"] }),
        queryClient.invalidateQueries({ queryKey: ["service-requests"] }),
        queryClient.invalidateQueries({ queryKey: ["service-requests", requestId] })
      ]);
    }
  });

  useEffect(() => {
    if (!requestQuery.data) {
      return;
    }

    setForm({
      title: requestQuery.data.title,
      description: requestQuery.data.description,
      customerId: requestQuery.data.customer.id,
      departmentId: requestQuery.data.department.id,
      assignedTechnicianId: requestQuery.data.assignedTechnician?.id ?? "",
      status: requestQuery.data.status,
      priority: requestQuery.data.priority
    });
  }, [requestQuery.data]);

  function updateField<TKey extends keyof FormState>(key: TKey, value: FormState[TKey]) {
    setForm((current) => ({
      ...current,
      [key]: value
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload: UpdateServiceRequestPayload = canManage
      ? {
          title: form.title,
          description: form.description,
          customerId: form.customerId,
          departmentId: form.departmentId,
          assignedTechnicianId: form.assignedTechnicianId || null,
          status: form.status,
          priority: form.priority
        }
      : {
          status: form.status
        };

    try {
      await updateMutation.mutateAsync(payload);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to update request");
    }
  }

  if (requestQuery.isLoading) {
    return <Card className="p-6 text-sm text-slate-500">Loading service request...</Card>;
  }

  if (requestQuery.isError || !requestQuery.data) {
    return (
      <Card className="p-6">
        <p className="text-sm text-red-600">Unable to load this service request.</p>
        <Link className="mt-4 inline-block text-sm font-medium text-slate-600" to="/requests">
          Back to requests
        </Link>
      </Card>
    );
  }

  const request = requestQuery.data;
  const optionsLoading = canManage && optionsQuery.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link className="text-sm font-medium text-slate-500 hover:text-slate-950" to="/requests">
            Back to requests
          </Link>
          <p className="mt-4 text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
            Service Request
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">{request.title}</h2>
          <p className="mt-2 text-sm text-slate-500">
            Created by {request.createdBy.name} on {formatDate(request.createdAt)}
          </p>
        </div>
        <span
          className={cn(
            "w-fit rounded-full border px-3 py-1 text-sm font-medium",
            statusStyles[request.status]
          )}
        >
          {request.status}
        </span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="p-6">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {optionsQuery.isError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                Unable to load assignment options. Status updates are still available.
              </div>
            ) : null}

            {canManage ? (
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>Title</span>
                <Input
                  minLength={3}
                  onChange={(event) => updateField("title", event.target.value)}
                  required
                  value={form.title}
                />
              </label>
            ) : (
              <ReadOnlyField label="Title" value={request.title} />
            )}

            {canManage ? (
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>Description</span>
                <textarea
                  className="min-h-32 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                  minLength={10}
                  onChange={(event) => updateField("description", event.target.value)}
                  required
                  value={form.description}
                />
              </label>
            ) : (
              <ReadOnlyField label="Description" value={request.description} />
            )}

            <div className="grid gap-5 md:grid-cols-2">
              {canManage ? (
                <label className="block space-y-2 text-sm font-medium text-slate-700">
                  <span>Customer</span>
                  <select
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                    disabled={optionsLoading}
                    onChange={(event) => updateField("customerId", event.target.value)}
                    required
                    value={form.customerId}
                  >
                    <option value={request.customer.id}>{request.customer.name}</option>
                    {optionsQuery.data?.customers
                      .filter((customer) => customer.id !== request.customer.id)
                      .map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name}
                        </option>
                      ))}
                  </select>
                </label>
              ) : (
                <ReadOnlyField label="Customer" value={request.customer.name} />
              )}

              {canManage ? (
                <label className="block space-y-2 text-sm font-medium text-slate-700">
                  <span>Department</span>
                  <select
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                    disabled={optionsLoading}
                    onChange={(event) => updateField("departmentId", event.target.value)}
                    required
                    value={form.departmentId}
                  >
                    <option value={request.department.id}>{request.department.name}</option>
                    {optionsQuery.data?.departments
                      .filter((department) => department.id !== request.department.id)
                      .map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                  </select>
                </label>
              ) : (
                <ReadOnlyField label="Department" value={request.department.name} />
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>Status</span>
                <select
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                  onChange={(event) =>
                    updateField("status", event.target.value as RequestStatus)
                  }
                  value={form.status}
                >
                  {REQUEST_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              {canManage ? (
                <label className="block space-y-2 text-sm font-medium text-slate-700">
                  <span>Priority</span>
                  <select
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                    onChange={(event) =>
                      updateField("priority", event.target.value as RequestPriority)
                    }
                    value={form.priority}
                  >
                    {REQUEST_PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <ReadOnlyField label="Priority" value={request.priority} />
              )}

              {canManage ? (
                <label className="block space-y-2 text-sm font-medium text-slate-700">
                  <span>Assignee</span>
                  <select
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                    disabled={optionsLoading}
                    onChange={(event) =>
                      updateField("assignedTechnicianId", event.target.value)
                    }
                    value={form.assignedTechnicianId}
                  >
                    <option value="">Unassigned</option>
                    {optionsQuery.data?.technicians.map((technician) => (
                      <option key={technician.id} value={technician.id}>
                        {technician.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <ReadOnlyField
                  label="Assignee"
                  value={request.assignedTechnician?.name ?? "Unassigned"}
                />
              )}
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button disabled={updateMutation.isPending || optionsLoading} type="submit">
                {updateMutation.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold">Activity</h3>
          <div className="mt-5 space-y-4">
            {request.activityLogs.length === 0 ? (
              <p className="text-sm text-slate-500">No activity has been recorded yet.</p>
            ) : (
              request.activityLogs.map((log) => (
                <div className="border-l-2 border-slate-200 pl-4" key={log.id}>
                  <p className="text-sm font-medium text-slate-950">{log.message}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {log.actor.name} · {formatDate(log.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-slate-700">{label}</p>
      <p className="min-h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-slate-700">
        {value}
      </p>
    </div>
  );
}
