"use client";

import { useAuth, useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5 shrink-0">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function GoogleSignIn() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn } = useSignIn();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A session that appears while this page is open (for example from another
  // tab) should not leave the user on the sign-in screen.
  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace("/dashboard");
  }, [isLoaded, isSignedIn, router]);

  const handleClick = async () => {
    if (pending || !isLoaded) return;
    setError(null);
    setPending(true);
    try {
      // Hands the browser to Google through Clerk. On success the page
      // navigates away, so `pending` stays on until it does.
      const { error: ssoError } = await signIn.sso({
        strategy: "oauth_google",
        redirectUrl: "/dashboard",
        redirectCallbackUrl: "/sso-callback",
      });
      if (ssoError) {
        setError(ssoError.message || "Google sign-in could not start. Please try again.");
        setPending(false);
      }
    } catch {
      setError("Google sign-in could not start. Please try again.");
      setPending(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending || !isLoaded}
        aria-busy={pending}
        className="group flex w-full items-center justify-center gap-3 border border-ink bg-paper px-5 py-4 text-[0.98rem] font-semibold text-ink shadow-[0_0_0_0_var(--color-ink)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] focus-visible:-translate-x-0.5 focus-visible:-translate-y-0.5 focus-visible:shadow-[4px_4px_0_0_var(--color-ink)] active:translate-x-0 active:translate-y-0 active:shadow-none disabled:cursor-wait disabled:opacity-80"
      >
        {pending ? (
          <span
            aria-hidden
            className="h-5 w-5 animate-spin rounded-full border-2 border-ink/20 border-t-ink"
          />
        ) : (
          <GoogleG />
        )}
        {pending ? "Opening Google…" : isLoaded ? "Continue with Google" : "Loading…"}
      </button>

      <p
        role="status"
        aria-live="polite"
        className={`mt-4 border-l-2 border-alert pl-3 text-[0.82rem] leading-relaxed text-alert ${
          error ? "" : "sr-only"
        }`}
      >
        {error}
      </p>
    </div>
  );
}