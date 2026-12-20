"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { syncBackendUser, type BackendUser } from "@/services/auth/backendUser";

/** Profile fields as Clerk holds them (Clerk remains the store for these). */
export interface ClerkProfile {
  clerkUserId: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
}

export type BackendUserStatus = "loading" | "signed-out" | "synced" | "error";

export interface BackendUserValue {
  status: BackendUserStatus;
  /** Local user row from the ClauseSphere backend, once registered. */
  backendUser: BackendUser | null;
  /** Name, email and profile image from Clerk. */
  profile: ClerkProfile | null;
  error: string | null;
  retry: () => void;
}

const BackendUserContext = createContext<BackendUserValue | null>(null);

interface SyncResult {
  clerkUserId: string;
  attempt: number;
  backendUser: BackendUser | null;
  error: string | null;
}

/**
 * Once a user is signed in with Clerk, asks the backend for `/users/me`. The
 * backend registers the user (Clerk id and email) on that first call.
 */
export function BackendUserProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const { user } = useUser();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<SyncResult | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;
    let cancelled = false;
    syncBackendUser(userId, () => getToken())
      .then((backendUser) => {
        if (!cancelled) {
          setResult({ clerkUserId: userId, attempt, backendUser, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setResult({
            clerkUserId: userId,
            attempt,
            backendUser: null,
            error:
              error instanceof Error
                ? error.message
                : "Could not load your profile from the server.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, userId, getToken, attempt]);

  const value = useMemo<BackendUserValue>(() => {
    const profile: ClerkProfile | null =
      isSignedIn && user
        ? {
            clerkUserId: user.id,
            email: user.primaryEmailAddress?.emailAddress ?? null,
            firstName: user.firstName,
            lastName: user.lastName,
            imageUrl: user.imageUrl || null,
          }
        : null;

    const retry = () => {
      setResult(null);
      setAttempt((n) => n + 1);
    };

    if (!isLoaded) {
      return { status: "loading", backendUser: null, profile, error: null, retry };
    }
    if (!isSignedIn || !userId) {
      return { status: "signed-out", backendUser: null, profile: null, error: null, retry };
    }
    if (!result || result.clerkUserId !== userId || result.attempt !== attempt) {
      return { status: "loading", backendUser: null, profile, error: null, retry };
    }
    if (result.error) {
      return { status: "error", backendUser: null, profile, error: result.error, retry };
    }
    return {
      status: "synced",
      backendUser: result.backendUser,
      profile,
      error: null,
      retry,
    };
  }, [isLoaded, isSignedIn, userId, user, result, attempt]);

  return (
    <BackendUserContext.Provider value={value}>
      {children}
    </BackendUserContext.Provider>
  );
}

/** Read the signed-in user's backend record and Clerk profile. */
export function useBackendUser(): BackendUserValue {
  const value = useContext(BackendUserContext);
  if (!value) {
    throw new Error("useBackendUser must be used inside <BackendUserProvider>.");
  }
  return value;
}