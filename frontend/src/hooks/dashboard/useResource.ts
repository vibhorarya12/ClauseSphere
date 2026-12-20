"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { describeError, type ErrorInfo } from "@/services/api/apiClient";

export interface Resource<T> {
  data: T | null;
  loading: boolean;
  error: ErrorInfo | null;
  /** Reload with the loading state shown. */
  reload: () => void;
  /** Reload quietly (keeps showing current data). Resolves with the new data. */
  refresh: () => Promise<T | null>;
}

/**
 * Loads one resource whenever `key` changes. Results of superseded or
 * unmounted loads are dropped, so a slow response can never overwrite a newer
 * one (for example after switching organization).
 */
export function useResource<T>(load: () => Promise<T>, key: string | number): Resource<T> {
  const [state, setState] = useState<{
    data: T | null;
    loading: boolean;
    error: ErrorInfo | null;
  }>({ data: null, loading: true, error: null });
  const loadRef = useRef(load);
  const seq = useRef(0);

  useEffect(() => {
    loadRef.current = load;
  });

  const run = useCallback(async (): Promise<T | null> => {
    const id = ++seq.current;
    try {
      const data = await loadRef.current();
      if (seq.current === id) setState({ data, loading: false, error: null });
      return data;
    } catch (error) {
      if (seq.current === id) {
        setState((prev) => ({ ...prev, loading: false, error: describeError(error) }));
      }
      return null;
    }
  }, []);

  useEffect(() => {
    void run();
    return () => {
      seq.current += 1;
    };
  }, [key, run]);

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    void run();
  }, [run]);

  return { ...state, reload, refresh: run };
}
