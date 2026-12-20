"use client";

import { useCallback, useState } from "react";
import type { ApiRequest } from "@/services/api/apiClient";
import { getOrganization } from "@/services/organizationService";
import type { Organization, OrganizationMembership } from "@/services/apiTypes";
import { useResource, type Resource } from "./useResource";

const STORAGE_KEY = "clausesphere.activeOrganization";

function readStoredId(): number | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const id = raw === null ? NaN : Number(raw);
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}

function storeId(id: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(id));
  } catch {
    /* storage unavailable: selection just won't persist */
  }
}

export interface ActiveOrganization {
  /** Integer organization id. */
  id: number;
  membership: OrganizationMembership;
  isAdmin: boolean;
  details: Resource<Organization>;
  select: (id: number) => void;
}

/**
 * Tracks which organization is active. A stored id is only honoured if the
 * backend still lists the user as a member; otherwise the first one is used.
 * Call only with a non-empty `memberships` list, from a client-only component.
 */
export function useOrganization(
  request: ApiRequest,
  memberships: OrganizationMembership[],
): ActiveOrganization {
  const [selected, setSelected] = useState<number | null>(readStoredId);

  const membership = memberships.find((m) => m.id === selected) ?? memberships[0];
  const id = membership.id;

  const load = useCallback(() => getOrganization(request, id), [request, id]);
  const details = useResource(load, id);

  const select = useCallback(
    (next: number) => {
      if (!memberships.some((m) => m.id === next)) return;
      storeId(next);
      setSelected(next);
    },
    [memberships],
  );

  return { id, membership, isAdmin: membership.role === "admin", details, select };
}