"use client";

import { useMemo } from "react";
import { DEMO_LIMITS, TOKEN_COSTS } from "@/services/demo/demoService";
import type { DemoUsage, WorkspaceResponse } from "@/services/demo/demoTypes";

const NOT_READY = "Your workspace is still loading.";
const TOKENS_SHORT =
  "Your remaining AI budget is insufficient for this operation.";

function gate(
  workspace: WorkspaceResponse,
  capability: string,
  remaining: number,
  cost: number,
  exhausted: string,
): string | null {
  if (!workspace.capabilities.includes(capability)) {
    return "This feature isn't available in your demo workspace.";
  }
  if (remaining <= 0) return exhausted;
  if (cost > 0 && workspace.tokens_remaining < cost) return TOKENS_SHORT;
  return null;
}

/** Derives every quota indicator from the one workspace response. */
export function useDemoUsage(workspace: WorkspaceResponse | null): DemoUsage {
  return useMemo<DemoUsage>(() => {
    if (!workspace) {
      return {
        tokensTotal: DEMO_LIMITS.tokens,
        tokensRemaining: 0,
        tokensUsed: 0,
        analysesRemaining: 0,
        questionsRemaining: 0,
        comparisonsRemaining: 0,
        uploadsRemaining: 0,
        canAnalyze: false,
        canAsk: false,
        canCompare: false,
        canUpload: false,
        analyzeBlock: NOT_READY,
        askBlock: NOT_READY,
        compareBlock: NOT_READY,
        uploadBlock: NOT_READY,
      };
    }

    const tokensTotal = DEMO_LIMITS.tokens;
    const tokensRemaining = Math.max(0, workspace.tokens_remaining);
    const analyzeBlock = gate(
      workspace,
      "analysis",
      workspace.analyses_remaining,
      TOKEN_COSTS.analysis,
      "You've used all available demo analyses.",
    );
    const askBlock = gate(
      workspace,
      "chat",
      workspace.questions_remaining,
      TOKEN_COSTS.chat,
      "You've used all available demo questions.",
    );
    const compareBlock = gate(
      workspace,
      "comparison",
      workspace.comparisons_remaining,
      TOKEN_COSTS.comparison,
      "You've used your demo comparison.",
    );
    const uploadBlock = gate(
      workspace,
      "upload",
      workspace.uploads_remaining,
      0,
      "You've used your demo upload.",
    );

    return {
      tokensTotal,
      tokensRemaining,
      tokensUsed: Math.max(0, tokensTotal - tokensRemaining),
      analysesRemaining: workspace.analyses_remaining,
      questionsRemaining: workspace.questions_remaining,
      comparisonsRemaining: workspace.comparisons_remaining,
      uploadsRemaining: workspace.uploads_remaining,
      canAnalyze: analyzeBlock === null,
      canAsk: askBlock === null,
      canCompare: compareBlock === null,
      canUpload: uploadBlock === null,
      analyzeBlock,
      askBlock,
      compareBlock,
      uploadBlock,
    };
  }, [workspace]);
}
