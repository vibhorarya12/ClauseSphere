/* Shared TypeScript contracts for the ClauseSphere guest demo API. */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type JsonObject = { [key: string]: JsonValue };

/* ---------------------------------------------------------------- Session */

export interface SessionCreateResponse {
  session_id: number;
  expires_at: string;
  tokens_budget: number;
  analyses_remaining: number;
  questions_remaining: number;
  comparisons_remaining: number;
  uploads_remaining: number;
}

export interface SessionMeResponse {
  session_id: number;
  status: string;
  expires_at: string;
  last_activity_at: string;
}

/** Non-secret session facts kept in the UI. The cookie itself never reaches JS. */
export interface SessionInfo {
  sessionId: number;
  expiresAt: string;
}

/* -------------------------------------------------------------- Workspace */

export interface DemoDocumentSummary {
  document_id: string;
  filename: string;
  display_name: string;
  chunk_count: number;
  is_upload: boolean;
}

export interface WorkspaceResponse {
  documents: DemoDocumentSummary[];
  capabilities: string[];
  analyses_remaining: number;
  questions_remaining: number;
  comparisons_remaining: number;
  uploads_remaining: number;
  tokens_remaining: number;
  expires_at: string;
}

export type UploadResponse = DemoDocumentSummary;

/* --------------------------------------------------------------- Analysis */

export interface AnalysisRequest {
  user_query: string;
  document_ids: string[];
}

export interface LiabilityClause {
  document_id?: string;
  filename?: string;
  clause_text?: string;
  attributes?: JsonObject;
  source?: JsonObject;
  claim?: string;
  semantic_verification?: JsonValue;
}

export interface LiabilityAgentResult {
  clause_count?: number;
  clauses?: LiabilityClause[];
}

export interface AgentResults {
  payment?: JsonObject | null;
  liability?: LiabilityAgentResult | null;
}

export interface AnalysisResponse {
  final_response: string;
  agent_results: AgentResults | null;
}

/* ------------------------------------------------------------------- Chat */

export interface ChatRequest {
  question: string;
  document_id: string;
  top_k: number;
}

export interface ChatSource {
  source_id: number;
  filename: string;
  section: string | null;
  page_number: number | null;
  chunk_index: number;
  content: string;
  relevance_score: number;
}

export interface ChatResponse {
  question: string;
  answer: string;
  sources: ChatSource[];
  retrieval_count: number;
}

/* ------------------------------------------------------------- Comparison */

export type ComparisonTopic =
  | "payment_terms"
  | "liability"
  | "termination"
  | "confidentiality"
  | "governing_law";

export interface ComparisonRequest {
  document_ids: string[];
  comparison_topics: ComparisonTopic[];
}

export interface ComparisonFinding {
  topic: string;
  status: string;
  summary: string;
  evidence: JsonValue[];
  attribute_comparisons: JsonValue[];
}

export interface ComparisonResponse {
  findings: ComparisonFinding[];
}

/* ------------------------------------------------------------ Usage/errors */

export interface DemoUsage {
  tokensTotal: number;
  tokensRemaining: number;
  tokensUsed: number;
  analysesRemaining: number;
  questionsRemaining: number;
  comparisonsRemaining: number;
  uploadsRemaining: number;
  canAnalyze: boolean;
  canAsk: boolean;
  canCompare: boolean;
  canUpload: boolean;
  analyzeBlock: string | null;
  askBlock: string | null;
  compareBlock: string | null;
  uploadBlock: string | null;
}

export interface DemoErrorInfo {
  message: string;
  status: number | null;
  retryable: boolean;
}

/** Shared plumbing handed to every operation hook. */
export interface DemoOpContext {
  usage: DemoUsage;
  refreshWorkspace: () => Promise<boolean>;
  refreshDocuments: () => Promise<boolean>;
  onUnauthorized: () => void;
}
