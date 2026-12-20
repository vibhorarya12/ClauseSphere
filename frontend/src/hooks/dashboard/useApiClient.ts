"use client";

import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import {
  ApiError,
  apiRequest,
  type ApiRequest,
  type RequestOptions,
} from "@/services/api/apiClient";

/**
 * Returns a stable request function that signs every call with the current
 * Clerk session token. With no Clerk session it sends the user to the sign-in
 * page. Other 401s are surfaced as errors, not redirects: the proxy sends
 * signed-in users back from /auth, so redirecting would loop.
 */
export function useApiClient(): ApiRequest {
  const { getToken } = useAuth();
  const router = useRouter();
  const getTokenRef = useRef(getToken);
  const routerRef = useRef(router);

  useEffect(() => {
    getTokenRef.current = getToken;
    routerRef.current = router;
  });

  return useCallback(async <T,>(path: string, options?: RequestOptions): Promise<T> => {
    try {
      return await apiRequest<T>(path, (opts) => getTokenRef.current(opts), options);
    } catch (error) {
      if (error instanceof ApiError && error.code === "no-token") {
        routerRef.current.replace("/auth");
      }
      throw error;
    }
  }, []);
}