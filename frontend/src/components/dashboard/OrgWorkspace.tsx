"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Icon } from "@/components/workspace-ui";
import { useDocuments } from "@/hooks/dashboard/useDocuments";
import { useMembers } from "@/hooks/dashboard/useMembers";
import type { ActiveOrganization } from "@/hooks/dashboard/useOrganization";
import type { ApiRequest } from "@/services/api/apiClient";
import type { CurrentUser, Document, OrganizationMembership } from "@/services/apiTypes";
import { AnalysisSection } from "./AnalysisSection";
import { AssistantSection } from "./AssistantSection";
import { ComparisonSection } from "./ComparisonSection";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar } from "./DashboardSidebar";
import { DocumentUploadDialog } from "./DocumentUploadDialog";
import { DocumentDetailsDialog, DocumentsSection } from "./DocumentsSection";
import { MembersSection } from "./MembersSection";
import { type ViewId } from "./nav";
import { OverviewSection } from "./OverviewSection";
import { useToast } from "./Toast";

/**
 * Everything scoped to one organization. The parent mounts this with
 * key={organization id}, so switching organizations discards all of its
 * state (documents, members, chat, analysis, comparison).
 */
export function OrgWorkspace({
  request,
  user,
  organization,
  organizations,
  onSelectOrg,
  onCreateOrg,
}: {
  request: ApiRequest;
  user: CurrentUser;
  organization: ActiveOrganization;
  organizations: OrganizationMembership[];
  onSelectOrg: (id: number) => void;
  onCreateOrg: () => void;
}) {
  const { notify } = useToast();
  const orgId = organization.id;
  const docs = useDocuments(request, orgId);
  const members = useMembers(request, orgId);

  const [view, setView] = useState<ViewId>("overview");
  const [navOpen, setNavOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detailsDoc, setDetailsDoc] = useState<Document | null>(null);
  const [chatDocId, setChatDocId] = useState<string | null>(null);
  const [analysisIds, setAnalysisIds] = useState<string[] | null>(null);
  const [compareIds, setCompareIds] = useState<string[] | null>(null);

  const documents = docs.documents;
  const allIds = useMemo(() => documents.map((d) => d.document_id), [documents]);
  // Selections only ever contain documents that still exist.
  const analysisSelected = (analysisIds ?? allIds).filter((id) => allIds.includes(id));
  const compareSelected = (compareIds ?? allIds).filter((id) => allIds.includes(id));

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const go = useCallback((next: ViewId) => {
    setView(next);
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const askAbout = (doc: Document) => {
    setChatDocId(doc.document_id);
    setDetailsDoc(null);
    go("assistant");
  };
  const analyze = (doc: Document) => {
    setAnalysisIds([doc.document_id]);
    setDetailsDoc(null);
    go("analysis");
  };

  const upload = async (file: File) => {
    const result = await docs.upload(file);
    if (result.ok) {
      setUploadOpen(false);
      notify("success", `“${result.document.filename}” was processed and added.`);
    } else {
      notify("error", result.message);
    }
    return result;
  };

  const sidebar = (onClose?: () => void) => (
    <DashboardSidebar
      organizations={organizations}
      activeId={orgId}
      view={view}
      onNav={go}
      onSelectOrg={onSelectOrg}
      onCreateOrg={() => {
        setNavOpen(false);
        onCreateOrg();
      }}
      onClose={onClose}
    />
  );

  const hide = (id: ViewId) => view !== id;

  return (
    <div className="min-h-dvh flex-1 bg-ivory lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>

      <aside
        aria-label="Dashboard navigation"
        className="on-dark hidden bg-ink text-ivory lg:sticky lg:top-0 lg:block lg:h-dvh"
      >
        {sidebar()}
      </aside>

      <div className="min-w-0">
        <div className="on-dark sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line-dark bg-ink px-4 text-ivory lg:hidden">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            aria-expanded={navOpen}
            className="grid h-9 w-9 place-items-center border border-line-dark"
          >
            <Icon name="menu" />
          </button>
          <span className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-serif text-[1.1rem] leading-none">ClauseSphere</span>
          </span>
          <span className="w-9" />
        </div>

        {navOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setNavOpen(false)}
              className="absolute inset-0 bg-ink/60"
            />
            <div className="on-dark absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-ink text-ivory">
              {sidebar(() => setNavOpen(false))}
            </div>
          </div>
        )}

        <main id="dashboard-main" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8 lg:px-12 lg:pt-10">
          <DashboardHeader
            view={view}
            organizationName={organization.membership.name}
            onUpload={() => setUploadOpen(true)}
          />

          <div className="pt-8">
            {view === "overview" && (
              <OverviewSection
                organizationName={organization.membership.name}
                role={organization.membership.role}
                details={organization.details.data}
                documents={documents}
                documentsLoaded={docs.loaded}
                memberCount={members.loaded ? members.members.length : null}
                membersLoading={members.loading}
                onNav={go}
                onUpload={() => setUploadOpen(true)}
                onOpenDocument={setDetailsDoc}
              />
            )}
            {view === "documents" && (
              <DocumentsSection
                documents={documents}
                loaded={docs.loaded}
                loading={docs.loading}
                error={docs.error}
                onRetry={docs.reload}
                onUpload={() => setUploadOpen(true)}
                onAsk={askAbout}
                onAnalyze={analyze}
                onDetails={setDetailsDoc}
              />
            )}
            {view === "members" && (
              <MembersSection members={members} isAdmin={organization.isAdmin} currentUserId={user.id} />
            )}

            {/* Feature sections stay mounted so their inputs and results survive tab changes. */}
            <div hidden={hide("assistant")}>
              <AssistantSection
                request={request}
                orgId={orgId}
                documents={documents}
                selectedId={chatDocId}
                onSelect={setChatDocId}
                onUpload={() => setUploadOpen(true)}
              />
            </div>
            <div hidden={hide("analysis")}>
              <AnalysisSection
                request={request}
                orgId={orgId}
                documents={documents}
                selectedIds={analysisSelected}
                onSelectedChange={setAnalysisIds}
                onOpenAssistant={() => go("assistant")}
                onUpload={() => setUploadOpen(true)}
              />
            </div>
            <div hidden={hide("comparison")}>
              <ComparisonSection
                request={request}
                orgId={orgId}
                documents={documents}
                selectedIds={compareSelected}
                onSelectedChange={setCompareIds}
                onUpload={() => setUploadOpen(true)}
              />
            </div>
          </div>
        </main>
      </div>

      {uploadOpen && (
        <DocumentUploadDialog
          uploading={docs.uploading}
          onUpload={upload}
          onClose={() => setUploadOpen(false)}
        />
      )}
      {detailsDoc && (
        <DocumentDetailsDialog
          request={request}
          orgId={orgId}
          document={detailsDoc}
          onClose={() => setDetailsDoc(null)}
          onAsk={() => askAbout(detailsDoc)}
          onAnalyze={() => analyze(detailsDoc)}
        />
      )}
    </div>
  );
}