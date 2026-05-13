import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useAuth } from "../features/auth/AuthProvider";
import { ApiError } from "../lib/api";
import {
  createServiceRequest,
  fetchServiceRequestOptions
} from "../features/requests/requestApi";
import {
  REQUEST_PRIORITIES,
  type CreateServiceRequestPayload,
  type RequestPriority
} from "../features/requests/requestTypes";

type FormState = {
  title: string;
  description: string;
  customerId: string;
  departmentId: string;
  assignedTechnicianId: string;
  priority: RequestPriority;
};

const initialForm: FormState = {
  title: "",
  description: "",
  customerId: "",
  departmentId: "",
  assignedTechnicianId: "",
  priority: "Medium"
};

export function RequestCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canCreate = user?.role === "Admin" || user?.role === "Manager";
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState<string | null>(null);

  const optionsQuery = useQuery({
    queryKey: ["service-requests", "options"],
    queryFn: fetchServiceRequestOptions,
    enabled: canCreate
  });

  const createMutation = useMutation({
    mutationFn: createServiceRequest,
    onSuccess: async (request) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard", "summary"] }),
        queryClient.invalidateQueries({ queryKey: ["service-requests"] })
      ]);
      navigate(`/requests/${request.id}`);
    }
  });
  const options = optionsQuery.data;

  if (!canCreate) {
    return (
      <Card className="mx-auto max-w-2xl p-6">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
          Access restricted
        </p>
        <h2 className="mt-2 text-2xl font-semibold">Managers create service requests</h2>
        <p className="mt-2 text-sm text-slate-500">
          Technicians can view assigned work and update request status from the request
          detail page.
        </p>
        <Link
          className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-medium text-white transition hover:bg-slate-800"
          to="/requests"
        >
          Back to requests
        </Link>
      </Card>
    );
  }

  function updateField<TKey extends keyof FormState>(key: TKey, value: FormState[TKey]) {
    setForm((current) => ({
      ...current,
      [key]: value
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!form.customerId || !form.departmentId) {
      setError("Choose a customer and department before creating the request.");
      return;
    }

    const payload: CreateServiceRequestPayload = {
      title: form.title,
      description: form.description,
      customerId: form.customerId,
      departmentId: form.departmentId,
      assignedTechnicianId: form.assignedTechnicianId || null,
      priority: form.priority
    };

    try {
      await createMutation.mutateAsync(payload);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to create request");
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link className="text-sm font-medium text-slate-500 hover:text-slate-950" to="/requests">
          Back to requests
        </Link>
        <p className="mt-4 text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
          New Service Request
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">
          Capture customer work
        </h2>
      </div>

      <Card className="p-6">
        {optionsQuery.isLoading ? (
          <p className="text-sm text-slate-500">Loading form options...</p>
        ) : optionsQuery.isError || !options ? (
          <p className="text-sm text-red-600">
            Unable to load customers, departments, and technicians.
          </p>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>Customer</span>
                <select
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                  onChange={(event) => updateField("customerId", event.target.value)}
                  required
                  value={form.customerId}
                >
                  <option value="">Choose customer</option>
                  {options.customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>Department</span>
                <select
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                  onChange={(event) => updateField("departmentId", event.target.value)}
                  required
                  value={form.departmentId}
                >
                  <option value="">Choose department</option>
                  {options.departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Title</span>
              <Input
                minLength={3}
                onChange={(event) => updateField("title", event.target.value)}
                required
                value={form.title}
              />
            </label>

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

            <div className="grid gap-5 md:grid-cols-2">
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

              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>Assignee</span>
                <select
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                  onChange={(event) => updateField("assignedTechnicianId", event.target.value)}
                  value={form.assignedTechnicianId}
                >
                  <option value="">Unassigned</option>
                  {options.technicians.map((technician) => (
                    <option key={technician.id} value={technician.id}>
                      {technician.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-3">
              <Link
                className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
                to="/requests"
              >
                Cancel
              </Link>
              <Button disabled={createMutation.isPending} type="submit">
                {createMutation.isPending ? "Creating..." : "Create request"}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
