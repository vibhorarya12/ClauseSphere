"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  compareDocuments,
  resolveOperationError,
} from "@/services/demo/demoService";
import type {
  ComparisonResponse,
  ComparisonTopic,
  DemoErrorInfo,
  DemoOpContext,
} from "@/services/demo/demoTypes";

export interface ComparisonRun {
  documentIds: [string, string];
  documentNames: [string, string];
  topics: ComparisonTopic[];
  response: ComparisonResponse;
}

export interface DemoComparisonState {
  running: boolean;
  result: ComparisonRun | null;
  error: DemoErrorInfo | null;
  compare: (
    documents: [{ id: string; name: string }, { id: string; name: string }],
    topics: ComparisonTopic[],
  ) => Promise<void>;
  retry: () => void;
}

export function useDemoComparison(context: DemoOpContext): DemoComparisonState {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ComparisonRun | null>(null);
  const [error, setError] = useState<DemoErrorInfo | null>(null);
  const lastArgs = useRef<{
    documents: [{ id: string; name: string }, { id: string; name: string }];
    topics: ComparisonTopic[];
  } | null>(null);
  const ctxRef = useRef(context);
  useEffect(() => {
    ctxRef.current = context;
  });

  const compare = useCallback<DemoComparisonState["compare"]>(
    async (documents, topics) => {
      const ctx = ctxRef.current;
      if (documents[0].id === documents[1].id) {
        setError({
          message: "Choose two different documents to compare.",
          status: null,
          retryable: false,
        });
        return;
      }
      if (topics.length === 0) {
        setError({
          message: "Select at least one comparison topic.",
          status: null,
          retryable: false,
        });
        return;
      }
      if (!ctx.usage.canCompare) {
        setError({
          message: ctx.usage.compareBlock ?? "Comparison is unavailable right now.",
          status: null,
          retryable: false,
        });
        return;
      }

      lastArgs.current = { documents, topics };
      setRunning(true);
      setError(null);
      try {
        const response = await compareDocuments({
          document_ids: [documents[0].id, documents[1].id],
          comparison_topics: topics,
        });
        setResult({
          documentIds: [documents[0].id, documents[1].id],
          documentNames: [documents[0].name, documents[1].name],
          topics,
          response,
        });
        await ctx.refreshWorkspace();
      } catch (caught) {
        setError(resolveOperationError(caught, ctx));
      } finally {
        setRunning(false);
      }
    },
    [],
  );

  const retry = useCallback(() => {
    const args = lastArgs.current;
    if (args) void compare(args.documents, args.topics);
  }, [compare]);

  return { running, result, error, compare, retry };
}
