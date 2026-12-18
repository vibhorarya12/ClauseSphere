"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  resolveOperationError,
  runAnalysis,
} from "@/services/demo/demoService";
import type {
  AnalysisResponse,
  DemoErrorInfo,
  DemoOpContext,
} from "@/services/demo/demoTypes";

export interface AnalysisRun {
  query: string;
  documentIds: string[];
  response: AnalysisResponse;
}

export interface DemoAnalysisState {
  running: boolean;
  result: AnalysisRun | null;
  error: DemoErrorInfo | null;
  run: (query: string, documentIds: string[]) => Promise<void>;
  retry: () => void;
}

export function useDemoAnalysis(context: DemoOpContext): DemoAnalysisState {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<AnalysisRun | null>(null);
  const [error, setError] = useState<DemoErrorInfo | null>(null);
  const lastArgs = useRef<{ query: string; documentIds: string[] } | null>(null);
  const ctxRef = useRef(context);
  useEffect(() => {
    ctxRef.current = context;
  });

  const run = useCallback(async (query: string, documentIds: string[]) => {
    const ctx = ctxRef.current;
    if (!ctx.usage.canAnalyze) {
      setError({
        message: ctx.usage.analyzeBlock ?? "Analysis is unavailable right now.",
        status: null,
        retryable: false,
      });
      return;
    }
    lastArgs.current = { query, documentIds };
    setRunning(true);
    setError(null);
    try {
      const response = await runAnalysis({
        user_query: query,
        document_ids: documentIds,
      });
      setResult({ query, documentIds, response });
      // Quotas only change after a successful call, so read them back.
      await ctx.refreshWorkspace();
    } catch (caught) {
      setError(resolveOperationError(caught, ctx));
    } finally {
      setRunning(false);
    }
  }, []);

  const retry = useCallback(() => {
    const args = lastArgs.current;
    if (args) void run(args.query, args.documentIds);
  }, [run]);

  return { running, result, error, run, retry };
}
