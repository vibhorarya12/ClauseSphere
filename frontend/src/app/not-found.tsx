import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export const metadata: Metadata = {
  title: "Page not found | ClauseSphere",
  robots: { index: false },
};

/** A contract page with one line redacted: the clause that isn't here. */
function MissingClause() {
  return (
    <div
      aria-hidden="true"
      className="settle w-full max-w-[22rem] border border-ink bg-paper p-6 shadow-[10px_10px_0_0_#c5e86c] [animation-delay:420ms] sm:p-7"
    >
      <p className="font-mono text-[0.66rem] uppercase tracking-[0.14em] text-quiet">
        Agreement · Section 404
      </p>
      <div className="mt-5 space-y-2.5">
        <div className="h-2 w-full bg-ink/15" />
        <div className="h-2 w-[88%] bg-ink/15" />
        <div className="h-2 w-[94%] bg-ink/15" />
      </div>
      <div className="mt-5 border-l-2 border-lime bg-lime/40 px-3 py-3">
        <div className="h-2 w-[70%] bg-ink" />
        <div className="mt-2.5 h-2 w-[45%] bg-ink" />
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="h-2 w-[92%] bg-ink/15" />
        <div className="h-2 w-[60%] bg-ink/15" />
      </div>
      <p className="mt-6 border-t border-line pt-3 font-mono text-[0.68rem] text-quiet">
        Source: not found
      </p>
    </div>
  );
}

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-1 flex-col overflow-x-clip bg-ivory">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center px-5 sm:px-8">
        <Link href="/" aria-label="ClauseSphere home" className="inline-flex items-center gap-2.5 text-ink">
          <BrandMark />
          <span className="font-serif text-[1.4rem] font-medium leading-none tracking-[-0.02em]">
            ClauseSphere
          </span>
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10">
        <div>
          
          <h1 className="settle mt-5 font-serif text-[clamp(2.8rem,6vw,4.7rem)] font-normal leading-[0.95] tracking-[-0.04em] [animation-delay:220ms]">
            error 404⚠️
           
          </h1>
          <p className="settle mt-8 max-w-[30rem] text-[1.05rem] leading-relaxed text-quiet [animation-delay:340ms]">
            The page you were looking for doesn&apos;t exist or has moved. Check the address, or head
            back to somewhere we can vouch for.
          </p>

          <div className="settle mt-9 flex flex-col gap-3 sm:flex-row [animation-delay:460ms]">
            <Link href="/" className="btn btn-ink group gap-2.5">
              Back to home
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </Link>
            {/* <Link href="/dashboard" className="btn btn-ghost">
              Open dashboard
            </Link>
            <Link href="/demo" className="btn btn-ghost">
              Try the demo
            </Link> */}
          </div>
        </div>

        <div className="flex lg:justify-center">
          <MissingClause />
        </div>
      </div>
    </main>
  );
}