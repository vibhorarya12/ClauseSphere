"use client";

import { useOrganizations } from "@/hooks/dashboard/useOrganizations";
import type { ApiRequest } from "@/services/api/apiClient";
import { OnboardingScreen } from "./CreateOrganization";

/** Onboarding: create the first organization, then reload /users/me. */
export function CreateOrganizationFirst({
  request,
  refreshUser,
  onSignOut,
}: {
  request: ApiRequest;
  refreshUser: () => Promise<unknown>;
  onSignOut: () => void;
}) {
  const orgs = useOrganizations(request, refreshUser);
  return (
    <OnboardingScreen
      creating={orgs.creating}
      error={orgs.error}
      onCreate={(name) => void orgs.create(name)}
      onSignOut={onSignOut}
    />
  );
}