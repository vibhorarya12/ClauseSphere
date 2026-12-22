"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandMark } from "@/components/brand-mark";
import { CreateOrganizationFirst } from "@/components/dashboard/CreateOrganizationFirst";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ToastProvider } from "@/components/dashboard/Toast";
import { Skeleton } from "@/components/workspace-ui";
import { useApiClient } from "@/hooks/dashboard/useApiClient";
import { useCurrentUser } from "@/hooks/dashboard/useCurrentUser";

function LoadingScreen() {
  return (
    <main
      role="status"
      aria-label="Loading your workspace"
      className="flex min-h-dvh flex-1 flex-col items-center justify-center gap-6 bg-ivory px-5"
    >
      <BrandMark className="h-9 w-9" />
      <div className="w-full max-w-sm space-y-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </main>
  );
}

function Authenticated({ clerkUserId }: { clerkUserId: string }) {
  const request = useApiClient();
  const { signOut } = useClerk();
  const current = useCurrentUser(request, clerkUserId);
  const { refresh } = current;

  if (!current.data) {
    if (current.error) {
      return (
        <main className="flex min-h-dvh flex-1 items-center justify-center bg-ivory px-5">
          <div className="max-w-md">
            <h1 className="font-serif text-[2rem] leading-tight tracking-[-0.02em]">
              We couldn&apos;t load your account
            </h1>
            <p role="alert" className="mt-3 text-[0.95rem] leading-relaxed text-quiet">
              {current.error.message}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={current.reload} className="btn btn-ink">
                Try again
              </button>
              <button
                type="button"
                onClick={() => void signOut({ redirectUrl: "/auth" })}
                className="btn btn-ghost"
              >
                Sign out
              </button>
            </div>
          </div>
        </main>
      );
    }
    return <LoadingScreen />;
  }

  if (current.data.organizations.length === 0) {
    return (
      <CreateOrganizationFirst
        request={request}
        refreshUser={refresh}
        onSignOut={() => void signOut({ redirectUrl: "/auth" })}
      />
    );
  }

  return <DashboardShell request={request} user={current.data} refreshUser={refresh} />;
}

export default function DashboardPage() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const signedOut = isLoaded && (!isSignedIn || !userId);

  useEffect(() => {
    if (signedOut) router.replace("/auth");
  }, [signedOut, router]);

  return (
    <ToastProvider>
      {isLoaded && userId ? <Authenticated clerkUserId={userId} /> : <LoadingScreen />}
    </ToastProvider>
  );
}