"use client";

import { useState } from "react";
import { useOrganization } from "@/hooks/dashboard/useOrganization";
import { useOrganizations } from "@/hooks/dashboard/useOrganizations";
import type { ApiRequest } from "@/services/api/apiClient";
import type { CurrentUser } from "@/services/apiTypes";
import { CreateOrganizationDialog } from "./CreateOrganization";
import { OrgWorkspace } from "./OrgWorkspace";
import { useToast } from "./Toast";

/** Picks the active organization and remounts the workspace when it changes. */
export function DashboardShell({
  request,
  user,
  refreshUser,
}: {
  request: ApiRequest;
  user: CurrentUser;
  refreshUser: () => Promise<unknown>;
}) {
  const { notify } = useToast();
  const organization = useOrganization(request, user.organizations);
  const orgs = useOrganizations(request, refreshUser);
  const [creating, setCreating] = useState(false);
  const { select } = organization;
  const { create, clearError } = orgs;

  const handleCreate = async (name: string) => {
    const org = await create(name);
    if (org) {
      select(org.id);
      setCreating(false);
      notify("success", `Organization “${org.name}” created.`);
    }
  };

  return (
    <>
      <OrgWorkspace
        key={organization.id}
        request={request}
        user={user}
        organization={organization}
        organizations={user.organizations}
        onSelectOrg={select}
        onCreateOrg={() => {
          clearError();
          setCreating(true);
        }}
      />
      {creating && (
        <CreateOrganizationDialog
          creating={orgs.creating}
          error={orgs.error}
          onCreate={(name) => void handleCreate(name)}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}