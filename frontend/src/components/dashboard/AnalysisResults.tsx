"use client";

import {
  Chip,
  Disclosure,
  EvidenceItem,
  JsonBlock,
  Markdown,
  Quote,
  ResultSection,
  humanize,
  sourceLabel,
} from "@/components/workspace-ui";
import type { AgentResults, JsonObject, JsonValue, LiabilityClause } from "@/services/apiTypes";

function isObject(value: JsonValue | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasContent(value: JsonObject | null | undefined): value is JsonObject {
  return value !== null && value !== undefined && Object.keys(value).length > 0;
}

function PaymentAgentCard({ data }: { data: JsonObject }) {
  const amount = data.payment_amount;
  const sourceEntries = Object.entries(data).filter(([key]) => key.endsWith("_sources"));
  const verification = data.semantic_verification;
  const rest: JsonObject = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "payment_amount" || key === "semantic_verification" || key.endsWith("_sources")) {
      continue;
    }
    rest[key] = value;
  }
  const showAmount = amount !== undefined && amount !== null && amount !== "";

  return (
    <div className="space-y-6">
      {showAmount && (
        <div>
          <p className="text-[0.76rem] text-quiet">Payment amount</p>
          <div className="mt-1 font-serif text-[1.6rem] leading-tight tracking-[-0.015em]">
            <JsonBlock value={amount} />
          </div>
        </div>
      )}
      {Object.keys(rest).length > 0 && (
        <div>
          <p className="mb-2 text-[0.76rem] font-semibold text-quiet">Payment terms</p>
          <JsonBlock value={rest} />
        </div>
      )}
      {sourceEntries.map(([key, value]) => (
        <div key={key}>
          <p className="mb-2 text-[0.76rem] font-semibold text-quiet">
            {humanize(key.replace(/_sources$/, ""))} sources
          </p>
          {Array.isArray(value) && value.length > 0 ? (
            <ul className="space-y-4">
              {value.map((item, index) => (
                <li key={index}>
                  <EvidenceItem item={item} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.88rem] text-quiet">No supporting sources were returned.</p>
          )}
        </div>
      ))}
      {verification !== undefined && verification !== null && (
        <Disclosure label="Semantic verification">
          <JsonBlock value={verification} />
        </Disclosure>
      )}
    </div>
  );
}

function LiabilityClauseCard({ clause }: { clause: LiabilityClause }) {
  const hasAttributes = hasContent(clause.attributes);
  const hasSource = hasContent(clause.source);
  const verification = clause.semantic_verification;
  const hasVerification =
    verification !== undefined &&
    verification !== null &&
    !(Array.isArray(verification) && verification.length === 0) &&
    !(isObject(verification) && Object.keys(verification).length === 0);

  return (
    <article className="border border-line bg-paper p-4 sm:p-5">
      {clause.filename && (
        <p className="font-mono text-[0.68rem] text-quiet">{clause.filename}</p>
      )}
      {clause.claim && (
        <p className="mt-1.5 font-serif text-[1.2rem] leading-snug tracking-[-0.01em]">
          {clause.claim}
        </p>
      )}
      {clause.clause_text && (
        <div className="mt-4">
          <Quote
            quote={clause.clause_text}
            source={sourceLabel(clause.source, clause.filename ?? "Clause text")}
          />
        </div>
      )}
      {hasAttributes && clause.attributes && (
        <div className="mt-5">
          <p className="mb-2 text-[0.76rem] font-semibold text-quiet">Extracted attributes</p>
          <JsonBlock value={clause.attributes} />
        </div>
      )}
      {(hasSource || hasVerification) && (
        <div className="mt-5 space-y-2">
          {hasSource && clause.source && (
            <Disclosure label="Source information">
              <JsonBlock value={clause.source} />
            </Disclosure>
          )}
          {hasVerification && verification !== undefined && (
            <Disclosure label="Verification">
              <JsonBlock value={verification} />
            </Disclosure>
          )}
        </div>
      )}
    </article>
  );
}

export function AnalysisResults({
  query,
  documentNames,
  finalResponse,
  agents,
}: {
  query: string;
  documentNames: string[];
  finalResponse: string;
  agents: AgentResults | null;
}) {
  const payment = hasContent(agents?.payment) ? agents?.payment ?? null : null;
  const liability = agents?.liability ?? null;
  const clauses = liability?.clauses ?? [];
  const hasLiability = clauses.length > 0 || (liability?.clause_count ?? 0) > 0;

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-3">
        <h3 className="font-serif text-[1.7rem] leading-none tracking-[-0.02em]">
          Analysis result
        </h3>
        <Chip tone="lime">Result</Chip>
      </div>
      <dl className="mt-4 grid gap-3 text-[0.84rem] sm:grid-cols-2">
        <div>
          <dt className="text-quiet">Query</dt>
          <dd className="mt-0.5 font-medium">{query}</dd>
        </div>
        <div>
          <dt className="text-quiet">Documents analyzed</dt>
          <dd className="mt-0.5 font-medium">{documentNames.join(", ") || "Selected documents"}</dd>
        </div>
      </dl>

      <ResultSection title="Final Analysis" chip={<Chip>Summary</Chip>}>
        {finalResponse.trim() ? (
          <Markdown text={finalResponse} />
        ) : (
          <p className="text-[0.92rem] text-quiet">No final response was returned.</p>
        )}
      </ResultSection>

      {payment && (
        <ResultSection title="Payment Agent" chip={<Chip tone="review">Structured findings</Chip>}>
          <PaymentAgentCard data={payment} />
        </ResultSection>
      )}

      {hasLiability && liability && (
        <ResultSection
          title="Liability Agent"
          chip={
            <Chip tone="review">
              {liability.clause_count ?? clauses.length}{" "}
              {(liability.clause_count ?? clauses.length) === 1 ? "clause" : "clauses"}
            </Chip>
          }
        >
          {clauses.length > 0 ? (
            <div className="space-y-4">
              {clauses.map((clause, index) => (
                <LiabilityClauseCard
                  key={`${clause.document_id ?? "doc"}-${index}`}
                  clause={clause}
                />
              ))}
            </div>
          ) : (
            <p className="text-[0.9rem] text-quiet">
              The liability agent counted clauses but returned no clause text.
            </p>
          )}
        </ResultSection>
      )}

      {!payment && !hasLiability && (
        <ResultSection title="Agent findings">
          <p className="border-l-2 border-signal pl-3 text-[0.9rem] leading-relaxed text-quiet">
            No structured agent findings were returned for this query. The supervisor sends
            payment and liability questions to specialist agents. For general contract
            questions, use the AI Assistant.
          </p>
        </ResultSection>
      )}
    </div>
  );
}