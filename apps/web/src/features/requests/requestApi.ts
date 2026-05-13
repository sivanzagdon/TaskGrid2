import { apiFetch } from "../../lib/api";
import type {
  CreateServiceRequestPayload,
  ServiceRequest,
  ServiceRequestDetail,
  ServiceRequestOptions,
  UpdateServiceRequestPayload
} from "./requestTypes";

export async function fetchServiceRequests() {
  const response = await apiFetch<{ requests: ServiceRequest[] }>("/service-requests");
  return response.requests;
}

export async function fetchServiceRequest(id: string) {
  const response = await apiFetch<{ request: ServiceRequestDetail }>(
    `/service-requests/${id}`
  );
  return response.request;
}

export async function fetchServiceRequestOptions() {
  return apiFetch<ServiceRequestOptions>("/service-requests/options");
}

export async function createServiceRequest(payload: CreateServiceRequestPayload) {
  const response = await apiFetch<{ request: ServiceRequestDetail }>("/service-requests", {
    method: "POST",
    body: payload
  });
  return response.request;
}

export async function updateServiceRequest(
  id: string,
  payload: UpdateServiceRequestPayload
) {
  const response = await apiFetch<{ request: ServiceRequestDetail }>(
    `/service-requests/${id}`,
    {
      method: "PATCH",
      body: payload
    }
  );
  return response.request;
}
