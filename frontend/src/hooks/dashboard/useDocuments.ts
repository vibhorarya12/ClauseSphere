"use client";

import { useCallback, useState } from "react";
import { describeError, type ApiRequest } from "@/services/api/apiClient";
import {
  getDocument,
  listDocuments,
  uploadDocument,
  validateDocumentFile,
} from "@/services/documentService";
import type { Document } from "@/services/apiTypes";
import { useResource } from "./useResource";

export type UploadResult =
  | { ok: true; document: Document }
  | { ok: false; message: string };

export function useDocuments(request: ApiRequest, orgId: number) {
  const list = useResource(
    useCallback(() => listDocuments(request, orgId), [request, orgId]),
    orgId,
  );
  const [uploading, setUploading] = useState(false);
  const { refresh } = list;

  const upload = useCallback(
    async (file: File): Promise<UploadResult> => {
      const problem = validateDocumentFile(file);
      if (problem) return { ok: false, message: problem };
      setUploading(true);
      try {
        const document = await uploadDocument(request, orgId, file);
        await refresh();
        return { ok: true, document };
      } catch (error) {
        return { ok: false, message: describeError(error).message };
      } finally {
        setUploading(false);
      }
    },
    [request, orgId, refresh],
  );

  return {
    documents: list.data ?? [],
    loaded: list.data !== null,
    loading: list.loading,
    error: list.error,
    reload: list.reload,
    upload,
    uploading,
  };
}

/** GET .../documents/{document_id}; `documentId` is the Qdrant UUID. */
export function useDocumentDetails(request: ApiRequest, orgId: number, documentId: string) {
  return useResource(
    useCallback(() => getDocument(request, orgId, documentId), [request, orgId, documentId]),
    documentId,
  );
}