"use client";

import { useId, useState } from "react";
import { useAnalysis } from "@/hooks/dashboard/useAnalysis";
import {
  EmptyState,
  ErrorNotice,
  Icon,
  Spinner,
} from "@/components/workspace-ui";
import type { ApiRequest } from "@/services/api/apiClient";
import { ANALYSIS_EMPTY_MESSAGE, SUGGESTED_ANALYSIS_QUERIES } from "@/services/analysisService";
import type { AnalysisResponse, Document } from "@/services/apiTypes";
import { AnalysisResults } from "./AnalysisResults";
import { DocumentPicker, FIELD } from "./Common";

function isEmptyAnalysis(result: AnalysisResponse): boolean {
  const agents = result.agent_results;
  const noAgents = !agents || Object.keys(agents).length === 0;
  return noAgents && result.final_response.trim() === ANALYSIS_EMPTY_MESSAGE;
}

export function AnalysisSection({
  request,
  orgId,
  documents,
  selectedIds,
  onSelectedChange,
  onOpenAssistant,
  onUpload,
}: {
  request: ApiRequest;
  orgId: number;
  documents: Document[];
  selectedIds: string[];
  onSelectedChange: (ids: string[]) => void;
  onOpenAssistant: () => void;
  onUpload: () => void;
}) {
  const analysis = useAnalysis(request, orgId);
  const [query, setQuery] = useState("");
  // What was actually submitted, so the result header can't drift from the form.
  const [submitted, setSubmitted] = useState<{ query: string; names: string[] } | null>(null);
  const queryId = useId();
  const busy = analysis.state.status === "loading";
  const canRun = query.trim().length > 0 && selectedIds.length >= 1 && !busy;

  if (documents.length === 0) {
    return (
      <EmptyState
        title="Nothing to analyze yet"
        body="Upload at least one contract, then ask the payment and liability agents about it."
        action={
          <button type="button" onClick={onUpload} className="btn btn-ink">
            Upload Document
          </button>
        }
      />
    );
  }

  const run = () => {
    if (!canRun) return;
    const names = documents.filter((d) => selectedIds.includes(d.document_id)).map((d) => d.filename);
    setSubmitted({ query: query.trim(), names });
    void analysis.run(query.trim(), selectedIds);
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor={queryId} className="text-[0.82rem] font-semibold">
            What should the agents look for?
          </label>
          <textarea
            id={queryId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rows={5}
            disabled={busy}
            placeholder="Describe the analysis you need…"
            className={`${FIELD} mt-1.5`}
          />
          <p className="mb-2 mt-4 text-[0.76rem] font-semibold text-quiet">Suggested</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_ANALYSIS_QUERIES.map((q) => (
              <button
                key={q}
                type="button"
                disabled={busy}
                onClick={() => setQuery(q)}
                className="border border-line bg-ivory px-3 py-2 text-left text-[0.82rem] transition-colors hover:border-ink disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
        <DocumentPicker
          legend="Documents to analyze"
          documents={documents}
          selected={selectedIds}
          onChange={onSelectedChange}
          disabled={busy}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={run}
          disabled={!canRun}
          className="btn btn-ink disabled:pointer-events-none disabled:opacity-45"
        >
          <Icon name="analysis" className="h-4 w-4" />
          Run analysis
        </button>
        {selectedIds.length === 0 && (
          <p className="text-[0.82rem] text-quiet">Select at least one document.</p>
        )}
      </div>

      {analysis.state.status === "loading" && (
        <p role="status" className="flex items-center gap-3 text-[0.92rem] text-quiet">
          <Spinner />
          Analyzing selected contracts…
        </p>
      )}
      {analysis.state.status === "error" && (
        <ErrorNotice error={analysis.state.error} onRetry={run} />
      )}
      {analysis.state.status === "success" &&
        (isEmptyAnalysis(analysis.state.data) ? (
          <EmptyState
            title="No structured findings for this query"
            body="The analysis agents cover payment and liability terms, and none of them matched this question. For other contract questions, ask the AI Assistant about a single document."
            action={
              <button type="button" onClick={onOpenAssistant} className="btn btn-ink">
                Open AI Assistant
              </button>
            }
          />
        ) : (
          <AnalysisResults
            query={submitted?.query ?? query}
            documentNames={submitted?.names ?? []}
            finalResponse={analysis.state.data.final_response}
            agents={analysis.state.data.agent_results}
          />
        ))}
    </div>
  );
}
