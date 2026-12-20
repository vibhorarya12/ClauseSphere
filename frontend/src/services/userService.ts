import type { ApiRequest } from "./api/apiClient";
import type { CurrentUser } from "./apiTypes";

const inflight = new Map<string, Promise<CurrentUser>>();

/**
 * GET /users/me. The backend creates the local user on first call, so
 * concurrent first calls must not race: requests sharing a `dedupeKey` (the
 * Clerk user id) share one in-flight promise.
 */
export function fetchCurrentUser(
  request: ApiRequest,
  dedupeKey?: string,
): Promise<CurrentUser> {
  if (!dedupeKey) return request<CurrentUser>("/users/me");

  const existing = inflight.get(dedupeKey);
  if (existing) return existing;

  const pending = request<CurrentUser>("/users/me");
  inflight.set(dedupeKey, pending);
  const clear = () => {
    if (inflight.get(dedupeKey) === pending) inflight.delete(dedupeKey);
  };
  pending.then(clear, clear);
  return pending;
}
