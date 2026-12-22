import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand-mark";
import { GoogleSignIn } from "@/components/google-sign-in";
import { SectionLabel } from "@/components/section-label";

export const metadata: Metadata = {
  title: "Sign in – ClauseSphere",
  description: "Sign in to ClauseSphere with your Google account.",
};

const CHECKS = [
  { label: "Clause extracted", detail: "Payment terms, § 7.2" },
  { label: "Evidence retrieved", detail: "Master Services Agreement, page 12" },
  { label: "Verified against source", detail: "Wording matches the passage" },
] as const;

function EvidencePanel() {
  return (
    <aside
      aria-label="Product preview"
      className="on-dark relative hidden overflow-hidden bg-ink text-ivory lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16"
    >
      {/* Faint section-sign watermark, echoing the closing section of the landing page */}
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-10 select-none font-serif text-[30rem] leading-none text-transparent [-webkit-text-stroke:1px_rgb(197_232_108/0.16)]"
      >
        §
      </span>

      <Wordmark tone="dark" href="/" />

      <div className="relative max-w-xl">
        <h2 className="font-serif text-[clamp(2.8rem,4.6vw,4.4rem)] font-normal leading-[0.96] tracking-[-0.035em]">
          <span className="block">Every finding</span>
          <span className="block">shows its source.</span>
        </h2>

        <figure className="mt-12 border border-line-dark bg-ink-2">
          <div className="border-b border-line-dark px-5 py-3 font-mono text-[0.7rem] text-quiet-dark">
            Master Services Agreement.pdf
            <span className="ml-3 text-quiet-dark/70">Sample</span>
          </div>
          <blockquote className="px-5 py-5">
            <p className="font-serif text-[1.15rem] italic leading-snug">
              “Customer shall pay each invoice{" "}
              <span className="mark mark-dark mark-static not-italic">
                within 45 days of the invoice date
              </span>
              .”
            </p>
          </blockquote>
          <ul className="divide-y divide-line-dark border-t border-line-dark">
            {CHECKS.map((check) => (
              <li
                key={check.label}
                className="flex items-center gap-3 px-5 py-3 text-[0.84rem]"
              >
                <span
                  aria-hidden
                  className="grid h-4 w-4 shrink-0 place-items-center bg-lime text-ink"
                >
                  <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                    <path
                      d="M2 6.5L4.8 9L10 3.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                  </svg>
                </span>
                <span className="font-medium">{check.label}</span>
                <span className="ml-auto truncate text-right font-mono text-[0.68rem] text-quiet-dark">
                  {check.detail}
                </span>
              </li>
            ))}
          </ul>
        </figure>
      </div>

      <p className="relative max-w-sm text-[0.85rem] leading-relaxed text-quiet-dark">
        ClauseSphere supports contract review and analysis. It does not provide
        legal advice.
      </p>
    </aside>
  );
}

export default function AuthPage() {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[1.08fr_1fr]">
      <EvidencePanel />

      <main
        id="main"
        className="relative flex flex-col bg-ivory px-5 py-6 sm:px-10 lg:px-16"
      >
        {/* Column guides, same device as the landing hero */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-full max-w-[34rem] -translate-x-1/2 border-x border-line/70 sm:block"
        />

        <div className="relative flex items-center justify-between">
          <span className="lg:invisible">
            <Wordmark href="/" />
          </span>
          <Link
            href="/"
            className="nav-link text-[0.88rem] font-medium text-ink/75 transition-colors hover:text-ink"
          >
            Back to home
          </Link>
        </div>

        <div className="relative mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-16">
          <SectionLabel>Sign in</SectionLabel>

          <h1 className="mt-7 font-serif text-[clamp(2.6rem,6vw,3.6rem)] font-normal leading-[0.98] tracking-[-0.035em]">
            <span className="block overflow-hidden py-[0.04em]">
              <span className="rise block">Welcome back.</span>
            </span>
            <span
              className="settle mt-2 block text-balance italic text-quiet [animation-delay:240ms]"
            >
              Pick up where you left off.
            </span>
          </h1>

          <div className="settle mt-10 [animation-delay:380ms]">
            <GoogleSignIn />

            <div className="my-6 flex items-center gap-4" aria-hidden>
              <span className="h-px flex-1 bg-line" />
              <span className="text-[0.74rem] font-semibold uppercase tracking-[0.14em] text-quiet">
                or
              </span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <Link
              href="/demo"
              className="group flex items-center justify-between gap-4 border border-ink/80 bg-lime/45 px-5 py-4 transition-[transform,box-shadow,background-color] duration-300 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-lime hover:shadow-[4px_4px_0_0_#151715] motion-reduce:transition-none motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0"
            >
              <span>
                <span className="block text-[0.98rem] font-semibold">
                  Try the demo
                </span>
                <span className="mt-0.5 block text-[0.82rem] text-ink/70">
                  No account needed. Explore with sample agreements.
                </span>
              </span>
              <span
                aria-hidden
                className="text-[1.3rem] transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
              >
                →
              </span>
            </Link>
          </div>

          {/* <p className="settle mt-8 border-t border-line pt-5 text-[0.84rem] leading-relaxed text-quiet [animation-delay:480ms]">
            Google is the only way to sign in. There is no separate password to
            create or remember.
          </p> */}
        </div>

        <p className="relative text-[0.78rem] text-quiet lg:hidden">
          ClauseSphere supports contract review and analysis. It does not
          provide legal advice.
        </p>
      </main>
    </div>
  );
}