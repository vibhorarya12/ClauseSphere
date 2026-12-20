import type { ApiRequest } from "./api/apiClient";
import type { Document } from "./apiTypes";

export const ALLOWED_DOCUMENT_EXTENSIONS = ["pdf", "docx"] as const;
/** Document processing (extract, chunk, embed) can be slow. */
const UPLOAD_TIMEOUT_MS = 180_000;

export function validateDocumentFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(ALLOWED_DOCUMENT_EXTENSIONS as readonly string[]).includes(ext)) {
    return `“${file.name}” is not supported. Upload a PDF or DOCX file.`;
  }
  if (file.size === 0) return `“${file.name}” is empty. Choose a file with content.`;
  return null;
}

export function listDocuments(request: ApiRequest, orgId: number): Promise<Document[]> {
  return request<Document[]>(`/organizations/${orgId}/documents`);
}

/** `documentId` is the Qdrant UUID, not the integer row id. */
export function getDocument(
  request: ApiRequest,
  orgId: number,
  documentId: string,
): Promise<Document> {
  return request<Document>(`/organizations/${orgId}/documents/${documentId}`);
}

export function uploadDocument(
  request: ApiRequest,
  orgId: number,
  file: File,
): Promise<Document> {
  const formData = new FormData();
  formData.append("file", file);
  return request<Document>(`/organizations/${orgId}/documents/upload`, {
    method: "POST",
    formData,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}
