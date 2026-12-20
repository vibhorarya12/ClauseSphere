"use client";

import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Icon, Modal, Spinner, ErrorNotice, BTN_ROW } from "@/components/workspace-ui";
import { validateDocumentFile } from "@/services/documentService";
import type { UploadResult } from "@/hooks/dashboard/useDocuments";

export function DocumentUploadDialog({
  uploading,
  onUpload,
  onClose,
}: {
  uploading: boolean;
  onUpload: (file: File) => Promise<UploadResult>;
  onClose: () => void;
}) {
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const choose = (next: File | undefined) => {
    if (!next) return;
    const problem = validateDocumentFile(next);
    setError(problem);
    setFile(problem ? null : next);
  };

  const submit = async () => {
    if (!file || uploading) return;
    setError(null);
    const result = await onUpload(file);
    if (!result.ok) setError(result.message);
  };

  const onDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  };

  const onInput = (event: ChangeEvent<HTMLInputElement>) => {
    choose(event.target.files?.[0]);
    event.target.value = "";
  };

  return (
    <Modal labelledBy={titleId} onClose={uploading ? undefined : onClose}>
      <h2 id={titleId} className="font-serif text-[1.6rem] leading-tight tracking-[-0.02em]">
        Upload document
      </h2>
      <p className="mt-2 text-[0.9rem] leading-relaxed text-quiet">
        PDF or DOCX. The document is read, split into passages and indexed so you can ask questions about it.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx"
        onChange={onInput}
        disabled={uploading}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`mt-5 flex w-full flex-col items-center gap-2 border border-dashed px-4 py-8 text-center transition-colors disabled:opacity-60 ${
          dragging ? "border-ink bg-lime/30" : "border-ink/40 hover:border-ink"
        }`}
      >
        <Icon name="upload" className="h-6 w-6" />
        {file ? (
          <span className="break-all text-[0.92rem] font-semibold">{file.name}</span>
        ) : (
          <span className="text-[0.92rem] font-semibold">Choose a file or drop it here</span>
        )}
        <span className="text-[0.76rem] text-quiet">
          {file ? `${(file.size / 1024).toFixed(file.size < 10240 ? 1 : 0)} KB · click to change` : ".pdf or .docx"}
        </span>
      </button>

      {uploading && (
        <p role="status" className="mt-4 flex items-center gap-3 text-[0.88rem] text-quiet">
          <Spinner />
          Processing document… this can take a moment for longer contracts.
        </p>
      )}
      {error && !uploading && (
        <div className="mt-4">
          <ErrorNotice error={{ message: error, retryable: false }} />
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} disabled={uploading} className={`btn btn-ghost ${BTN_ROW}`}>
          Cancel
        </button>
        <button type="button" onClick={() => void submit()} disabled={!file || uploading} className="btn btn-ink">
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </div>
    </Modal>
  );
}
