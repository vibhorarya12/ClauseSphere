/* Types for the ClauseSphere organization API (Clerk-authenticated). */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type JsonObject = { [key: string]: JsonValue };

/* ---------------------------------------------------------------- Users */

export type OrganizationRole = "admin" | "member";

export interface OrganizationMembership {
  /** Integer organization id. */
  id: number;
  name: string;
  role: OrganizationRole;
}

export interface CurrentUser {
  /** Local integer user id. */
  id: number;
  clerk_user_id: string;
  email: string | null;
  organizations: OrganizationMembership[];
}

/* -------------------------------------------------------- Organizations */

export interface Organization {
  /** Integer organization id. */
  id: number;
  name: string;
  created_at: string;
}

export interface CreateOrganizationRequest {
  name: string;
}

export interface OrganizationMember {
  /** Local integer user id (used in PATCH and DELETE paths). */
  user_id: number;
  clerk_user_id: string;
  /** Null until an invited user has signed in for the first time. */
  email: string | null;
  role: OrganizationRole;
}

export interface AddMemberRequest {
  /** The invitee's email (case-insensitive). Never send clerk_user_id with it: that is a 422. */
  email: string;
  role: OrganizationRole;
}

export interface UpdateMemberRoleRequest {
  role: OrganizationRole;
}

/* ------------------------------------------------------------ Documents */

/**
 * Two different ids exist on purpose:
 * - `id` is the integer database row id.
 * - `document_id` is the Qdrant UUID. Every AI endpoint takes this one.
 */
export interface Document {
  id: number;
  document_id: string;
  filename: string;
  chunk_count: number;
  uploaded_by_user_id: number;
  created_at: string;
}

/* ----------------------------------------------------------------- Chat */

export interface ChatRequest {
  question: string;
  /** Qdrant UUID, not the integer row id. */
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

/* ------------------------------------------------------------- Analysis */

export interface AnalysisRequest {
  user_query: string;
  /** Qdrant UUIDs. */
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

/** Agents only appear when the supervisor routed the query to them. */
export interface AgentResults {
  payment?: JsonObject | null;
  liability?: LiabilityAgentResult | null;
}

export interface AnalysisResponse {
  final_response: string;
  agent_results: AgentResults | null;
}

/* ----------------------------------------------------------- Comparison */

export type ComparisonTopic =
  | "payment_terms"
  | "liability"
  | "termination"
  | "confidentiality"
  | "governing_law";

export interface ComparisonRequest {
  /** Qdrant UUIDs. */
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