"use client";

import { useCallback, useState } from "react";
import { describeError, type ApiRequest } from "@/services/api/apiClient";
import { addMember, listMembers, removeMember, updateMemberRole } from "@/services/memberService";
import type { OrganizationRole } from "@/services/apiTypes";
import { useResource } from "./useResource";

/** Mutations resolve with an error message, or null on success. */
export function useMembers(request: ApiRequest, orgId: number) {
  const list = useResource(
    useCallback(() => listMembers(request, orgId), [request, orgId]),
    orgId,
  );
  /** user_id of the member being changed, or "add" while adding. */
  const [busy, setBusy] = useState<number | "add" | null>(null);
  const { refresh } = list;

  const mutate = useCallback(
    async (who: number | "add", action: () => Promise<unknown>): Promise<string | null> => {
      setBusy(who);
      try {
        await action();
        await refresh();
        return null;
      } catch (error) {
        return describeError(error).message;
      } finally {
        setBusy(null);
      }
    },
    [refresh],
  );

  const add = useCallback(
    (clerkUserId: string, role: OrganizationRole) =>
      mutate("add", () => addMember(request, orgId, clerkUserId, role)),
    [mutate, request, orgId],
  );
  const changeRole = useCallback(
    (userId: number, role: OrganizationRole) =>
      mutate(userId, () => updateMemberRole(request, orgId, userId, role)),
    [mutate, request, orgId],
  );
  const remove = useCallback(
    (userId: number) => mutate(userId, () => removeMember(request, orgId, userId)),
    [mutate, request, orgId],
  );

  return {
    members: list.data ?? [],
    loaded: list.data !== null,
    loading: list.loading,
    error: list.error,
    reload: list.reload,
    busy,
    add,
    changeRole,
    remove,
  };
}