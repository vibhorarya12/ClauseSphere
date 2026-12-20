"use client";

import {
  Chip,
  EvidenceItem,
  JsonBlock,
  Markdown,
  humanize,
  type Tone,
} from "@/components/workspace-ui";
import { COMPARISON_TOPICS } from "@/services/comparisonService";
import type { ComparisonFinding } from "@/services/apiTypes";

function topicLabel(topic: string): string {
  return COMPARISON_TOPICS.find((t) => t.id === topic)?.label ?? humanize(topic);
}

function statusTone(status: string): Tone {
  const s = status.toLowerCase();
  if (/(differ|mismatch|conflict|diverg|not[_ ]match|gap|missing)/.test(s)) return "review";
  if (/(match|same|align|consistent|equal)/.test(s)) return "lime";
  return "neutral";
}

export function FindingCard({ finding }: { finding: ComparisonFinding }) {
  const evidence = finding.evidence ?? [];
  const attributes = finding.attribute_comparisons ?? [];
  return (
    <article className="border border-line bg-paper">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
        <h4 className="font-serif text-[1.3rem] leading-none tracking-[-0.01em]">
          {topicLabel(finding.topic)}
        </h4>
        <Chip tone={statusTone(finding.status)}>{humanize(finding.status)}</Chip>
      </header>
      <div className="space-y-6 p-4 sm:p-5">
        <div>
          <p className="text-[0.74rem] font-semibold text-quiet">Summary</p>
          <div className="mt-1">
            <Markdown text={finding.summary || "No summary was returned."} />
          </div>
        </div>

        {attributes.length > 0 && (
          <div>
            <p className="mb-2 text-[0.74rem] font-semibold text-quiet">Attribute comparisons</p>
            <ul className="space-y-2">
              {attributes.map((item, index) => (
                <li key={index} className="border border-line bg-ivory p-3">
                  <JsonBlock value={item} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {evidence.length > 0 && (
          <div>
            <p className="mb-2 text-[0.74rem] font-semibold text-quiet">Evidence</p>
            <ul className="space-y-4">
              {evidence.map((item, index) => (
                <li key={index}>
                  <EvidenceItem item={item} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </article>
  );
}