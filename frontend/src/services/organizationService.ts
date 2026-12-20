import type { ApiRequest } from "./api/apiClient";
import type { Organization } from "./apiTypes";

export function listOrganizations(request: ApiRequest): Promise<Organization[]> {
  return request<Organization[]>("/organizations");
}

export function getOrganization(request: ApiRequest, orgId: number): Promise<Organization> {
  return request<Organization>(`/organizations/${orgId}`);
}

/** The caller becomes the organization's admin. */
export function createOrganization(request: ApiRequest, name: string): Promise<Organization> {
  return request<Organization>("/organizations", { method: "POST", json: { name } });
}
