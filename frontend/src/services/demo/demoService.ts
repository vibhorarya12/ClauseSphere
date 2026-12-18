import { ApiError, apiRequest, toErrorInfo } from "./demoApi";
import type {
  AnalysisRequest,
  AnalysisResponse,
  ChatRequest,
  ChatResponse,
  ComparisonRequest,
  ComparisonResponse,
  ComparisonTopic,
  DemoDocumentSummary,
  DemoErrorInfo,
  DemoOpContext,
  SessionCreateResponse,
  SessionInfo,
  SessionMeResponse,
  UploadResponse,
  WorkspaceResponse,
} from "./demoTypes";

/* ---------------------------------------------------------------- Constants */

/** Published demo allowances. Remaining counts always come from the backend. */
export const DEMO_LIMITS = {
  tokens: 20_000,
  analyses: 2,
  questions: 5,
  comparisons: 1,
  uploads: 1,
} as const;

/** Fixed token cost the backend charges per successful operation. */
export const TOKEN_COSTS = {
  analysis: 5_000,
  chat: 1_000,
  comparison: 3_000,
} as const;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_UPLOAD_EXTENSIONS = ["pdf", "docx"] as const;
export const CHAT_TOP_K = 5;
export const DEFAULT_ANALYSIS_QUERY =
  "Compare payment and liability terms between the contracts.";

export const COMPARISON_TOPICS: { id: ComparisonTopic; label: string }[] = [
  { id: "payment_terms", label: "Payment Terms" },
  { id: "liability", label: "Liability" },
  { id: "termination", label: "Termination" },
  { id: "confidentiality", label: "Confidentiality" },
  { id: "governing_law", label: "Governing Law" },
];

export const DOCUMENT_UNAVAILABLE =
  "This document is no longer available in your demo workspace.";

/* ------------------------------------------------------------------ Helpers */

export function validateUploadFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(ALLOWED_UPLOAD_EXTENSIONS as readonly string[]).includes(ext)) {
    return `“${file.name}” is not supported. Upload a PDF or DOCX file.`;
  }
  if (file.size === 0) {
    return `“${file.name}” is empty. Choose a file with content.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `“${file.name}” is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The demo accepts files up to 5 MB.`;
  }
  return null;
}

/** Backend timestamps are UTC; add a zone when the string has none. */
export function parseUtc(timestamp: string): number {
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);
  return Date.parse(hasZone ? timestamp : `${timestamp}Z`);
}

/**
 * Turns a failed operation into display text and runs the side effects the
 * status calls for: 401 re-initialises the session once, 403 resyncs quotas,
 * 404 refreshes the document library. 5xx never creates a new session.
 */
export function resolveOperationError(
  error: unknown,
  context: DemoOpContext,
): DemoErrorInfo {
  const info = toErrorInfo(error);
  if (info.status === 401) {
    context.onUnauthorized();
  } else if (info.status === 403) {
    void context.refreshWorkspace();
  } else if (info.status === 404) {
    void context.refreshDocuments();
    return { ...info, message: DOCUMENT_UNAVAILABLE };
  }
  return info;
}

/* ---------------------------------------------------------------- Endpoints */

export async function createSession(): Promise<SessionInfo> {
  const created = await apiRequest<SessionCreateResponse>("/demo/sessions", {
    method: "POST",
    timeoutMs: 10_000,
  });
  return { sessionId: created.session_id, expiresAt: created.expires_at };
}

export function getCurrentSession(): Promise<SessionMeResponse> {
  return apiRequest<SessionMeResponse>("/demo/sessions/me", { timeoutMs: 10_000 });
}

/** Restore the cookie's session if valid, otherwise start a new one. */
export async function restoreOrCreateSession(): Promise<SessionInfo> {
  try {
    const current = await getCurrentSession();
    if (current.status === "active") {
      return { sessionId: current.session_id, expiresAt: current.expires_at };
    }
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }
  return createSession();
}

export function getWorkspace(): Promise<WorkspaceResponse> {
  return apiRequest<WorkspaceResponse>("/demo/workspace", { timeoutMs: 15_000 });
}

export function listDocuments(): Promise<DemoDocumentSummary[]> {
  return apiRequest<DemoDocumentSummary[]>("/demo/documents");
}

export function uploadDocument(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest<UploadResponse>("/demo/documents/upload", {
    method: "POST",
    formData,
    timeoutMs: 180_000,
  });
}

export function runAnalysis(payload: AnalysisRequest): Promise<AnalysisResponse> {
  return apiRequest<AnalysisResponse>("/demo/analysis", {
    method: "POST",
    json: payload,
    timeoutMs: 300_000,
  });
}

export function askQuestion(payload: ChatRequest): Promise<ChatResponse> {
  return apiRequest<ChatResponse>("/demo/chat", {
    method: "POST",
    json: payload,
    timeoutMs: 120_000,
  });
}

export function compareDocuments(
  payload: ComparisonRequest,
): Promise<ComparisonResponse> {
  return apiRequest<ComparisonResponse>("/demo/comparisons", {
    method: "POST",
    json: payload,
    timeoutMs: 300_000,
  });
}