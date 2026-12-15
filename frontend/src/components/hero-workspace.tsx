"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Segment = { text: string; mark?: boolean };
type Finding = { label: string; value: string };
type Clause = {
  id: string;
  ref: string;
  topic: string;
  segments: Segment[];
  review: boolean;
  flag: string;
  findings: Finding[];
  evidence: string;
  status: string;
};

const CLAUSES: Clause[] = [
  {
    id: "payment",
    ref: "§ 7.2",
    topic: "Payment terms",
    segments: [
      { text: "Customer shall pay each invoice " },
      { text: "within 45 days of the invoice date", mark: true },
      { text: ". Overdue amounts accrue interest at " },
      { text: "1.5% per month", mark: true },
      { text: "." },
    ],
    review: false,
    flag: "Noted",
    findings: [
      { label: "Payment term", value: "45 days from invoice date" },
      { label: "Late-payment interest", value: "1.5% per month" },
    ],
    evidence: "MSA, page 12",
    status: "Retrieving payment passages",
  },
  {
    id: "credits",
    ref: "§ 9.4",
    topic: "Service credits",
    segments: [
      { text: "If monthly availability falls below " },
      { text: "99.5%", mark: true },
      { text: ", Customer receives a service credit of " },
      { text: "5% of that month’s fees", mark: true },
      { text: "." },
    ],
    review: false,
    flag: "Noted",
    findings: [
      { label: "Trigger", value: "Availability below 99.5%" },
      { label: "Service credit", value: "5% of monthly fees" },
    ],
    evidence: "MSA, page 19",
    status: "Reading service-credit terms",
  },
  {
    id: "liability",
    ref: "§ 11.1",
    topic: "Limitation of liability",
    segments: [
      { text: "Each party’s total liability under this Agreement " },
      { text: "shall not exceed the fees paid in the 12 months", mark: true },
      { text: " before the claim arose." },
    ],
    review: true,
    flag: "Review",
    findings: [
      { label: "Liability cap", value: "Fees paid in prior 12 months" },
      { label: "Applies to", value: "Both parties" },
    ],
    evidence: "MSA, page 24",
    status: "Verifying liability evidence",
  },
];

const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";

function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function RiskMarker({ review }: { review: boolean }) {
  const level = review ? 3 : 1;
  const heights = ["h-1.5", "h-2.5", "h-3.5"];
  return (
    <span aria-hidden className="flex items-end gap-0.5">
      {heights.map((height, index) => (
        <span
          key={height}
          className={`w-1 ${height} ${
            index < level ? (review ? "bg-signal" : "bg-ink/70") : "bg-line"
          }`}
        />
      ))}
    </span>
  );
}

