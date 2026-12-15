import type { ReactNode } from "react";
import { SectionLabel } from "./section-label";

type Level = "noted" | "review";
type Cell = { doc: string; value: string | null; ref?: string };
type Finding = { name: string; level: Level; flag: string; cells: Cell[] };

const DOCS = [
  { name: "Master Services Agreement", meta: "PDF, 38 pages" },
  { name: "Order Form Q4", meta: "DOCX, 2 pages" },
  { name: "SLA Schedule", meta: "PDF, 6 pages" },
] as const;

const FINDINGS: Finding[] = [
  {
    name: "Payment term",
    level: "review",
    flag: "Differs across documents",
    cells: [
      { doc: "MSA", value: "45 days from invoice date", ref: "§ 7.2, page 12" },
      {
        doc: "Order Form",
        value: "30 days from invoice date",
        ref: "§ 2, page 1",
      },
      { doc: "SLA", value: null },
    ],
  },
  {
    name: "Late-payment interest",
    level: "noted",
    flag: "Noted",
    cells: [
      {
        doc: "MSA",
        value: "1.5% per month on overdue amounts",
        ref: "§ 7.3, page 12",
      },
      { doc: "Order Form", value: null },
      { doc: "SLA", value: null },
    ],
  },
  {
    name: "Service credits",
    level: "noted",
    flag: "Noted",
    cells: [
      { doc: "MSA", value: "Defined in Schedule 2", ref: "§ 9.4, page 19" },
      { doc: "Order Form", value: null },
      {
        doc: "SLA",
        value: "5% of monthly fees below 99.5% availability",
        ref: "§ 4.1, page 3",
      },
    ],
  },
  {
    name: "Liability cap",
    level: "review",
    flag: "Remedies split across documents",
    cells: [
      {
        doc: "MSA",
        value: "Fees paid in the prior 12 months",
        ref: "§ 11.1, page 24",
      },
      { doc: "Order Form", value: null },
      {
        doc: "SLA",
        value: "Service credits are the sole remedy for availability failures",
        ref: "§ 4.3, page 4",
      },
    ],
  },
];

function RiskChip({ level, children }: { level: Level; children: ReactNode }) {
  const review = level === "review";
  return (
    <span
      className={`inline-flex items-center gap-2 border px-2 py-1 text-[0.68rem] font-semibold leading-none ${
        review
          ? "border-signal/60 text-signal"
          : "border-line-dark text-quiet-dark"
      }`}
    >
      <span
        aria-hidden
        className={`h-1.5 w-1.5 ${review ? "bg-signal" : "bg-quiet-dark"}`}
      />
      {children}
    </span>
  );
}

