"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  askQuestion,
  CHAT_TOP_K,
  resolveOperationError,
} from "@/services/demo/demoService";
import type {
  ChatResponse,
  DemoOpContext,
} from "@/services/demo/demoTypes";

interface BaseMessage {
  id: string;
}

export interface UserChatMessage extends BaseMessage {
  role: "user";
  text: string;
  documentName: string;
}

export interface AnswerChatMessage extends BaseMessage {
  role: "assistant";
  kind: "answer";
  documentName: string;
  response: ChatResponse;
}

export interface ErrorChatMessage extends BaseMessage {
  role: "assistant";
  kind: "error";
  message: string;
  retryable: boolean;
  question: string;
  documentId: string;
  documentName: string;
}

export type ChatMessage = UserChatMessage | AnswerChatMessage | ErrorChatMessage;

export interface DemoChatState {
  messages: ChatMessage[];
  asking: boolean;
  ask: (question: string, documentId: string, documentName: string) => Promise<void>;
  retry: (errorMessageId: string) => void;
  /** Local-only note, e.g. validation, without calling the backend. */
  note: string | null;
  clearNote: () => void;
}

/**
 * Conversation history lives only in React state. The backend takes a single
 * question and document id per request, so only those are sent.
 */
export function useDemoChat(context: DemoOpContext): DemoChatState {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const counter = useRef(0);
  const busy = useRef(false);
  const ctxRef = useRef(context);
  useEffect(() => {
    ctxRef.current = context;
  });

  const nextId = () => {
    counter.current += 1;
    return `msg-${counter.current}`;
  };

  const send = useCallback(
    async (
      question: string,
      documentId: string,
      documentName: string,
      replaceId?: string,
    ) => {
      const ctx = ctxRef.current;
      const trimmed = question.trim();
      if (!trimmed || busy.current) return;
      if (!ctx.usage.canAsk) {
        setNote(ctx.usage.askBlock ?? "Questions are unavailable right now.");
        return;
      }
      if (!documentId) {
        setNote("Choose a document to ask about.");
        return;
      }

      busy.current = true;
      setNote(null);
      setAsking(true);
      setMessages((current) => {
        const base = replaceId
          ? current.filter((message) => message.id !== replaceId)
          : current;
        return replaceId
          ? base
          : [
              ...base,
              { id: nextId(), role: "user", text: trimmed, documentName },
            ];
      });

      try {
        const response = await askQuestion({
          question: trimmed,
          document_id: documentId,
          top_k: CHAT_TOP_K,
        });
        setMessages((current) => [
          ...current,
          { id: nextId(), role: "assistant", kind: "answer", documentName, response },
        ]);
        await ctx.refreshWorkspace();
      } catch (caught) {
        const info = resolveOperationError(caught, ctx);
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: "assistant",
            kind: "error",
            message: info.message,
            retryable: info.retryable || info.status === 404,
            question: trimmed,
            documentId,
            documentName,
          },
        ]);
      } finally {
        busy.current = false;
        setAsking(false);
      }
    },
    [],
  );

  const retry = useCallback(
    (errorMessageId: string) => {
      const target = messages.find(
        (message): message is ErrorChatMessage =>
          message.id === errorMessageId && message.role === "assistant" && message.kind === "error",
      );
      if (target) {
        void send(target.question, target.documentId, target.documentName, target.id);
      }
    },
    [messages, send],
  );

  const ask = useCallback(
    (question: string, documentId: string, documentName: string) =>
      send(question, documentId, documentName),
    [send],
  );

  const clearNote = useCallback(() => setNote(null), []);

  return { messages, asking, ask, retry, note, clearNote };
}