export function HeroWorkspace() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const canAnimate = useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false,
  );

  useEffect(() => {
    if (!canAnimate || paused) return;
    const id = window.setInterval(() => {
      setActive((index) => (index + 1) % CLAUSES.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [canAnimate, paused]);

  const current = CLAUSES[active];

  return (
    <figure className="group relative mt-10 settle [animation-delay:450ms] lg:mt-14">
      <figcaption className="sr-only">
        Sample contract analysis workspace. Payment terms, service credits and a
        liability cap are extracted from a master services agreement and linked
        to the page that supports each finding.
      </figcaption>

      {/* Overlapping document layers behind the workspace */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 -translate-y-9 translate-x-2 border border-line bg-ivory-deep transition-transform duration-500 ease-out group-hover:-translate-y-11 group-hover:translate-x-4 sm:translate-x-5 sm:group-hover:translate-x-8">
          <span className="block px-3 pt-[3px] font-mono text-[0.66rem] leading-none text-quiet">
            SLA Schedule.pdf
          </span>
        </div>
        <div className="absolute inset-0 -translate-y-[18px] translate-x-1 border border-line bg-paper transition-transform duration-500 ease-out group-hover:-translate-y-6 group-hover:translate-x-2 sm:translate-x-2.5 sm:group-hover:translate-x-4">
          <span className="block px-3 pt-[3px] font-mono text-[0.66rem] leading-none text-quiet">
            Order Form Q4.docx
          </span>
        </div>
      </div>

      <div className="@container relative z-10 border border-ink/15 bg-paper shadow-[0_40px_80px_-40px_rgba(21,23,21,0.45)]">
        {/* Document tabs */}
        <div className="flex items-stretch border-b border-line text-[0.72rem]">
          <div className="flex min-w-0 items-center gap-2 border-r border-line bg-paper px-3.5 py-2.5 font-medium">
            <span className="h-1.5 w-1.5 shrink-0 bg-lime ring-1 ring-ink/40" />
            <span className="truncate">Master Services Agreement.pdf</span>
          </div>
          <div className="hidden min-w-0 items-center border-r border-line px-3.5 text-quiet @md:flex">
            <span className="truncate">Order Form Q4.docx</span>
          </div>
          <div className="hidden min-w-0 items-center px-3.5 text-quiet @md:flex">
            <span className="truncate">SLA Schedule.pdf</span>
          </div>
          <span className="ml-auto flex shrink-0 items-center px-3.5 font-mono text-[0.66rem] text-quiet">
            Sample
          </span>
        </div>

        {/* Document title */}
        <div className="px-4 pb-1 pt-5 @lg:px-5">
          <p className="font-serif text-[1.05rem] font-semibold leading-tight tracking-[-0.01em]">
            Master Services Agreement
          </p>
          <p className="mt-0.5 text-[0.72rem] text-quiet">
            Halden Freight and Orrin Cloud, sample document
          </p>
        </div>

        {/* Clauses with their extracted findings */}
        <ol
          className="pb-1"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {CLAUSES.map((clause, index) => {
            const isActive = index === active;
            return (
              <li key={clause.id}>
                <div
                  aria-hidden
                  className="space-y-1.5 px-4 py-3 @lg:px-5"
                >
                  <span className="block h-1.5 w-full bg-fog/20" />
                  <span className="block h-1.5 w-10/12 bg-fog/20" />
                </div>
                <button
                  type="button"
                  data-active={isActive}
                  aria-pressed={isActive}
                  onClick={() => setActive(index)}
                  onMouseEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  className="group/row grid w-full gap-3 px-4 py-4 text-left transition-colors data-[active=true]:bg-ivory @lg:grid-cols-[minmax(0,1.2fr)_1.5rem_minmax(0,1fr)] @lg:gap-x-3 @lg:px-5"
                >
                  <span className="block">
                    <span className="mb-1.5 flex items-center gap-2 font-mono text-[0.68rem] text-quiet">
                      <span className="text-ink">{clause.ref}</span>
                      <span>{clause.topic}</span>
                    </span>
                    <span className="block font-serif text-[0.98rem] leading-[1.45] text-ink/90">
                      {clause.segments.map((segment, k) =>
                        segment.mark ? (
                          <span key={k} className="mark">
                            {segment.text}
                          </span>
                        ) : (
                          <span key={k}>{segment.text}</span>
                        ),
                      )}
                    </span>
                  </span>

                  <span
                    aria-hidden
                    className="hidden items-start pt-[1.15rem] @lg:flex"
                  >
                    <span className="relative block h-px w-full bg-ink/25 transition-colors group-data-[active=true]/row:bg-ink">
                      <span className="absolute -right-px -top-[2px] block h-[5px] w-[5px] bg-ink" />
                    </span>
                  </span>

                  <span className="block border-l-2 border-line pl-3 transition-colors group-data-[active=true]/row:border-ink @lg:pl-3.5">
                    <span className="mb-2 flex items-center gap-2">
                      <RiskMarker review={clause.review} />
                      <span
                        className={`text-[0.68rem] font-semibold ${
                          clause.review ? "text-signal" : "text-ink"
                        }`}
                      >
                        {clause.flag}
                      </span>
                    </span>
                    <span className="block space-y-1.5">
                      {clause.findings.map((finding) => (
                        <span key={finding.label} className="block">
                          <span className="block text-[0.66rem] leading-tight text-quiet">
                            {finding.label}
                          </span>
                          <span className="block text-[0.8rem] font-medium leading-snug">
                            {finding.value}
                          </span>
                        </span>
                      ))}
                    </span>
                    <span className="mt-2 block font-mono text-[0.66rem] text-quiet">
                      Evidence: {clause.evidence}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Analysis status */}
        <div className="relative flex items-center justify-between gap-3 border-t border-line bg-ivory px-4 py-2.5 text-[0.7rem] @lg:px-5">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-px origin-left bg-ink transition-transform duration-700 ease-out"
            style={{ transform: `scaleX(${(active + 1) / CLAUSES.length})` }}
          />
          <span className="flex min-w-0 items-center gap-2">
            <span aria-hidden className="relative flex h-2 w-2 shrink-0">
              <span className="ring absolute inset-0 rounded-full bg-lime" />
              <span className="relative h-2 w-2 rounded-full bg-lime ring-1 ring-ink/40" />
            </span>
            <span className="truncate font-medium">{current.status}</span>
          </span>
          <span className="shrink-0 font-mono text-quiet">
            {active + 1} of {CLAUSES.length} clauses
          </span>
        </div>
      </div>
    </figure>
  );
}
