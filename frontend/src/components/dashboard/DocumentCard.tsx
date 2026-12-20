"use client";

import { Chip, DocGlyph, formatDate, BTN_ROW } from "@/components/workspace-ui";
import type { Document } from "@/services/apiTypes";
import { docFormat } from "./Common";

export function DocumentCard({
  document,
  onAsk,
  onAnalyze,
  onDetails,
}: {
  document: Document;
  onAsk: () => void;
  onAnalyze: () => void;
  onDetails: () => void;
}) {
  return (
    <article className="flex flex-col border border-line bg-paper p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <DocGlyph />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-serif text-[1.15rem] leading-snug tracking-[-0.01em]">
            {document.filename}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Chip>{docFormat(document)}</Chip>
            <Chip>{document.chunk_count} {document.chunk_count === 1 ? "chunk" : "chunks"}</Chip>
          </div>
          <p className="mt-2 text-[0.78rem] text-quiet">Uploaded {formatDate(document.created_at)}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
        <button type="button" onClick={onAsk} className={`btn btn-ink ${BTN_ROW}`}>
          Ask AI
        </button>
        <button type="button" onClick={onAnalyze} className={`btn btn-ghost ${BTN_ROW}`}>
          Analyze
        </button>
        <button type="button" onClick={onDetails} className={`btn btn-ghost ${BTN_ROW}`}>
          Details
        </button>
      </div>
    </article>
  );
}