export function PlatformShowcase() {
  return (
    <section
      id="platform"
      className="on-dark relative bg-ink text-ivory"
      aria-labelledby="platform-heading"
    >
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-9">
            <SectionLabel tone="dark">The platform</SectionLabel>
            <h2
              id="platform-heading"
              className="mt-7 font-serif text-[clamp(2.5rem,5.2vw,4.6rem)] font-normal leading-[0.96] tracking-[-0.035em]"
            >
              <span className="block text-balance">
                More than document search.
              </span>
              <span className="mt-1 block text-balance italic text-quiet-dark">
                A deeper understanding of agreements.
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-[1rem] leading-relaxed text-quiet-dark lg:col-span-3 lg:pb-3">
            Search shows you where a word appears. ClauseSphere reads across
            agreements and shows you what they say together.
          </p>
        </div>

        <div className="mt-16 grid gap-12 lg:mt-24 lg:grid-cols-12 lg:gap-10">
          {/* Reading versus understanding */}
          <div className="self-start lg:sticky lg:top-28 lg:col-span-4">
            <div className="border-l border-line-dark pl-6">
              <h3 className="font-serif text-2xl leading-tight tracking-[-0.01em] text-quiet-dark">
                Reading documents
              </h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-quiet-dark">
                Keyword search returns passages. You still open each file,
                compare the wording and reconcile the differences yourself.
              </p>
            </div>
            <div className="mt-10 border-l-2 border-lime pl-6">
              <h3 className="font-serif text-2xl leading-tight tracking-[-0.01em]">
                Understanding agreements
              </h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-ivory/85">
                ClauseSphere extracts the clause, structures it, compares it
                with the other agreements and points to the evidence behind
                every finding.
              </p>
            </div>
          </div>

          {/* Simulated analysis interface */}
          <div className="lg:col-span-8">
            <div className="border border-line-dark bg-ink-2">
              <div className="grid border-b border-line-dark sm:grid-cols-3">
                {DOCS.map((doc, index) => (
                  <div
                    key={doc.name}
                    className={`flex items-center justify-between gap-3 px-4 py-3 sm:flex-col sm:items-start sm:justify-start sm:gap-0.5 ${
                      index > 0
                        ? "border-t border-line-dark sm:border-l sm:border-t-0"
                        : ""
                    }`}
                  >
                    <p className="text-[0.84rem] font-medium">{doc.name}</p>
                    <p className="font-mono text-[0.68rem] text-quiet-dark">
                      {doc.meta}
                    </p>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-line-dark">
                {FINDINGS.map((finding) => (
                  <article key={finding.name} className="p-4 sm:p-6">
                    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <h3 className="font-serif text-[1.35rem] leading-none tracking-[-0.01em]">
                        {finding.name}
                      </h3>
                      <RiskChip level={finding.level}>{finding.flag}</RiskChip>
                    </header>
                    <div className="mt-4 grid gap-4 sm:grid-cols-3 sm:gap-5">
                      {finding.cells.map((cell) => (
                        <div key={cell.doc}>
                          <p className="text-[0.68rem] font-semibold text-quiet-dark">
                            {cell.doc}
                          </p>
                          {cell.value ? (
                            <>
                              <p className="mt-1 text-[0.86rem] leading-snug">
                                <span className="mark mark-dark mark-static mark-scroll">
                                  {cell.value}
                                </span>
                              </p>
                              {cell.ref && (
                                <p className="mt-1.5 font-mono text-[0.66rem] text-quiet-dark">
                                  {cell.ref}
                                </p>
                              )}
                            </>
                          ) : (
                            <p className="mt-1 border-t border-dashed border-line-dark pt-1 text-[0.8rem] text-quiet-dark">
                              Not addressed
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>

              {/* Supporting evidence */}
              <div className="border-t border-line-dark bg-ink p-4 sm:p-6">
                <p className="text-[0.72rem] font-semibold text-quiet-dark">
                  Evidence behind “Payment term”
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <blockquote className="border-l-2 border-lime pl-4">
                    <p className="font-serif text-[1.02rem] italic leading-snug">
                      “Customer shall pay each invoice{" "}
                      <span className="mark mark-dark mark-static mark-scroll not-italic">
                        within 45 days
                      </span>{" "}
                      of the invoice date.”
                    </p>
                    <footer className="mt-2 font-mono text-[0.66rem] text-quiet-dark">
                      Master Services Agreement, § 7.2, page 12
                    </footer>
                  </blockquote>
                  <blockquote className="border-l-2 border-lime pl-4">
                    <p className="font-serif text-[1.02rem] italic leading-snug">
                      “Invoices are due{" "}
                      <span className="mark mark-dark mark-static mark-scroll not-italic">
                        30 days
                      </span>{" "}
                      from the invoice date.”
                    </p>
                    <footer className="mt-2 font-mono text-[0.66rem] text-quiet-dark">
                      Order Form Q4, § 2, page 1
                    </footer>
                  </blockquote>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-dark px-4 py-3 text-[0.72rem] text-quiet-dark sm:px-6">
                <span>4 findings extracted, 2 flagged for review</span>
                <span className="font-mono">Sample analysis</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
