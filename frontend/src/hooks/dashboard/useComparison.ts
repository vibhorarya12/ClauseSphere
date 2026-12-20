"use client";

import type { ApiRequest } from "@/services/api/apiClient";
import { compareDocuments } from "@/services/comparisonService";
import type { ComparisonTopic } from "@/services/apiTypes";
import { useAction } from "./useAction";

/** `documentIds` are Qdrant UUIDs. */
export function useComparison(request: ApiRequest, orgId: number) {
  return useAction((documentIds: string[], topics: ComparisonTopic[]) =>
    compareDocuments(request, orgId, documentIds, topics),
  );
}
