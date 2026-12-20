"use client";

import { useId, useState } from "react";
import { useDocumentDetails } from "@/hooks/dashboard/useDocuments";
import {
  EmptyState,
  ErrorNotice,
  Icon,
  Modal,
  Skeleton,
  formatDate,
  BTN_ROW,
} from "@/components/workspace-ui";
import type { ApiRequest, ErrorInfo } from "@/services/api/apiClient";
import type { Document } from "@/services/apiTypes";
import { FIELD, SectionSkeleton } from "./Common";
import { DocumentCard } from "./DocumentCard";

export function DocumentDetailsDialog({
  request,
  orgId,
  document,
  onClose,
  onAsk,
  onAnalyze,
}: {
  request: ApiRequest;
  orgId: number;
  document: Document;
  onClose: () => void;
  onAsk: () => void;
  onAnalyze: () => void;
}) {
  const titleId = useId();
  const details = useDocumentDetails(request, orgId, document.document_id);
  // Show the list data immediately; the detail endpoint replaces it when it answers.
  const doc = details.data ?? document;

  const rows: [string, string][] = [
    ["Filename", doc.filename],
    ["Chunks", String(doc.chunk_count)],
    ["Uploaded", formatDate(doc.created_at)],
    ["Uploaded by (user id)", String(doc.uploaded_by_user_id)],
    ["Document ID", doc.document_id],
    ["Record ID", String(doc.id)],
  ];

  return (
    <Modal labelledBy={titleId} onClose={onClose} wide>
      <h2 id={titleId} className="break-words font-serif text-[1.6rem] leading-tight tracking-[-0.02em]">
        {doc.filename}
      </h2>
      {details.error && (
        <div className="mt-4">
          <ErrorNotice error={details.error} onRetry={details.reload} />
        </div>
      )}
      <dl className="mt-5 divide-y divide-line border border-line bg-paper">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-[0.78rem] text-quiet">{label}</dt>
            <dd className="min-w-0 break-words text-[0.9rem]">
              {details.loading && !details.data ? <Skeleton className="h-4 w-40" /> : value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} className={`btn btn-ghost ${BTN_ROW}`}>
          Close
        </button>
        <button type="button" onClick={onAnalyze} className={`btn btn-ghost ${BTN_ROW}`}>
          Analyze
        </button>
        <button type="button" onClick={onAsk} className={`btn btn-ink ${BTN_ROW}`}>
          Ask AI
        </button>
      </div>
    </Modal>
  );
}

export function DocumentsSection({
  documents,
  loaded,
  loading,
  error,
  onRetry,
  onUpload,
  onAsk,
  onAnalyze,
  onDetails,
}: {
  documents: Document[];
  loaded: boolean;
  loading: boolean;
  error: ErrorInfo | null;
  onRetry: () => void;
  onUpload: () => void;
  onAsk: (document: Document) => void;
  onAnalyze: (document: Document) => void;
  onDetails: (document: Document) => void;
}) {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? documents.filter((d) => d.filename.toLowerCase().includes(needle))
    : documents;

  if (!loaded) {
    if (error) return <ErrorNotice error={error} onRetry={onRetry} />;
    return loading ? <SectionSkeleton rows={4} /> : null;
  }

  return (
    <div className="space-y-6">
      {error && <ErrorNotice error={error} onRetry={onRetry} />}
      {documents.length === 0 ? (
        <EmptyState
          title="No documents yet"
          body="Upload a PDF or DOCX contract. Once it is processed you can ask questions, run analysis and compare it with other contracts."
          action={
            <button type="button" onClick={onUpload} className="btn btn-ink">
              <Icon name="upload" className="h-4 w-4" />
              Upload Document
            </button>
          }
        />
      ) : (
        <>
          <div className="relative max-w-md">
            <label htmlFor={searchId} className="sr-only">
              Search documents
            </label>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-quiet" />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by filename"
              className={`${FIELD} pl-9`}
            />
          </div>
          {visible.length === 0 ? (
            <EmptyState title="No matches" body={`No document filename contains “${query.trim()}”.`} />
          ) : (
            <ul className="grid gap-4 lg:grid-cols-2">
              {visible.map((doc) => (
                <li key={doc.document_id}>
                  <DocumentCard
                    document={doc}
                    onAsk={() => onAsk(doc)}
                    onAnalyze={() => onAnalyze(doc)}
                    onDetails={() => onDetails(doc)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
