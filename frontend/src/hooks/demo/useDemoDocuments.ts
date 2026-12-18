"use client";

import { useCallback, useState } from "react";
import {
  resolveOperationError,
  uploadDocument,
  validateUploadFile,
} from "@/services/demo/demoService";
import type {
  DemoDocumentSummary,
  DemoOpContext,
} from "@/services/demo/demoTypes";

export interface UploadFeedback {
  ok: boolean;
  message: string;
}

export interface DemoDocumentsState {
  uploading: boolean;
  feedback: UploadFeedback | null;
  clearFeedback: () => void;
  /** Validates, uploads, then refreshes the workspace. Returns the new document. */
  upload: (file: File) => Promise<DemoDocumentSummary | null>;
}

export function useDemoDocuments(context: DemoOpContext): DemoDocumentsState {
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<UploadFeedback | null>(null);
  const { usage, refreshWorkspace } = context;

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const upload = useCallback(
    async (file: File): Promise<DemoDocumentSummary | null> => {
      if (uploading) return null;
      if (!usage.canUpload) {
        setFeedback({
          ok: false,
          message: usage.uploadBlock ?? "Uploads are unavailable right now.",
        });
        return null;
      }
      const invalid = validateUploadFile(file);
      if (invalid) {
        setFeedback({ ok: false, message: invalid });
        return null;
      }

      setUploading(true);
      setFeedback(null);
      try {
        const created = await uploadDocument(file);
        await refreshWorkspace();
        setFeedback({
          ok: true,
          message: `“${created.filename}” was processed and added to your workspace.`,
        });
        return created;
      } catch (error) {
        const info = resolveOperationError(error, context);
        setFeedback({
          ok: false,
          message:
            info.status !== null && info.status >= 500
              ? "Document processing failed. Please try again."
              : info.message,
        });
        return null;
      } finally {
        setUploading(false);
      }
    },
    // `context` is rebuilt each render; the stable pieces are listed explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uploading, usage.canUpload, usage.uploadBlock, refreshWorkspace, context.onUnauthorized, context.refreshDocuments],
  );

  return { uploading, feedback, clearFeedback, upload };
}
