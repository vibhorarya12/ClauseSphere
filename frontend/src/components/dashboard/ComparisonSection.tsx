"use client";

import { useState } from "react";
import { useComparison } from "@/hooks/dashboard/useComparison";
import { EmptyState, ErrorNotice, Icon, Spinner } from "@/components/workspace-ui";
import type { ApiRequest } from "@/services/api/apiClient";
import { COMPARISON_TOPICS } from "@/services/comparisonService";
import type { ComparisonTopic, Document } from "@/services/apiTypes";
import { DocumentPicker } from "./Common";
import { FindingCard } from "./FindingCard";

export function ComparisonSection({
  request,
  orgId,
  documents,
  selectedIds,
  onSelectedChange,
  onUpload,
}: {
  request: ApiRequest;
  orgId: number;
  documents: Document[];
  selectedIds: string[];
  onSelectedChange: (ids: string[]) => void;
  onUpload: () => void;
}) {
  const comparison = useComparison(request, orgId);
  const [topics, setTopics] = useState<ComparisonTopic[]>(["payment_terms", "liability"]);
  const busy = comparison.state.status === "loading";
  const canRun = selectedIds.length >= 2 && topics.length >= 1 && !busy;

  if (documents.length < 2) {
    return (
      <EmptyState
        title="Comparison needs two documents"
        body={
          documents.length === 0
            ? "Upload at least two contracts to compare their clauses."
            : "You have one document. Upload another contract to compare them."
        }
        action={
          <button type="button" onClick={onUpload} className="btn btn-ink">
            Upload Document
          </button>
        }
      />
    );
  }

  const toggleTopic = (topic: ComparisonTopic) =>
    setTopics((prev) => (prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]));

  const run = () => {
    if (canRun) void comparison.run(selectedIds, topics);
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <DocumentPicker
          legend="Documents to compare (choose 2 or more)"
          documents={documents}
          selected={selectedIds}
          onChange={onSelectedChange}
          disabled={busy}
        />
        <fieldset disabled={busy}>
          <legend className="text-[0.82rem] font-semibold">Topics</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {COMPARISON_TOPICS.map((topic) => {
              const on = topics.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleTopic(topic.id)}
                  className={`flex items-center gap-1.5 border px-3 py-2 text-[0.84rem] transition-colors ${
                    on ? "border-ink bg-ink text-ivory" : "border-line bg-paper hover:border-ink"
                  }`}
                >
                  {on && <Icon name="check" className="h-3.5 w-3.5" />}
                  {topic.label}
                </button>
              );
            })}
          </div>
          {topics.length === 0 && (
            <p className="mt-2 text-[0.78rem] text-quiet">Choose at least one topic.</p>
          )}
        </fieldset>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={run}
          disabled={!canRun}
          className="btn btn-ink disabled:pointer-events-none disabled:opacity-45"
        >
          <Icon name="compare" className="h-4 w-4" />
          Compare documents
        </button>
        {selectedIds.length < 2 && (
          <p className="text-[0.82rem] text-quiet">Select at least two documents.</p>
        )}
      </div>

      {comparison.state.status === "loading" && (
        <p role="status" className="flex items-center gap-3 text-[0.92rem] text-quiet">
          <Spinner />
          Comparing selected contracts…
        </p>
      )}
      {comparison.state.status === "error" && (
        <ErrorNotice error={comparison.state.error} onRetry={run} />
      )}
      {comparison.state.status === "success" &&
        (comparison.state.data.findings.length === 0 ? (
          <EmptyState
            title="No findings returned"
            body="The comparison finished without any findings for these documents and topics. Try other topics or documents."
          />
        ) : (
          <div className="space-y-5">
            <h2 className="border-b border-ink pb-3 font-serif text-[1.7rem] leading-none tracking-[-0.02em]">
              Comparison result
            </h2>
            {comparison.state.data.findings.map((finding, i) => (
              <FindingCard key={`${finding.topic}-${i}`} finding={finding} />
            ))}
          </div>
        ))}
    </div>
  );
}
