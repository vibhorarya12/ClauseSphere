"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { describeError, type ApiRequest, type ErrorInfo } from "@/services/api/apiClient";
import { askQuestion } from "@/services/chatService";
import type { ChatSource } from "@/services/apiTypes";

export type ChatMessage =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; text: string; sources: ChatSource[]; retrievalCount: number };

interface FailedAsk {
  question: string;
  documentId: string;
  error: ErrorInfo;
}

/**
 * Chat with one document. The conversation lives only in this component's
 * state: the backend does not store chat history.
 */
export function useChat(request: ApiRequest, orgId: number) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState<FailedAsk | null>(null);
  const nextId = useRef(1);
  const seq = useRef(0);

  useEffect(
    () => () => {
      seq.current += 1;
    },
    [],
  );

  const send = useCallback(
    async (question: string, documentId: string, isRetry = false) => {
      const id = ++seq.current;
      setFailed(null);
      setPending(true);
      if (!isRetry) {
        setMessages((prev) => [...prev, { id: nextId.current++, role: "user", text: question }]);
      }
      try {
        const res = await askQuestion(request, orgId, question, documentId);
        if (seq.current !== id) return;
        setMessages((prev) => [
          ...prev,
          {
            id: nextId.current++,
            role: "assistant",
            text: res.answer,
            sources: res.sources ?? [],
            retrievalCount: res.retrieval_count,
          },
        ]);
      } catch (error) {
        if (seq.current === id) setFailed({ question, documentId, error: describeError(error) });
      } finally {
        if (seq.current === id) setPending(false);
      }
    },
    [request, orgId],
  );

  const retry = useCallback(() => {
    if (failed) void send(failed.question, failed.documentId, true);
  }, [failed, send]);

  const reset = useCallback(() => {
    seq.current += 1;
    setMessages([]);
    setFailed(null);
    setPending(false);
  }, []);

  return { messages, pending, error: failed?.error ?? null, send, retry, reset };
}
