import { apiRequest, type TokenGetter } from "@/services/api/apiClient";
import type { CurrentUser } from "@/services/apiTypes";
import { fetchCurrentUser } from "@/services/userService";

export type BackendUser = CurrentUser;

/**
 * Registers/loads the local user (GET /users/me). Shares one in-flight request
 * with the dashboard so the first-login auto-registration cannot race.
 */
export function syncBackendUser(
  clerkUserId: string,
  getToken: TokenGetter,
): Promise<BackendUser> {
  return fetchCurrentUser(
    (path, options) => apiRequest(path, getToken, options),
    clerkUserId,
  );
}