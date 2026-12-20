"use client";

import type { ChatSource } from "@/services/apiTypes";

export function SourceCard({ source, open }: { source: ChatSource; open: boolean }) {
  return (
    <details open={open} className="border border-line bg-ivory">
      <summary className="cursor-pointer select-none px-3 py-2.5 text-[0.82rem]">
        <span className="font-mono text-[0.7rem] text-quiet">[{source.source_id}]</span>{" "}
        <span className="font-semibold">{source.filename}</span>
        <span className="text-quiet">
          {" · "}
          {source.section ?? "Section not available"}
          {" · "}
          {source.page_number !== null ? `Page ${source.page_number}` : "Page n/a"}
        </span>
      </summary>
      <div className="space-y-3 border-t border-line px-3 py-3">
        <dl className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-[0.7rem] text-quiet">
          <div className="flex gap-1.5">
            <dt>Chunk</dt>
            <dd className="text-ink">{source.chunk_index}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>Relevance</dt>
            <dd className="text-ink">{source.relevance_score.toFixed(4)}</dd>
          </div>
        </dl>
        <p className="whitespace-pre-wrap border-l-2 border-lime pl-4 font-serif text-[0.98rem] italic leading-snug">
          {source.content}
        </p>
      </div>
    </details>
  );
}
