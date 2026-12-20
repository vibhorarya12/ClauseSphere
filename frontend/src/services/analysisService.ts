import { LONG_TIMEOUT_MS, type ApiRequest } from "./api/apiClient";
import type { AnalysisResponse } from "./apiTypes";

export const ANALYSIS_EMPTY_MESSAGE = "No analysis results were produced for this query.";

export const SUGGESTED_ANALYSIS_QUERIES = [
  "Analyze the payment terms and payment deadlines.",
  "Identify the liability caps and indemnification obligations.",
  "Analyze payment and liability terms across these contracts.",
];

/** `documentIds` are Qdrant UUIDs. */
export function runAnalysis(
  request: ApiRequest,
  orgId: number,
  userQuery: string,
  documentIds: string[],
): Promise<AnalysisResponse> {
  return request<AnalysisResponse>(`/organizations/${orgId}/analysis/run`, {
    method: "POST",
    json: { user_query: userQuery, document_ids: documentIds },
    timeoutMs: LONG_TIMEOUT_MS,
  });
}
