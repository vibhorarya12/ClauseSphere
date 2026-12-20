"use client";

import { useCallback, useState } from "react";
import { describeError, type ApiRequest } from "@/services/api/apiClient";
import { createOrganization } from "@/services/organizationService";
import type { Organization } from "@/services/apiTypes";

/**
 * Creates an organization (the caller becomes admin), then refreshes
 * /users/me so the new membership appears. Resolves with the organization,
 * or null after setting `error`.
 */
export function useOrganizations(request: ApiRequest, refreshUser: () => Promise<unknown>) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = useCallback(
    async (name: string): Promise<Organization | null> => {
      setCreating(true);
      setError(null);
      try {
        const org = await createOrganization(request, name);
        await refreshUser();
        return org;
      } catch (err) {
        setError(describeError(err).message);
        return null;
      } finally {
        setCreating(false);
      }
    },
    [request, refreshUser],
  );

  const clearError = useCallback(() => setError(null), []);
  return { create, creating, error, clearError };
}