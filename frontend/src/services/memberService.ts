import type { ApiRequest } from "./api/apiClient";
import type { OrganizationMember, OrganizationRole } from "./apiTypes";

export function listMembers(request: ApiRequest, orgId: number): Promise<OrganizationMember[]> {
  return request<OrganizationMember[]>(`/organizations/${orgId}/members`);
}

/**
 * Adds an existing ClauseSphere user by email. The person must have signed in
 * once, otherwise the backend answers 404. Body is { email, role } only.
 */
export function addMember(
  request: ApiRequest,
  orgId: number,
  email: string,
  role: OrganizationRole,
): Promise<OrganizationMember> {
  return request<OrganizationMember>(`/organizations/${orgId}/members`, {
    method: "POST",
    json: { email, role },
  });
}

export function updateMemberRole(
  request: ApiRequest,
  orgId: number,
  userId: number,
  role: OrganizationRole,
): Promise<OrganizationMember> {
  return request<OrganizationMember>(`/organizations/${orgId}/members/${userId}`, {
    method: "PATCH",
    json: { role },
  });
}

/** Responds 204 No Content. */
export function removeMember(
  request: ApiRequest,
  orgId: number,
  userId: number,
): Promise<void> {
  return request<void>(`/organizations/${orgId}/members/${userId}`, { method: "DELETE" });
}