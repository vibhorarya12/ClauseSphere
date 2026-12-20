import { LONG_TIMEOUT_MS, type ApiRequest } from "./api/apiClient";
import type { ComparisonResponse, ComparisonTopic } from "./apiTypes";

export const COMPARISON_TOPICS: { id: ComparisonTopic; label: string }[] = [
  { id: "payment_terms", label: "Payment Terms" },
  { id: "liability", label: "Liability" },
  { id: "termination", label: "Termination" },
  { id: "confidentiality", label: "Confidentiality" },
  { id: "governing_law", label: "Governing Law" },
];

/** `documentIds` are Qdrant UUIDs. */
export function compareDocuments(
  request: ApiRequest,
  orgId: number,
  documentIds: string[],
  topics: ComparisonTopic[],
): Promise<ComparisonResponse> {
  return request<ComparisonResponse>(`/organizations/${orgId}/comparison/compare`, {
    method: "POST",
    json: { document_ids: documentIds, comparison_topics: topics },
    timeoutMs: LONG_TIMEOUT_MS,
  });
}
