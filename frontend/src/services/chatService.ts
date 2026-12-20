import type { ApiRequest } from "./api/apiClient";
import type { ChatResponse } from "./apiTypes";

export const CHAT_TOP_K = 5;

/** Sends one question about one document. `documentId` is the Qdrant UUID. */
export function askQuestion(
  request: ApiRequest,
  orgId: number,
  question: string,
  documentId: string,
): Promise<ChatResponse> {
  return request<ChatResponse>(`/organizations/${orgId}/chat/ask`, {
    method: "POST",
    json: { question, document_id: documentId, top_k: CHAT_TOP_K },
    timeoutMs: 60_000,
  });
}
