import type { IconName } from "@/components/workspace-ui";

export type ViewId =
  | "overview"
  | "documents"
  | "assistant"
  | "analysis"
  | "comparison"
  | "members";

export const NAV: { id: ViewId; label: string; icon: IconName; description: string }[] = [
  {
    id: "overview",
    label: "Overview",
    icon: "overview",
    description: "Your organization at a glance.",
  },
  {
    id: "documents",
    label: "Documents",
    icon: "documents",
    description: "Contracts your team has uploaded.",
  },
  {
    id: "assistant",
    label: "AI Assistant",
    icon: "ask",
    description: "Ask questions about a contract and see the passages behind each answer.",
  },
  {
    id: "analysis",
    label: "Analysis",
    icon: "analysis",
    description: "Run specialist agents over one or more contracts.",
  },
  {
    id: "comparison",
    label: "Comparison",
    icon: "compare",
    description: "Compare clauses side by side across contracts.",
  },
  {
    id: "members",
    label: "Members",
    icon: "members",
    description: "Who can access this organization.",
  },
];

export function viewTitle(view: ViewId): string {
  return NAV.find((item) => item.id === view)?.label ?? "Dashboard";
}
