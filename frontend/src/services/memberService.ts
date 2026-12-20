import type { ApiRequest } from "./api/apiClient";
import type { OrganizationMember, OrganizationRole } from "./apiTypes";

export function listMembers(request: ApiRequest, orgId: number): Promise<OrganizationMember[]> {
  return request<OrganizationMember[]>(`/organizations/${orgId}/members`);
}

/** The endpoint takes a Clerk user id, not an email address. */
export function addMember(
  request: ApiRequest,
  orgId: number,
  clerkUserId: string,
  role: OrganizationRole,
): Promise<OrganizationMember> {
  return request<OrganizationMember>(`/organizations/${orgId}/members`, {
    method: "POST",
    json: { clerk_user_id: clerkUserId, role },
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
