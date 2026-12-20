"use client";

import {
  Chip,
  EmptyState,
  Icon,
  Skeleton,
  ViewHeading,
  formatDate,
  BTN_ROW,
  type IconName,
} from "@/components/workspace-ui";
import type { Document, Organization, OrganizationRole } from "@/services/apiTypes";
import { docFormat } from "./Common";
import type { ViewId } from "./nav";

function Stat({ label, value, loading }: { label: string; value: number | null; loading: boolean }) {
  return (
    <div className="border border-line bg-paper p-4">
      <p className="text-[0.78rem] font-medium text-quiet">{label}</p>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-16" />
      ) : (
        <p className="mt-3 font-serif text-[2rem] leading-none tracking-[-0.02em]">
          {value === null ? "—" : value}
        </p>
      )}
    </div>
  );
}

export function OverviewSection({
  organizationName,
  role,
  details,
  documents,
  documentsLoaded,
  memberCount,
  membersLoading,
  onNav,
  onUpload,
  onOpenDocument,
}: {
  organizationName: string;
  role: OrganizationRole;
  details: Organization | null;
  documents: Document[];
  documentsLoaded: boolean;
  memberCount: number | null;
  membersLoading: boolean;
  onNav: (view: ViewId) => void;
  onUpload: () => void;
  onOpenDocument: (document: Document) => void;
}) {
  const recent = [...documents]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, 5);

  const actions: { label: string; icon: IconName; run: () => void; disabled?: boolean }[] = [
    { label: "Upload document", icon: "upload", run: onUpload },
    { label: "Ask AI", icon: "ask", run: () => onNav("assistant"), disabled: documents.length === 0 },
    { label: "Run analysis", icon: "analysis", run: () => onNav("analysis"), disabled: documents.length === 0 },
    { label: "Compare", icon: "compare", run: () => onNav("comparison"), disabled: documents.length < 2 },
  ];

  return (
    <div className="space-y-10">
      <section aria-label="Organization summary" className="grid gap-4 sm:grid-cols-3">
        <div className="border border-ink bg-ink p-4 text-ivory sm:col-span-1">
          <p className="text-[0.78rem] font-medium text-quiet-dark">Organization</p>
          <p className="mt-3 font-serif text-[1.6rem] leading-tight tracking-[-0.02em] break-words">
            {organizationName}
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[0.74rem] text-quiet-dark">
            <Chip tone="lime">{role === "admin" ? "Admin" : "Member"}</Chip>
            {details && <span>Created {formatDate(details.created_at)}</span>}
          </p>
        </div>
        <Stat label="Documents" value={documentsLoaded ? documents.length : null} loading={!documentsLoaded} />
        <Stat label="Members" value={memberCount} loading={membersLoading && memberCount === null} />
      </section>

      <section aria-label="Quick actions">
        <ViewHeading title="Quick actions" description="Jump straight into common tasks." />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.run}
              disabled={action.disabled}
              className="group flex items-center gap-3 border border-line bg-paper px-4 py-4 text-left text-[0.92rem] font-medium transition-colors hover:border-ink disabled:pointer-events-none disabled:opacity-45"
            >
              <Icon name={action.icon} className="h-5 w-5" />
              <span className="flex-1">{action.label}</span>
              <Icon name="arrow" className="h-4 w-4 text-quiet transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
        {documentsLoaded && documents.length < 2 && (
          <p className="mt-3 text-[0.8rem] text-quiet">
            {documents.length === 0
              ? "Upload a contract to unlock the assistant, analysis and comparison."
              : "Comparison needs at least two documents."}
          </p>
        )}
      </section>

      <section aria-label="Recent documents">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-serif text-[1.7rem] leading-none tracking-[-0.02em]">Recent documents</h2>
          {documents.length > 0 && (
            <button
              type="button"
              onClick={() => onNav("documents")}
              className={`btn btn-ghost ${BTN_ROW}`}
            >
              View all
            </button>
          )}
        </div>
        <div className="mt-5">
          {!documentsLoaded ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : recent.length === 0 ? (
            <EmptyState
              title="No documents yet"
              body="Upload a PDF or DOCX contract to get started."
              action={
                <button type="button" onClick={onUpload} className="btn btn-ink">
                  Upload Document
                </button>
              }
            />
          ) : (
            <ul className="divide-y divide-line border border-line bg-paper">
              {recent.map((doc) => (
                <li key={doc.document_id}>
                  <button
                    type="button"
                    onClick={() => onOpenDocument(doc)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-ivory"
                  >
                    <Icon name="file" className="h-4 w-4 text-quiet" />
                    <span className="min-w-0 flex-1 truncate text-[0.92rem] font-medium">{doc.filename}</span>
                    <span className="font-mono text-[0.68rem] text-quiet">{docFormat(doc)}</span>
                    <span className="hidden text-[0.78rem] text-quiet sm:inline">{formatDate(doc.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
