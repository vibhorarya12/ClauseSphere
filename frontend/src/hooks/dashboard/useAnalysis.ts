"use client";

import type { ApiRequest } from "@/services/api/apiClient";
import { runAnalysis } from "@/services/analysisService";
import { useAction } from "./useAction";

/** `documentIds` are Qdrant UUIDs. */
export function useAnalysis(request: ApiRequest, orgId: number) {
  return useAction((query: string, documentIds: string[]) =>
    runAnalysis(request, orgId, query, documentIds),
  );
}
