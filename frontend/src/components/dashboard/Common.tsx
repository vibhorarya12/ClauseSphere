"use client";

import { useId, type ReactNode } from "react";
import { Icon, Modal, Skeleton, Spinner, BTN_ROW } from "@/components/workspace-ui";
import type { Document } from "@/services/apiTypes";

export const FIELD =
  "w-full border border-line bg-paper px-3 py-2.5 text-[0.92rem] outline-none transition-colors placeholder:text-quiet/70 focus:border-ink disabled:opacity-50";

export function docFormat(doc: Document): string {
  const ext = doc.filename.split(".").pop()?.toUpperCase();
  return ext && ext.length <= 5 ? ext : "FILE";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => p.charAt(0).toUpperCase());
  return letters.join("") || "?";
}

export function Avatar({
  name,
  imageUrl,
  className = "h-9 w-9",
}: {
  name: string;
  imageUrl?: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center overflow-hidden bg-lime bg-cover bg-center text-[0.74rem] font-semibold text-ink ${className}`}
      style={imageUrl ? { backgroundImage: `url("${imageUrl}")` } : undefined}
    >
      {imageUrl ? null : initials(name)}
    </span>
  );
}

export function SectionSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="border border-line bg-paper p-4">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="mt-3 h-3 w-3/5" />
        </div>
      ))}
    </div>
  );
}

export function LoadingLine({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-3 text-[0.92rem] text-quiet">
      <Spinner />
      {children}
    </p>
  );
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  busy,
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  busy: boolean;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  return (
    <Modal labelledBy={titleId} onClose={busy ? undefined : onCancel}>
      <h2 id={titleId} className="font-serif text-[1.6rem] leading-tight tracking-[-0.02em]">
        {title}
      </h2>
      <div className="mt-3 text-[0.92rem] leading-relaxed text-quiet">{body}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onCancel} disabled={busy} className={`btn btn-ghost ${BTN_ROW}`}>
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`btn ${danger ? "bg-alert text-ivory hover:bg-alert/90" : "btn-ink"} ${BTN_ROW}`}
        >
          {busy && <Spinner className="h-3.5 w-3.5 border-ivory/30 border-t-ivory" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/** Checkbox list used to pick documents for analysis and comparison. */
export function DocumentPicker({
  legend,
  documents,
  selected,
  onChange,
  disabled = false,
}: {
  legend: string;
  documents: Document[];
  selected: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const allSelected = documents.length > 0 && selected.length === documents.length;

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <legend className="text-[0.82rem] font-semibold">{legend}</legend>
        <button
          type="button"
          onClick={() => onChange(allSelected ? [] : documents.map((d) => d.document_id))}
          className="text-[0.78rem] text-quiet underline-offset-2 hover:text-ink hover:underline"
        >
          {allSelected ? "Clear all" : "Select all"}
        </button>
      </div>
      <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto border border-line bg-paper">
        {documents.map((doc) => {
          const checked = selected.includes(doc.document_id);
          return (
            <li key={doc.document_id}>
              <label
                className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 text-[0.88rem] transition-colors hover:bg-ivory ${
                  checked ? "bg-lime/25" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(doc.document_id)}
                  className="h-4 w-4 shrink-0 accent-[#151715]"
                />
                <Icon name="file" className="h-4 w-4 text-quiet" />
                <span className="min-w-0 flex-1 truncate">{doc.filename}</span>
                <span className="font-mono text-[0.68rem] text-quiet">{docFormat(doc)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}