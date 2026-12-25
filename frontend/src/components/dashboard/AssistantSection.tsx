"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useChat } from "@/hooks/dashboard/useChat";
import {
  EmptyState,
  ErrorNotice,
  Icon,
  Spinner,
} from "@/components/workspace-ui";
import type { ApiRequest } from "@/services/api/apiClient";
import type { Document } from "@/services/apiTypes";
import { FIELD } from "./Common";
import { SourceCard } from "./SourceCard";
import { StreamedAnswer } from "./StreamedAnswer";

const SUGGESTED_QUESTIONS = [
  "What are the payment deadlines?",
  "What are the payment obligations?",
  "What is the liability cap?",
  "What are the termination conditions?",
];

/**
 * Removes retrieval internals the model sometimes quotes in its answer, such as
 * "(Section 4.A, Page 2, Chunk 11)" or "relevance 0.82". Display only.
 */
export function cleanAnswer(text: string): string {
  return text
    .replace(/,?[ \t]*\bchunks?(?:[ \t]*index)?[ \t]*[:#]?[ \t]*\d+(?:[ \t]*(?:,|and|&|-|–)[ \t]*\d+)*/gi, "")
    .replace(/,?[ \t]*\brelevance(?:[ \t]*score)?[ \t]*[:=]?[ \t]*\d*\.?\d+%?/gi, "")
    .replace(/\(\s*,\s*/g, "(")
    .replace(/\s*,\s*\)/g, ")")
    .replace(/[ \t]*\(\s*\)/g, "")
    .replace(/\[\s*\]/g, "")
    .replace(/[ \t]{2,}/g, " ");
}

export function AssistantSection({
  request,
  orgId,
  documents,
  selectedId,
  onSelect,
  onUpload,
}: {
  request: ApiRequest;
  orgId: number;
  documents: Document[];
  selectedId: string | null;
  onSelect: (documentId: string) => void;
  onUpload: () => void;
}) {
  const chat = useChat(request, orgId);
  const [draft, setDraft] = useState("");
  const selectId = useId();
  const inputId = useId();
  const endRef = useRef<HTMLDivElement>(null);
  const { reset } = chat;
  // Assistant messages whose reveal animation has finished.
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
  const markRevealed = (id: number) =>
    setRevealed((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  const scrollToEnd = () => endRef.current?.scrollIntoView({ block: "nearest" });

  const doc = documents.find((d) => d.document_id === selectedId) ?? documents[0] ?? null;
  const docId = doc?.document_id ?? null;

  // The conversation belongs to one document: start fresh when it changes.
  const lastDoc = useRef(docId);
  useEffect(() => {
    if (lastDoc.current !== docId) {
      lastDoc.current = docId;
      reset();
    }
  }, [docId, reset]);

  const count = chat.messages.length;
  useEffect(() => {
    if (count > 0) endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [count, chat.pending]);

  if (!doc) {
    return (
      <EmptyState
        title="Upload a contract to start asking"
        body="The assistant answers from the text of one document and shows the passages it used."
        action={
          <button type="button" onClick={onUpload} className="btn btn-ink">
            Upload Document
          </button>
        }
      />
    );
  }

  const submit = (text: string) => {
    const question = text.trim();
    if (!question || chat.pending) return;
    setDraft("");
    void chat.send(question, doc.document_id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit(draft);
    }
  };

  return (
    <div className="space-y-6">
      <div className="max-w-xl">
        <label htmlFor={selectId} className="text-[0.82rem] font-semibold">
          Document
        </label>
        <select
          id={selectId}
          value={doc.document_id}
          onChange={(e) => onSelect(e.target.value)}
          disabled={chat.pending}
          className={`${FIELD} mt-1.5`}
        >
          {documents.map((d) => (
            <option key={d.document_id} value={d.document_id}>
              {d.filename}
            </option>
          ))}
        </select>
        <p className="mt-2 text-[0.76rem] text-quiet">
          This conversation is kept in your browser tab only. It is not saved to your organization and
          clears when you change document or reload.
        </p>
      </div>

      <div className="border border-line bg-paper">
        <div className="min-h-64 space-y-6 p-4 sm:p-6" aria-live="polite">
          {count === 0 && !chat.pending && !chat.error ? (
            <div>
              <p className="font-serif text-[1.3rem] leading-snug tracking-[-0.01em]">
                Ask about “{doc.filename}”
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submit(q)}
                    className="border border-line bg-ivory px-3 py-2 text-left text-[0.84rem] transition-colors hover:border-ink"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chat.messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl break-words bg-ink px-4 py-3 text-[0.92rem] leading-relaxed text-ivory">
                    {message.text}
                  </p>
                </div>
              ) : (
                <div key={message.id} className="space-y-4">
                  <div className="border border-line bg-ivory px-4 py-4 sm:px-5">
                    <p className="mb-2 flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-wider text-quiet">
                      <Icon name="sparkle" className="h-3.5 w-3.5" />
                      Answer
                    </p>
                    <StreamedAnswer
                      text={cleanAnswer(message.text)}
                      onProgress={scrollToEnd}
                      onDone={() => markRevealed(message.id)}
                    />
                  </div>
                  {!revealed.has(message.id) ? null : message.sources.length > 0 ? (
                    <section aria-label="Sources" className="border-l-2 border-lime pl-4">
                      <p className="mb-2 text-[0.74rem] font-semibold text-quiet">
                        Sources · {message.sources.length} {message.sources.length === 1 ? "passage" : "passages"} retrieved
                      </p>
                      <div className="space-y-2">
                        {message.sources.map((source, i) => (
                          <SourceCard key={`${source.source_id}-${source.chunk_index}`} source={source} open={i === 0} />
                        ))}
                      </div>
                    </section>
                  ) : (
                    <p className="text-[0.8rem] text-quiet">No source passages were returned for this answer.</p>
                  )}
                </div>
              ),
            )
          )}

          {chat.pending && (
            <p role="status" className="flex items-center gap-3 text-[0.88rem] text-quiet">
              <Spinner />
              Reading “{doc.filename}”…
            </p>
          )}
          {chat.error && <ErrorNotice error={chat.error} onRetry={chat.retry} />}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
          className="flex items-end gap-3 border-t border-line p-3 sm:p-4"
        >
          <label htmlFor={inputId} className="sr-only">
            Your question
          </label>
          <textarea
            id={inputId}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder="Ask a question about this contract…  (Enter to send, Shift+Enter for a new line)"
            className={`${FIELD} resize-none`}
          />
          <button
            type="submit"
            disabled={!draft.trim() || chat.pending}
            className="btn btn-ink shrink-0 disabled:pointer-events-none disabled:opacity-45"
          >
            <Icon name="send" className="h-4 w-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}