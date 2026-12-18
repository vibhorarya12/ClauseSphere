"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toErrorInfo } from "@/services/demo/demoApi";
import { getWorkspace, listDocuments } from "@/services/demo/demoService";
import type {
  DemoErrorInfo,
  WorkspaceResponse,
} from "@/services/demo/demoTypes";

export interface DemoWorkspaceState {
  workspace: WorkspaceResponse | null;
  loading: boolean;
  error: DemoErrorInfo | null;
  /** Re-fetch quotas and documents. Resolves true on success. */
  refreshWorkspace: () => Promise<boolean>;
  /** Re-fetch the document list and merge it into the workspace. */
  refreshDocuments: () => Promise<boolean>;
  /** Show the loading state again and re-fetch (used by retry buttons). */
  reload: () => void;
}

/** Single source of truth for documents and quotas. */
export function useDemoWorkspace(onUnauthorized: () => void): DemoWorkspaceState {
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DemoErrorInfo | null>(null);
  const requestId = useRef(0);
  const mounted = useRef(false);
  const unauthorized = useRef(onUnauthorized);

  useEffect(() => {
    unauthorized.current = onUnauthorized;
  }, [onUnauthorized]);

  const refreshWorkspace = useCallback(async (): Promise<boolean> => {
    const id = ++requestId.current;
    try {
      const next = await getWorkspace();
      if (!mounted.current || id !== requestId.current) return false;
      setWorkspace(next);
      setError(null);
      setLoading(false);
      return true;
    } catch (caught) {
      if (!mounted.current || id !== requestId.current) return false;
      const info = toErrorInfo(caught);
      setError(info);
      setLoading(false);
      if (info.status === 401) unauthorized.current();
      return false;
    }
  }, []);

  const refreshDocuments = useCallback(async (): Promise<boolean> => {
    try {
      const [documents] = await Promise.all([listDocuments(), refreshWorkspace()]);
      if (!mounted.current) return false;
      setWorkspace((current) => (current ? { ...current, documents } : current));
      return true;
    } catch (caught) {
      const info = toErrorInfo(caught);
      if (info.status === 401) unauthorized.current();
      return false;
    }
  }, [refreshWorkspace]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    void refreshWorkspace();
  }, [refreshWorkspace]);

  useEffect(() => {
    mounted.current = true;
    const start = window.setTimeout(() => void refreshWorkspace(), 0);
    return () => {
      window.clearTimeout(start);
      mounted.current = false;
    };
  }, [refreshWorkspace]);

  return { workspace, loading, error, refreshWorkspace, refreshDocuments, reload };
}
