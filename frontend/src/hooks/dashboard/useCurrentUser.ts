"use client";

import { useCallback } from "react";
import type { ApiRequest } from "@/services/api/apiClient";
import { fetchCurrentUser } from "@/services/userService";
import type { CurrentUser } from "@/services/apiTypes";
import { useResource, type Resource } from "./useResource";

/** GET /users/me. The backend creates the local user on first call. */
export function useCurrentUser(request: ApiRequest, clerkUserId: string): Resource<CurrentUser> {
  const load = useCallback(
    () => fetchCurrentUser(request, clerkUserId),
    [request, clerkUserId],
  );
  return useResource(load, clerkUserId);
}