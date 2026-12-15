/**
 * Small interface illustrations for the capabilities section.
 * Each one has its own surface and structure on purpose.
 */

/* 01 – Document Understanding: a structure map of a contract */
export function ArtStructure() {
  const rows = [
    { n: "1", title: "Parties and recitals", indent: false },
    { n: "2", title: "Definitions", indent: false },
    { n: "2.1", title: "Confidential Information", indent: true },
    { n: "3", title: "Services", indent: false },
    { n: "4", title: "Fees and payment", indent: false, tag: "payment" },
    { n: "11", title: "Limitation of liability", indent: false, tag: "liability" },
  ];
  return (
    <div className="border border-line bg-paper p-4 sm:p-5">
      <ul className="text-[0.82rem]">
        {rows.map((row) => (
          <li
            key={row.n}
            className={`flex items-center gap-3 border-b border-line/70 py-2 last:border-b-0 ${
              row.indent ? "pl-6" : ""
            }`}
          >
            <span className="w-7 shrink-0 font-mono text-[0.68rem] text-quiet">
              {row.n}
            </span>
            <span className="min-w-0 flex-1 truncate">{row.title}</span>
            {row.tag && (
              <span className="shrink-0 border border-ink/30 bg-lime/70 px-1.5 py-0.5 text-[0.65rem] font-semibold leading-none">
                {row.tag}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* 02 – Evidence-Backed Retrieval: a question and ranked passages */
export function ArtRetrieve() {
  const passages = [
    { ref: "MSA, § 7.3", note: "Interest on overdue amounts", width: 92 },
    { ref: "Order Form, § 2", note: "Invoice due date", width: 71 },
    { ref: "SLA Schedule, § 4.2", note: "Service credit invoicing", width: 38 },
  ];
  return (
    <div className="border border-line-dark bg-ink p-4 text-ivory sm:p-5">
      <p className="font-serif text-[1.02rem] italic leading-snug">
        “What happens if an invoice is paid late?”
      </p>
      <p className="mt-4 text-[0.68rem] font-semibold text-quiet-dark">
        Retrieved passages, ranked by relevance
      </p>
      <ul className="mt-3 space-y-3">
        {passages.map((passage) => (
          <li key={passage.ref}>
            <div className="flex items-baseline justify-between gap-3 text-[0.75rem]">
              <span className="font-mono text-quiet-dark">{passage.ref}</span>
              <span className="truncate text-right">{passage.note}</span>
            </div>
            <div className="mt-1.5 h-1 bg-line-dark">
              <div
                className="h-full bg-lime"
                style={{ width: `${passage.width}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* 03 – Multi-Document Intelligence: three sources merge into one finding */
export function ArtMulti() {
  const docs = [
    { name: "MSA", value: "45 days" },
    { name: "Order Form", value: "30 days" },
    { name: "SLA Schedule", value: "none" },
  ];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_2.5rem_minmax(0,0.9fr)] items-stretch border border-line bg-ivory-deep p-4 sm:p-5">
      <ul className="space-y-2">
        {docs.map((doc) => (
          <li
            key={doc.name}
            className="flex items-center justify-between gap-2 border border-ink/20 bg-paper px-2.5 py-2 text-[0.75rem]"
          >
            <span className="truncate">{doc.name}</span>
            <span className="shrink-0 font-mono text-[0.68rem] text-quiet">
              {doc.value}
            </span>
          </li>
        ))}
      </ul>
      <svg
        aria-hidden
        viewBox="0 0 40 100"
        preserveAspectRatio="none"
        className="h-full w-full text-ink"
        fill="none"
      >
        <path
          d="M0 17 C20 17 20 50 40 50"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 50 L40 50"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 83 C20 83 20 50 40 50"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="flex items-center">
        <div className="w-full border border-ink bg-lime px-2.5 py-2.5">
          <p className="text-[0.66rem] text-ink/70">Payment term</p>
          <p className="text-[0.8rem] font-semibold leading-tight">
            Differs across documents
          </p>
        </div>
      </div>
    </div>
  );
}

/* 04 – Contractual Risk Analysis: a clause with a severity scale */
export function ArtRisk() {
  return (
    <div className="border border-line bg-paper p-4 sm:p-5">
      <p className="font-serif text-[1rem] leading-snug">
        Each party’s total liability{" "}
        <span className="border-b-2 border-signal">
          shall not exceed the fees paid in the 12 months
        </span>{" "}
        before the claim arose.
      </p>
      <div className="mt-5">
        <div className="mb-2 flex justify-between text-[0.68rem] text-quiet">
          <span>Noted</span>
          <span>Review</span>
          <span>Escalate</span>
        </div>
        <div className="grid grid-cols-5 gap-1" aria-hidden>
          <span className="h-2 bg-ink/70" />
          <span className="h-2 bg-ink/70" />
          <span className="h-2 bg-signal" />
          <span className="h-2 bg-line" />
          <span className="h-2 bg-line" />
        </div>
        <p className="mt-3 flex items-center gap-2 text-[0.75rem]">
          <span className="h-1.5 w-1.5 bg-signal" aria-hidden />
          <span className="font-semibold text-signal">Review</span>
          <span className="font-mono text-[0.68rem] text-quiet">
            Evidence: MSA § 11.1, page 24
          </span>
        </p>
      </div>
    </div>
  );
}

/* 05 – Structured Clause Extraction: sentence in, record out */
export function ArtExtract() {
  const record = [
    { key: "clause_type", value: "payment_terms" },
    { key: "term_days", value: "45" },
    { key: "starts_from", value: "invoice_date" },
    { key: "late_interest", value: "1.5% / month" },
    { key: "source", value: "MSA § 7.2" },
  ];
  return (
    <div className="grid border border-line bg-ivory-deep sm:grid-cols-2">
      <div className="p-4 sm:p-5">
        <p className="mb-2 text-[0.68rem] font-semibold text-quiet">
          Source text
        </p>
        <p className="font-serif text-[0.98rem] italic leading-snug">
          “Customer shall pay each invoice within 45 days of the invoice date,
          with interest at 1.5% per month on overdue amounts.”
        </p>
      </div>
      <dl className="space-y-1.5 bg-ink p-4 font-mono text-[0.72rem] leading-relaxed text-ivory sm:p-5">
        {record.map((item) => (
          <div key={item.key} className="flex justify-between gap-3">
            <dt className="text-quiet-dark">{item.key}</dt>
            <dd className="text-right text-lime">{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* 06 – Specialized AI Agents: one supervisor, four specialists */
export function ArtAgents() {
  const agents = ["Document", "Payment", "Liability", "Evidence"];
  return (
    <div className="border border-line-dark bg-ink p-4 text-ivory sm:p-5">
      <div className="mx-auto w-fit bg-lime px-3 py-1.5 text-[0.72rem] font-semibold text-ink">
        Supervisor
      </div>
      <div aria-hidden className="mx-auto h-4 w-px bg-line-dark" />
      <div className="relative">
        <div
          aria-hidden
          className="absolute inset-x-[12.5%] top-0 h-px bg-line-dark"
        />
        <ul className="grid grid-cols-4 gap-2">
          {agents.map((agent) => (
            <li key={agent} className="relative pt-4 text-center">
              <span
                aria-hidden
                className="absolute left-1/2 top-0 h-4 w-px bg-line-dark"
              />
              <span className="block border border-line-dark px-1 py-1.5 text-[0.62rem] leading-tight sm:text-[0.68rem]">
                {agent}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
