"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/brand-mark";

const FOLLOW_UP =
  "Google sign-in needs one more step that this page can't complete. Please try again, or contact support if it keeps happening.";

/** Landing point after Google. Clerk finishes the session, then we go to the dashboard. */
export default function SsoCallbackPage() {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <main className="grid min-h-dvh flex-1 place-items-center bg-ivory px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/" aria-label="ClauseSphere home" className="inline-flex items-center gap-2.5">
          <BrandMark />
          <span className="font-serif text-[1.3rem] font-medium leading-none tracking-[-0.02em]">
            ClauseSphere
          </span>
        </Link>

        <div
          role={problem ? "alert" : "status"}
          className="mt-8 border border-ink bg-paper p-6 sm:p-8"
        >
          {problem ? (
            <>
              <h1 className="font-serif text-[1.9rem] leading-[1.05] tracking-[-0.025em]">
                We couldn&rsquo;t finish signing you in
              </h1>
              <p className="mt-3 text-[0.94rem] leading-relaxed text-quiet">{problem}</p>
              <Link href="/auth" className="btn btn-ink mt-7">
                Back to sign in
              </Link>
            </>
          ) : (
            <>
              <span
                aria-hidden
                className="mb-5 inline-block h-5 w-5 animate-spin rounded-full border-2 border-ink/20 border-t-ink motion-reduce:animate-none"
              />
              <h1 className="font-serif text-[1.9rem] leading-[1.05] tracking-[-0.025em]">
                Signing you in
              </h1>
              <p className="mt-3 text-[0.94rem] leading-relaxed text-quiet">
                Confirming your Google account. This only takes a moment.
              </p>
            </>
          )}
        </div>

        <HandleSSOCallback
          navigateToApp={({ decorateUrl }) => {
            const destination = decorateUrl("/dashboard");
            if (destination.startsWith("http")) {
              window.location.href = destination;
            } else {
              router.replace(destination);
            }
          }}
          navigateToSignIn={() => setProblem(FOLLOW_UP)}
          navigateToSignUp={() => setProblem(FOLLOW_UP)}
        />
      </div>
    </main>
  );
}