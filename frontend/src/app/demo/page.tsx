"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { BrandMark } from "@/components/brand-mark";
import { StreamedAnswer } from "@/components/dashboard/StreamedAnswer";
import { SectionLabel } from "@/components/section-label";
import { useDemoAnalysis } from "@/hooks/demo/useDemoAnalysis";
import {
  useDemoChat,
  type ChatMessage,
  type ErrorChatMessage,
} from "@/hooks/demo/useDemoChat";
import { useDemoComparison } from "@/hooks/demo/useDemoComparison";
import { useDemoDocuments } from "@/hooks/demo/useDemoDocuments";
import { useDemoSession, type DemoSession } from "@/hooks/demo/useDemoSession";
import { useDemoUsage } from "@/hooks/demo/useDemoUsage";
import { useDemoWorkspace } from "@/hooks/demo/useDemoWorkspace";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  COMPARISON_TOPICS,
  DEFAULT_ANALYSIS_QUERY,
  DEMO_LIMITS,
  MAX_UPLOAD_BYTES,
  TOKEN_COSTS,
} from "@/services/demo/demoService";
import type {
  AgentResults,
  ChatSource,
  ComparisonFinding,
  ComparisonTopic,
  DemoDocumentSummary,
  DemoErrorInfo,
  DemoOpContext,
  DemoUsage,
  JsonObject,
  JsonValue,
  LiabilityClause,
} from "@/services/demo/demoTypes";

/* ====================================================================== */
/* Local types and constants                                               */
/* ====================================================================== */

type ViewId =
  | "overview"
  | "documents"
  | "analysis"
  | "compare"
  | "ask"
  | "usage";

type Tone = "neutral" | "lime" | "review" | "alert";
type MeterTone = "ok" | "low" | "empty";
type DocFilter = "all" | "sample" | "upload";

const LIMITS = DEMO_LIMITS;

const BANNER_TITLE = "You're exploring ClauseSphere in demo mode.";
const BANNER_BODY =
  "Your workspace contains sample agreements and limited AI usage. Your activity is temporary and won't be saved permanently.";

const REVIEW_TEXT = "text-[#8f5d12]";

const NUMBER = new Intl.NumberFormat("en-US");
const fmt = (n: number) => NUMBER.format(n);

const SUGGESTED_QUESTIONS = [
  "What are the payment deadlines?",
  "What are the payment obligations?",
  "What is the liability cap?",
  "What are the termination conditions?",
];

const FILTERS: { id: DocFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sample", label: "Sample documents" },
  { id: "upload", label: "Your uploads" },
];

const NAV: { id: ViewId; label: string; icon: IconName }[] = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "documents", label: "Documents", icon: "documents" },
  { id: "analysis", label: "AI Analysis", icon: "analysis" },
  { id: "compare", label: "Compare Agreements", icon: "compare" },
  { id: "ask", label: "Ask ClauseSphere", icon: "ask" },
];

/* ====================================================================== */
/* Helpers                                                                 */
/* ====================================================================== */

function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function meterTone(remaining: number, total: number): MeterTone {
  if (remaining <= 0) return "empty";
  if (remaining / total <= 0.25) return "low";
  return "ok";
}

function docFormat(doc: DemoDocumentSummary): string {
  const ext = doc.filename.split(".").pop()?.toUpperCase();
  return ext && ext.length <= 5 ? ext : "FILE";
}

function humanize(key: string): string {
  const spaced = key.replace(/[_-]+/g, " ").trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key;
}

function isObject(value: JsonValue | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPrimitive(value: JsonValue): value is string | number | boolean | null {
  return value === null || typeof value !== "object";
}

function topicLabel(topic: string): string {
  return COMPARISON_TOPICS.find((t) => t.id === topic)?.label ?? humanize(topic);
}

/* ====================================================================== */
/* Icons                                                                   */
/* ====================================================================== */

type IconName =
  | "overview"
  | "documents"
  | "analysis"
  | "compare"
  | "ask"
  | "usage"
  | "upload"
  | "exit"
  | "search"
  | "check"
  | "alert"
  | "clock"
  | "close"
  | "menu"
  | "arrow"
  | "info"
  | "send";

const ICONS: Record<IconName, ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </>
  ),
  documents: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 16h6" />
    </>
  ),
  analysis: (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="8" r="2" />
      <circle cx="12" cy="18" r="2" />
      <path d="M8 6.4l8 1.2M7 8l4 8M17 10l-4 6" />
    </>
  ),
  compare: (
    <>
      <rect x="3" y="4" width="8" height="16" />
      <rect x="13" y="4" width="8" height="16" />
      <path d="M6 9h2M6 13h2M16 9h2M16 13h2" />
    </>
  ),
  ask: (
    <>
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M8 9h8M8 12h5" />
    </>
  ),
  usage: (
    <>
      <path d="M4 20h16" />
      <path d="M7 20v-6M12 20V6M17 20v-9" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4M7 9l5-5 5 5" />
      <path d="M4 20h16" />
    </>
  ),
  exit: (
    <>
      <path d="M9 4H5v16h4" />
      <path d="M14 8l4 4-4 4M18 12H9" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.5-4.5" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  alert: (
    <>
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4M12 17v.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5M12 8v.5" />
    </>
  ),
  send: <path d="M4 20l16-8L4 4v6l10 2-10 2z" />,
};

function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {ICONS[name]}
    </svg>
  );
}

/* ====================================================================== */
/* Small shared UI                                                         */
/* ====================================================================== */

const CHIP_TONE: Record<Tone, string> = {
  neutral: "border-line text-quiet",
  lime: "border-ink/30 bg-lime/70 text-ink",
  review: `border-signal/60 ${REVIEW_TEXT}`,
  alert: "border-alert/60 text-alert",
};

function Chip({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[0.68rem] font-semibold leading-none ${CHIP_TONE[tone]}`}
    >
      {children}
    </span>
  );
}

const METER_FILL: Record<MeterTone, string> = {
  ok: "bg-ink",
  low: "bg-signal",
  empty: "bg-alert",
};

function Meter({
  label,
  value,
  max,
  fraction,
  tone,
}: {
  label: string;
  value: number;
  max: number;
  fraction: number;
  tone: MeterTone;
}) {
  const width = Math.min(1, Math.max(0, fraction)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-1.5 w-full bg-line"
    >
      <div
        className={`h-full transition-[width] duration-700 ease-out ${METER_FILL[tone]}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

function StatCard({
  label,
  remaining,
  total,
  note,
}: {
  label: string;
  remaining: number;
  total: number;
  note: string;
}) {
  return (
    <div className="border border-line bg-paper p-4">
      <p className="text-[0.78rem] font-medium text-quiet">{label}</p>
      <p className="mt-3 font-serif text-[2rem] leading-none tracking-[-0.02em]">
        {fmt(remaining)}
        <span className="ml-1.5 text-[1rem] text-quiet">/ {fmt(total)}</span>
      </p>
      <div className="mt-4">
        <Meter
          label={label}
          value={remaining}
          max={total}
          fraction={remaining / total}
          tone={meterTone(remaining, total)}
        />
      </div>
      <p className="mt-2 text-[0.72rem] text-quiet">{note}</p>
    </div>
  );
}

function DocGlyph() {
  return (
    <svg
      viewBox="0 0 40 52"
      fill="none"
      aria-hidden="true"
      className="h-[3.25rem] w-10 shrink-0 text-ink"
    >
      <path
        d="M1 1h26l12 12v38H1z"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="M27 1v12h12" stroke="currentColor" strokeWidth="1.2" />
      <rect x="7" y="20" width="26" height="2" fill="currentColor" opacity=".22" />
      <rect x="7" y="26" width="19" height="2" fill="currentColor" opacity=".22" />
      <rect x="7" y="33" width="24" height="6" fill="#c5e86c" />
      <rect x="7" y="43" width="14" height="2" fill="currentColor" opacity=".22" />
    </svg>
  );
}

function Modal({
  labelledBy,
  onClose,
  wide = false,
  children,
}: {
  labelledBy: string;
  onClose?: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!onClose) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/60 p-0 sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (onClose && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`max-h-[92dvh] w-full overflow-y-auto border border-ink bg-ivory p-6 outline-none sm:p-8 ${
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function ViewHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h2 className="font-serif text-[clamp(1.9rem,3.4vw,2.6rem)] font-normal leading-[1.02] tracking-[-0.03em]">
          {title}
        </h2>
        <p className="mt-3 text-[0.98rem] leading-relaxed text-quiet">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

function Quote({
  quote,
  source,
  dark = false,
}: {
  quote: string;
  source: string;
  dark?: boolean;
}) {
  return (
    <blockquote className="border-l-2 border-lime pl-4">
      <p className="font-serif text-[1rem] italic leading-snug">
        <span className={dark ? "mark mark-dark mark-static" : "mark mark-static"}>
          {quote}
        </span>
      </p>
      <footer
        className={`mt-2 font-mono text-[0.68rem] ${
          dark ? "text-quiet-dark" : "text-quiet"
        }`}
      >
        {source}
      </footer>
    </blockquote>
  );
}

function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="border border-dashed border-ink/30 px-6 py-12 text-center">
      <p className="font-serif text-[1.5rem] leading-tight tracking-[-0.01em]">
        {title}
      </p>
      <p className="mx-auto mt-2 max-w-md text-[0.9rem] leading-relaxed text-quiet">
        {body}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function LimitNotice({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-start gap-2.5 border border-signal/50 bg-signal/10 px-3.5 py-3 text-[0.85rem] leading-relaxed"
    >
      <Icon name="alert" className={`mt-0.5 h-4 w-4 ${REVIEW_TEXT}`} />
      <span>{children}</span>
    </p>
  );
}


/* ====================================================================== */
/* Sidebar                                                                 */
/* ====================================================================== */

function SidebarBody({
  view,
  onNav,
  onExit,
  onClose,
  tokensLeft,
  secondsLeft,
}: {
  view: ViewId;
  onNav: (view: ViewId) => void;
  onExit: () => void;
  onClose?: () => void;
  tokensLeft: number;
  secondsLeft: number;
}) {
  const usageActive = view === "usage";
  return (
    <div className="flex h-full flex-col px-4 py-5">
      <div className="flex items-start justify-between">
        <Link
          href="/"
          aria-label="ClauseSphere home"
          className="inline-flex items-center gap-2.5"
        >
          <BrandMark />
          <span className="font-serif text-[1.3rem] font-medium leading-none tracking-[-0.02em]">
            ClauseSphere
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="border border-lime/70 px-1.5 py-1 text-[0.62rem] font-semibold leading-none text-lime">
            DEMO
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="grid h-8 w-8 place-items-center border border-line-dark"
            >
              <Icon name="close" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-7 border-y border-line-dark py-4">
        <p className="text-[0.92rem] font-semibold">Guest Demo Workspace</p>
        <p className="mt-1 flex items-center gap-2 text-[0.76rem] text-quiet-dark">
          <span aria-hidden className="h-1.5 w-1.5 bg-lime" />
          Demo environment
        </p>
      </div>

      <nav aria-label="Workspace" className="mt-5 flex-1">
        <ul className="space-y-0.5">
          {NAV.map((item) => {
            const active = view === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onNav(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex w-full items-center gap-3 px-3 py-2.5 text-left text-[0.9rem] transition-colors ${
                    active
                      ? "bg-ink-2 font-semibold text-ivory"
                      : "text-quiet-dark hover:bg-ink-2/60 hover:text-ivory"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-0.5 bg-lime"
                    />
                  )}
                  <Icon name={item.icon} />
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-3 border-t border-line-dark pt-4">
        <button
          type="button"
          onClick={() => onNav("usage")}
          aria-current={usageActive ? "page" : undefined}
          className={`relative block w-full px-3 py-3 text-left transition-colors ${
            usageActive ? "bg-ink-2" : "hover:bg-ink-2/60"
          }`}
        >
          {usageActive && (
            <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-lime" />
          )}
          <span className="flex items-center gap-3 text-[0.9rem] font-medium">
            <Icon name="usage" />
            Usage &amp; Limits
          </span>
          <span className="mt-2.5 block h-1 w-full bg-line-dark">
            <span
              className={`block h-full transition-[width] duration-700 ${
                tokensLeft === 0 ? "bg-alert" : "bg-lime"
              }`}
              style={{ width: `${(tokensLeft / LIMITS.tokens) * 100}%` }}
            />
          </span>
          <span className="mt-1.5 flex justify-between font-mono text-[0.66rem] text-quiet-dark">
            <span>{fmt(tokensLeft)} tokens left</span>
          </span>
        </button>

        <p className="flex items-center justify-between px-3 text-[0.76rem] text-quiet-dark">
          <span className="flex items-center gap-2">
            <Icon name="clock" className="h-3.5 w-3.5" />
            Session expires in
          </span>
          <span className="font-mono tabular-nums text-ivory">
            {clock(secondsLeft)}
          </span>
        </p>

        <Link href="/auth" className="btn btn-lime w-full text-[0.86rem]">
          Create Personal Workspace
        </Link>

        <button
          type="button"
          onClick={onExit}
          className="flex w-full items-center justify-center gap-2 px-3 py-2 text-[0.84rem] text-quiet-dark transition-colors hover:text-lime"
        >
          <Icon name="exit" />
          Exit Demo
        </button>
      </div>
    </div>
  );
}


/* ====================================================================== */
/* Rendering helpers: Markdown, structured JSON, notices                   */
/* ====================================================================== */

function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let index = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      out.push(
        <strong key={index} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`")) {
      out.push(
        <code key={index} className="bg-ivory-deep px-1 font-mono text-[0.85em]">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      out.push(<em key={index}>{token.slice(1, -1)}</em>);
    }
    index += 1;
    last = match.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const LIST_LINE = /^\s*(?:[-*•]|\d+[.)])\s+/;

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

/** Small Markdown renderer for headings, lists, tables, bold and code. */
function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      blocks.push(
        <h4
          key={key++}
          className={`font-serif leading-tight tracking-[-0.01em] ${
            level <= 2 ? "mt-6 text-[1.55rem]" : "mt-5 text-[1.2rem]"
          } first:mt-0`}
        >
          {renderInline(heading[2])}
        </h4>,
      );
      i += 1;
      continue;
    }

    const boldOnly = /^\*\*(.+?)\*\*:?\s*$/.exec(line.trim());
    if (boldOnly) {
      blocks.push(
        <h4
          key={key++}
          className="mt-6 font-serif text-[1.3rem] leading-tight tracking-[-0.01em] first:mt-0"
        >
          {boldOnly[1]}
        </h4>,
      );
      i += 1;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push(<hr key={key++} className="my-5 border-line" />);
      i += 1;
      continue;
    }

    if (/^\s*\|/.test(line)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      const isRule = (row: string[]) => row.every((c) => /^:?-{2,}:?$/.test(c));
      const hasHeader = rows.length > 1 && isRule(rows[1]);
      const body = rows.filter((row, idx) => !isRule(row) && !(hasHeader && idx === 0));
      blocks.push(
        <div key={key++} className="my-4 overflow-x-auto">
          <table className="w-full min-w-[28rem] border-collapse text-left text-[0.86rem]">
            {hasHeader && (
              <thead>
                <tr>
                  {rows[0].map((cell, c) => (
                    <th key={c} className="border-b border-ink px-3 py-2 font-semibold">
                      {renderInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {body.map((row, r) => (
                <tr key={r} className="border-b border-line align-top">
                  {row.map((cell, c) => (
                    <td key={c} className="px-3 py-2">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (LIST_LINE.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && LIST_LINE.test(lines[i])) {
        items.push(lines[i].replace(LIST_LINE, ""));
        i += 1;
      }
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        <Tag
          key={key++}
          className={`my-3 space-y-1.5 pl-5 text-[0.94rem] leading-relaxed ${
            ordered ? "list-decimal" : "list-disc marker:text-quiet"
          }`}
        >
          {items.map((item, n) => (
            <li key={n}>{renderInline(item)}</li>
          ))}
        </Tag>,
      );
      continue;
    }

    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !LIST_LINE.test(lines[i]) &&
      !/^\s*\|/.test(lines[i])
    ) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={key++} className="my-3 text-[0.94rem] leading-relaxed first:mt-0">
        {renderInline(paragraph.join(" "))}
      </p>,
    );
  }

  return <div className="min-w-0 break-words">{blocks}</div>;
}

function JsonBlock({ value, depth = 0 }: { value: JsonValue; depth?: number }) {
  if (value === null) return <span className="text-quiet">Not provided</span>;
  if (typeof value === "string") {
    return <span className="whitespace-pre-wrap break-words">{value}</span>;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return <span>{String(value)}</span>;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-quiet">None</span>;
    if (value.every(isPrimitive)) {
      return (
        <ul className="list-disc space-y-1 pl-4 marker:text-quiet">
          {value.map((item, index) => (
            <li key={index}>{item === null ? "Not provided" : String(item)}</li>
          ))}
        </ul>
      );
    }
    return (
      <ul className="space-y-3">
        {value.map((item, index) => (
          <li key={index} className="border-l border-line pl-3">
            <JsonBlock value={item} depth={depth + 1} />
          </li>
        ))}
      </ul>
    );
  }
  const entries = Object.entries(value);
  if (entries.length === 0) return <span className="text-quiet">None</span>;
  return (
    <dl className="space-y-2">
      {entries.map(([key, entry]) => (
        <div key={key} className="grid gap-0.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-3">
          <dt className="text-[0.76rem] text-quiet">{humanize(key)}</dt>
          <dd className="min-w-0 text-[0.88rem] leading-relaxed">
            <JsonBlock value={entry} depth={depth + 1} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

const QUOTE_KEYS = [
  "quote",
  "text",
  "clause_text",
  "content",
  "evidence",
  "snippet",
  "excerpt",
];
const META_KEYS = [
  "filename",
  "document_id",
  "section",
  "page_number",
  "page",
  "chunk_index",
  "source_id",
];

function sourceLabel(obj: JsonObject | undefined, fallback: string): string {
  if (!obj) return fallback;
  const parts: string[] = [];
  const pick = (key: string): JsonValue | undefined => obj[key];
  const filename = pick("filename");
  if (typeof filename === "string") parts.push(filename);
  const section = pick("section");
  if (typeof section === "string" && section) parts.push(section);
  const page = pick("page_number") ?? pick("page");
  if (typeof page === "number" || typeof page === "string") parts.push(`Page ${page}`);
  const chunk = pick("chunk_index");
  if (typeof chunk === "number") parts.push(`Chunk ${chunk}`);
  return parts.length > 0 ? parts.join(" · ") : fallback;
}

function EvidenceItem({ item }: { item: JsonValue }) {
  if (!isObject(item)) return <JsonBlock value={item} />;
  const quoteKey = QUOTE_KEYS.find((key) => {
    const candidate = item[key];
    return typeof candidate === "string" && candidate.length > 0;
  });
  if (!quoteKey) return <JsonBlock value={item} />;
  const quote = item[quoteKey];
  if (typeof quote !== "string") return <JsonBlock value={item} />;

  const rest: JsonObject = {};
  for (const [key, entry] of Object.entries(item)) {
    if (key !== quoteKey && !META_KEYS.includes(key)) rest[key] = entry;
  }
  return (
    <div className="space-y-2">
      <Quote quote={quote} source={sourceLabel(item, "Source evidence")} />
      {Object.keys(rest).length > 0 && (
        <Disclosure label="More detail">
          <JsonBlock value={rest} />
        </Disclosure>
      )}
    </div>
  );
}

function Disclosure({
  label,
  children,
  defaultOpen = false,
}: {
  label: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group border border-line bg-ivory">
      <summary className="cursor-pointer select-none px-3 py-2 text-[0.78rem] font-semibold text-quiet transition-colors hover:text-ink">
        {label}
      </summary>
      <div className="border-t border-line px-3 py-3">{children}</div>
    </details>
  );
}

function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-ink/20 border-t-ink motion-reduce:animate-none ${className}`}
    />
  );
}

function Elapsed() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="font-mono tabular-nums">{clock(seconds)}</span>;
}

function ErrorNotice({
  error,
  onRetry,
}: {
  error: DemoErrorInfo | { message: string; retryable: boolean };
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-start gap-x-3 gap-y-2 border border-alert/50 bg-alert/5 px-3.5 py-3 text-[0.86rem] leading-relaxed text-alert"
    >
      <Icon name="alert" className="mt-0.5 h-4 w-4" />
      <span className="min-w-0 flex-1">{error.message}</span>
      {error.retryable && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="border border-alert/60 px-2.5 py-1 text-[0.78rem] font-semibold transition-colors hover:bg-alert hover:text-ivory"
        >
          Try again
        </button>
      )}
    </div>
  );
}

function ResultSection({
  title,
  chip,
  children,
}: {
  title: string;
  chip?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-line py-7 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
      <div>
        <h4 className="font-serif text-[1.3rem] leading-tight tracking-[-0.01em]">
          {title}
        </h4>
        {chip && <div className="mt-3">{chip}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const BTN_ROW = "px-3.5 py-2 text-[0.82rem] disabled:pointer-events-none disabled:opacity-45";

/* ====================================================================== */
/* Document pieces                                                         */
/* ====================================================================== */

function SourceBadge({ doc }: { doc: DemoDocumentSummary }) {
  return doc.is_upload ? <Chip tone="lime">Your upload</Chip> : <Chip>Sample document</Chip>;
}

function DocCard({
  doc,
  onDetails,
  onAnalyze,
  onAsk,
}: {
  doc: DemoDocumentSummary;
  onDetails: () => void;
  onAnalyze: () => void;
  onAsk: () => void;
}) {
  return (
    <article className="flex flex-col border border-line bg-paper p-5">
      <div className="flex items-start gap-4">
        <DocGlyph />
        <div className="min-w-0">
          <h3 className="font-serif text-[1.3rem] leading-[1.1] tracking-[-0.015em]">
            {doc.display_name}
          </h3>
          <p className="mt-1.5 truncate font-mono text-[0.7rem] text-quiet">{doc.filename}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <Chip>{docFormat(doc)}</Chip>
        <SourceBadge doc={doc} />
      </div>

      <dl className="mt-5 text-[0.8rem]">
        <dt className="text-quiet">Indexed passages</dt>
        <dd className="font-medium">{fmt(doc.chunk_count)}</dd>
      </dl>

      <p className="mt-4 flex items-center gap-2 text-[0.8rem]">
        <span aria-hidden className="h-1.5 w-1.5 bg-lime ring-1 ring-ink/40" />
        Ready for analysis
      </p>

      <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
        <button type="button" onClick={onDetails} className={`btn btn-ghost ${BTN_ROW}`}>
          Details
        </button>
        <button type="button" onClick={onAnalyze} className={`btn btn-ink ${BTN_ROW}`}>
          Analyze
        </button>
        <button type="button" onClick={onAsk} className={`btn btn-ghost ${BTN_ROW}`}>
          Ask
        </button>
      </div>
    </article>
  );
}

function DetailsDialog({
  doc,
  onClose,
  onAnalyze,
  onAsk,
}: {
  doc: DemoDocumentSummary;
  onClose: () => void;
  onAnalyze: () => void;
  onAsk: () => void;
}) {
  const titleId = useId();
  return (
    <Modal labelledBy={titleId} onClose={onClose} wide>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <DocGlyph />
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-serif text-[1.8rem] leading-[1.05] tracking-[-0.02em]"
            >
              {doc.display_name}
            </h2>
            <p className="mt-1.5 break-all font-mono text-[0.72rem] text-quiet">{doc.filename}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="grid h-9 w-9 shrink-0 place-items-center border border-line hover:border-ink"
        >
          <Icon name="close" />
        </button>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Chip>{docFormat(doc)}</Chip>
        <SourceBadge doc={doc} />
      </div>

      <dl className="mt-6 grid gap-x-6 gap-y-4 border-t border-line pt-5 text-[0.86rem] sm:grid-cols-2">
        <div>
          <dt className="text-quiet">Indexed passages</dt>
          <dd className="mt-0.5 font-medium">{fmt(doc.chunk_count)}</dd>
        </div>
        <div>
          <dt className="text-quiet">Origin</dt>
          <dd className="mt-0.5 font-medium">
            {doc.is_upload ? "Uploaded in this session" : "Included with the demo"}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-quiet">Document ID</dt>
          <dd className="mt-0.5 break-all font-mono text-[0.76rem]">{doc.document_id}</dd>
        </div>
      </dl>

      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={onAnalyze} className="btn btn-ink">
          Analyze this document
        </button>
        <button type="button" onClick={onAsk} className="btn btn-ghost">
          Ask about it
        </button>
      </div>
    </Modal>
  );
}

/* ====================================================================== */
/* Overview                                                                */
/* ====================================================================== */

function OverviewView({
  usage,
  docs,
  onGo,
  onDetails,
  onAnalyze,
  onAsk,
}: {
  usage: DemoUsage;
  docs: DemoDocumentSummary[];
  onGo: (view: ViewId) => void;
  onDetails: (id: string) => void;
  onAnalyze: (id: string) => void;
  onAsk: (id: string) => void;
}) {
  const quick: { label: string; hint: string; icon: IconName; view: ViewId }[] = [
    { label: "Analyze a Contract", hint: "Run the multi-agent analysis", icon: "analysis", view: "analysis" },
    { label: "Compare Agreements", hint: "Side-by-side clause comparison", icon: "compare", view: "compare" },
    { label: "Ask a Question", hint: "Evidence-backed answers", icon: "ask", view: "ask" },
    { label: "Upload a Document", hint: "PDF or DOCX, up to 5 MB", icon: "upload", view: "documents" },
  ];

  return (
    <div className="space-y-14">
      <section aria-labelledby="welcome-heading" className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2
            id="welcome-heading"
            className="font-serif text-[clamp(2.2rem,4.6vw,3.6rem)] font-normal leading-[0.98] tracking-[-0.035em]"
          >
            Welcome to your demo workspace.
          </h2>
        </div>
        <p className="text-[1rem] leading-relaxed text-quiet lg:col-span-4 lg:pt-3">
          Explore contract intelligence powered by evidence-backed AI analysis.
        </p>
      </section>

      <section aria-label="Usage summary">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            label="AI Tokens Remaining"
            remaining={usage.tokensRemaining}
            total={usage.tokensTotal}
            note={`${fmt(usage.tokensUsed)} tokens used`}
          />
          <StatCard
            label="Analyses Remaining"
            remaining={usage.analysesRemaining}
            total={LIMITS.analyses}
            note={`${Math.max(0, LIMITS.analyses - usage.analysesRemaining)} of ${LIMITS.analyses} used`}
          />
          <StatCard
            label="Questions Remaining"
            remaining={usage.questionsRemaining}
            total={LIMITS.questions}
            note={`${Math.max(0, LIMITS.questions - usage.questionsRemaining)} of ${LIMITS.questions} used`}
          />
          <StatCard
            label="Comparisons Remaining"
            remaining={usage.comparisonsRemaining}
            total={LIMITS.comparisons}
            note={`${Math.max(0, LIMITS.comparisons - usage.comparisonsRemaining)} of ${LIMITS.comparisons} used`}
          />
          <StatCard
            label="Uploads Remaining"
            remaining={usage.uploadsRemaining}
            total={LIMITS.uploads}
            note={`${Math.max(0, LIMITS.uploads - usage.uploadsRemaining)} of ${LIMITS.uploads} used`}
          />
        </div>
      </section>

      <section aria-labelledby="library-heading">
        <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
          <div>
            <SectionLabel>Document library</SectionLabel>
            <h3
              id="library-heading"
              className="mt-3 font-serif text-[1.7rem] leading-none tracking-[-0.02em]"
            >
              Agreements in your workspace
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onGo("documents")}
            className="nav-link hidden text-[0.86rem] font-medium sm:inline-block"
          >
            Open document library
          </button>
        </div>
        {docs.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No documents yet"
              body="Your workspace has no documents. Upload a PDF or DOCX file to get started."
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {docs.map((doc) => (
              <DocCard
                key={doc.document_id}
                doc={doc}
                onDetails={() => onDetails(doc.document_id)}
                onAnalyze={() => onAnalyze(doc.document_id)}
                onAsk={() => onAsk(doc.document_id)}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="quick-heading">
        <h3
          id="quick-heading"
          className="border-b border-ink pb-3 font-serif text-[1.7rem] leading-none tracking-[-0.02em]"
        >
          Quick actions
        </h3>
        <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
          {quick.map((action) => (
            <li key={action.label} className="bg-ivory">
              <button
                type="button"
                onClick={() => onGo(action.view)}
                className="group flex h-full w-full flex-col items-start gap-6 p-5 text-left transition-colors hover:bg-paper"
              >
                <span className="flex w-full items-center justify-between">
                  <Icon name={action.icon} className="h-5 w-5" />
                  <Icon
                    name="arrow"
                    className="h-4 w-4 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                  />
                </span>
                <span>
                  <span className="block text-[0.98rem] font-semibold">{action.label}</span>
                  <span className="mt-1 block text-[0.8rem] text-quiet">{action.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ====================================================================== */
/* Documents                                                               */
/* ====================================================================== */

function UploadDropzone({
  usage,
  uploading,
  onFile,
}: {
  usage: DemoUsage;
  uploading: boolean;
  onFile: (file: File) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const disabled = !usage.canUpload || uploading;

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  };

  if (uploading) {
    return (
      <div
        role="status"
        className="flex items-center gap-4 border border-ink bg-paper px-6 py-8"
      >
        <Spinner className="h-5 w-5" />
        <div>
          <p className="font-serif text-[1.3rem] leading-tight">Processing your document…</p>
          <p className="mt-1 text-[0.86rem] leading-relaxed text-quiet">
            The server is extracting, chunking and indexing your file. This can take a
            little while, so keep this page open.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`border border-dashed px-6 py-8 transition-colors ${
        disabled
          ? "border-line bg-ivory-deep"
          : dragging
            ? "border-ink bg-lime/40"
            : "border-ink/40 bg-paper"
      }`}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onChange}
      />
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center border border-ink">
            <Icon name="upload" className="h-5 w-5" />
          </span>
          <div>
            <p className="font-serif text-[1.35rem] leading-tight tracking-[-0.01em]">
              {disabled ? "Upload unavailable" : "Drop a PDF or DOCX here"}
            </p>
            <p className="mt-1 text-[0.84rem] leading-relaxed text-quiet">
              {usage.canUpload
                ? `Up to ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB. Your demo includes ${usage.uploadsRemaining} custom upload.`
                : usage.uploadBlock}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={disabled}
          className="btn btn-ink w-full disabled:pointer-events-none disabled:opacity-45 sm:w-auto"
        >
          Choose file
        </button>
      </div>
      <p className="mt-4 text-[0.74rem] text-quiet">
        Accepted: {ALLOWED_UPLOAD_EXTENSIONS.map((e) => e.toUpperCase()).join(", ")}. Files are
        processed by the ClauseSphere server and removed with your temporary session.
      </p>
    </div>
  );
}

function DocumentsView({
  docs,
  usage,
  uploading,
  feedback,
  onClearFeedback,
  onUpload,
  onDetails,
  onAnalyze,
  onAsk,
}: {
  docs: DemoDocumentSummary[];
  usage: DemoUsage;
  uploading: boolean;
  feedback: { ok: boolean; message: string } | null;
  onClearFeedback: () => void;
  onUpload: (file: File) => void;
  onDetails: (id: string) => void;
  onAnalyze: (id: string) => void;
  onAsk: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DocFilter>("all");
  const searchId = useId();

  const needle = query.trim().toLowerCase();
  const visible = docs.filter((doc) => {
    const matchesFilter =
      filter === "all" || (filter === "upload" ? doc.is_upload : !doc.is_upload);
    const matchesQuery =
      !needle ||
      doc.display_name.toLowerCase().includes(needle) ||
      doc.filename.toLowerCase().includes(needle);
    return matchesFilter && matchesQuery;
  });
  const hasUploads = docs.some((doc) => doc.is_upload);

  return (
    <div className="space-y-8">
      <ViewHeading
        title="Documents"
        description="Sample agreements are ready to analyze. You can add one custom PDF or DOCX file of up to 5 MB."
      />

      <UploadDropzone usage={usage} uploading={uploading} onFile={onUpload} />

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={`flex items-start gap-2.5 border px-3.5 py-3 text-[0.85rem] leading-relaxed ${
            feedback.ok
              ? "border-ink/30 bg-lime/40"
              : "border-alert/50 bg-alert/5 text-alert"
          }`}
        >
          <Icon name={feedback.ok ? "check" : "alert"} className="mt-0.5 h-4 w-4" />
          <span className="min-w-0 flex-1">{feedback.message}</span>
          <button type="button" onClick={onClearFeedback} aria-label="Dismiss message" className="shrink-0">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-80">
          <label htmlFor={searchId} className="sr-only">
            Search documents
          </label>
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-quiet"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or file"
            className="w-full border border-line bg-paper py-2.5 pl-9 pr-3 text-[0.9rem] outline-none transition-colors placeholder:text-quiet/70 focus:border-ink"
          />
        </div>
        <div role="group" aria-label="Filter documents" className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`border px-3 py-2 text-[0.8rem] font-medium transition-colors ${
                filter === item.id
                  ? "border-ink bg-ink text-ivory"
                  : "border-line bg-paper text-quiet hover:border-ink hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={filter === "upload" && !hasUploads ? "No uploads yet" : "No documents match"}
          body={
            filter === "upload" && !hasUploads
              ? "You have not uploaded a document yet. Use the upload area above to add one PDF or DOCX file."
              : "Try a different search term or clear the filter."
          }
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className={`btn btn-ghost ${BTN_ROW}`}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="border border-line bg-paper">
          <div
            aria-hidden
            className="hidden border-b border-line px-5 py-3 text-[0.72rem] font-semibold text-quiet md:grid md:grid-cols-[minmax(0,2.4fr)_4rem_5rem_minmax(0,1.2fr)_15rem] md:gap-4"
          >
            <span>Document</span>
            <span>Type</span>
            <span>Passages</span>
            <span>Source</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-line">
            {visible.map((doc) => (
              <li
                key={doc.document_id}
                className={`relative grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,2.4fr)_4rem_5rem_minmax(0,1.2fr)_15rem] md:items-center md:gap-4 ${
                  doc.is_upload ? "bg-ivory" : ""
                }`}
              >
                {doc.is_upload && (
                  <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-lime" />
                )}
                <div className="flex min-w-0 items-start gap-3">
                  <DocGlyph />
                  <div className="min-w-0">
                    <p className="font-serif text-[1.15rem] leading-tight tracking-[-0.01em]">
                      {doc.display_name}
                    </p>
                    <p className="mt-1 truncate font-mono text-[0.68rem] text-quiet">{doc.filename}</p>
                  </div>
                </div>
                <p className="text-[0.84rem]">
                  <span className="text-quiet md:hidden">Type: </span>
                  {docFormat(doc)}
                </p>
                <p className="text-[0.84rem]">
                  <span className="text-quiet md:hidden">Passages: </span>
                  {fmt(doc.chunk_count)}
                </p>
                <div>
                  <SourceBadge doc={doc} />
                </div>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <button type="button" onClick={() => onDetails(doc.document_id)} className={`btn btn-ghost ${BTN_ROW}`}>
                    Details
                  </button>
                  <button type="button" onClick={() => onAnalyze(doc.document_id)} className={`btn btn-ink ${BTN_ROW}`}>
                    Analyze
                  </button>
                  <button type="button" onClick={() => onAsk(doc.document_id)} className={`btn btn-ghost ${BTN_ROW}`}>
                    Ask
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ====================================================================== */
/* AI Analysis                                                             */
/* ====================================================================== */

function hasContent(value: JsonObject | null | undefined): value is JsonObject {
  return value !== null && value !== undefined && Object.keys(value).length > 0;
}

function PaymentAgentCard({ data }: { data: JsonObject }) {
  const amount = data.payment_amount;
  const sourceEntries = Object.entries(data).filter(([key]) => key.endsWith("_sources"));
  const verification = data.semantic_verification;
  const rest: JsonObject = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "payment_amount" || key === "semantic_verification" || key.endsWith("_sources")) {
      continue;
    }
    rest[key] = value;
  }
  const showAmount = amount !== undefined && amount !== null && amount !== "";

  return (
    <div className="space-y-6">
      {showAmount && (
        <div>
          <p className="text-[0.76rem] text-quiet">Payment amount</p>
          <div className="mt-1 font-serif text-[1.6rem] leading-tight tracking-[-0.015em]">
            <JsonBlock value={amount} />
          </div>
        </div>
      )}
      {Object.keys(rest).length > 0 && (
        <div>
          <p className="mb-2 text-[0.76rem] font-semibold text-quiet">Payment terms</p>
          <JsonBlock value={rest} />
        </div>
      )}
      {sourceEntries.map(([key, value]) => (
        <div key={key}>
          <p className="mb-2 text-[0.76rem] font-semibold text-quiet">
            {humanize(key.replace(/_sources$/, ""))} sources
          </p>
          {Array.isArray(value) && value.length > 0 ? (
            <ul className="space-y-4">
              {value.map((item, index) => (
                <li key={index}>
                  <EvidenceItem item={item} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.88rem] text-quiet">No supporting sources were returned.</p>
          )}
        </div>
      ))}
      {verification !== undefined && verification !== null && (
        <Disclosure label="Semantic verification">
          <JsonBlock value={verification} />
        </Disclosure>
      )}
    </div>
  );
}

function LiabilityClauseCard({ clause }: { clause: LiabilityClause }) {
  const hasAttributes = hasContent(clause.attributes);
  const hasSource = hasContent(clause.source);
  const verification = clause.semantic_verification;
  const hasVerification =
    verification !== undefined &&
    verification !== null &&
    !(Array.isArray(verification) && verification.length === 0) &&
    !(isObject(verification) && Object.keys(verification).length === 0);

  return (
    <article className="border border-line bg-paper p-4 sm:p-5">
      {clause.filename && (
        <p className="font-mono text-[0.68rem] text-quiet">{clause.filename}</p>
      )}
      {clause.claim && (
        <p className="mt-1.5 font-serif text-[1.2rem] leading-snug tracking-[-0.01em]">
          {clause.claim}
        </p>
      )}
      {clause.clause_text && (
        <div className="mt-4">
          <Quote
            quote={clause.clause_text}
            source={sourceLabel(clause.source, clause.filename ?? "Clause text")}
          />
        </div>
      )}
      {hasAttributes && clause.attributes && (
        <div className="mt-5">
          <p className="mb-2 text-[0.76rem] font-semibold text-quiet">Extracted attributes</p>
          <JsonBlock value={clause.attributes} />
        </div>
      )}
      {(hasSource || hasVerification) && (
        <div className="mt-5 space-y-2">
          {hasSource && clause.source && (
            <Disclosure label="Source information">
              <JsonBlock value={clause.source} />
            </Disclosure>
          )}
          {hasVerification && verification !== undefined && (
            <Disclosure label="Verification">
              <JsonBlock value={verification} />
            </Disclosure>
          )}
        </div>
      )}
    </article>
  );
}

function AnalysisResults({
  query,
  documentNames,
  finalResponse,
  agents,
}: {
  query: string;
  documentNames: string[];
  finalResponse: string;
  agents: AgentResults | null;
}) {
  const payment = hasContent(agents?.payment) ? agents?.payment ?? null : null;
  const liability = agents?.liability ?? null;
  const clauses = liability?.clauses ?? [];
  const hasLiability = clauses.length > 0 || (liability?.clause_count ?? 0) > 0;

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-3">
        <h3 className="font-serif text-[1.7rem] leading-none tracking-[-0.02em]">
          Analysis result
        </h3>
        <Chip tone="lime">Live result</Chip>
      </div>
      <dl className="mt-4 grid gap-3 text-[0.84rem] sm:grid-cols-2">
        <div>
          <dt className="text-quiet">Query</dt>
          <dd className="mt-0.5 font-medium">{query}</dd>
        </div>
        <div>
          <dt className="text-quiet">Documents analyzed</dt>
          <dd className="mt-0.5 font-medium">{documentNames.join(", ") || "Selected documents"}</dd>
        </div>
      </dl>

      <ResultSection title="Final Analysis" chip={<Chip>Summary</Chip>}>
        {finalResponse.trim() ? (
          <Markdown text={finalResponse} />
        ) : (
          <p className="text-[0.92rem] text-quiet">No final response was returned.</p>
        )}
      </ResultSection>

      {payment && (
        <ResultSection title="Payment Agent" chip={<Chip tone="review">Structured findings</Chip>}>
          <PaymentAgentCard data={payment} />
        </ResultSection>
      )}

      {hasLiability && liability && (
        <ResultSection
          title="Liability Agent"
          chip={
            <Chip tone="review">
              {liability.clause_count ?? clauses.length}{" "}
              {(liability.clause_count ?? clauses.length) === 1 ? "clause" : "clauses"}
            </Chip>
          }
        >
          {clauses.length > 0 ? (
            <div className="space-y-4">
              {clauses.map((clause, index) => (
                <LiabilityClauseCard
                  key={`${clause.document_id ?? "doc"}-${index}`}
                  clause={clause}
                />
              ))}
            </div>
          ) : (
            <p className="text-[0.9rem] text-quiet">
              The liability agent counted clauses but returned no clause text.
            </p>
          )}
        </ResultSection>
      )}

      {!payment && !hasLiability && (
        <ResultSection title="Agent findings">
          <p className="border-l-2 border-signal pl-3 text-[0.9rem] leading-relaxed text-quiet">
            No structured agent findings were returned for this query. The supervisor sends
            payment and liability questions to specialist agents. For general contract
            questions, use Ask ClauseSphere.
          </p>
        </ResultSection>
      )}
    </div>
  );
}

function AnalysisView({
  docs,
  usage,
  selectedIds,
  onSelection,
  query,
  onQuery,
  running,
  result,
  error,
  onRun,
  onRetry,
  onGo,
}: {
  docs: DemoDocumentSummary[];
  usage: DemoUsage;
  selectedIds: string[];
  onSelection: (ids: string[]) => void;
  query: string;
  onQuery: (value: string) => void;
  running: boolean;
  result: { query: string; documentIds: string[]; finalResponse: string; agents: AgentResults | null } | null;
  error: DemoErrorInfo | null;
  onRun: () => void;
  onRetry: () => void;
  onGo: (view: ViewId) => void;
}) {
  const queryId = useId();
  const trimmed = query.trim();
  const noDocs = docs.length === 0;

  let hint: string | null = null;
  if (noDocs) hint = "Your workspace has no documents to analyze.";
  else if (selectedIds.length === 0) hint = "Select at least one document.";
  else if (!trimmed) hint = "Enter an analysis query.";

  const canRun = usage.canAnalyze && !running && hint === null;

  const toggle = (id: string) =>
    onSelection(
      selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
    );

  const resultNames = result
    ? result.documentIds.map(
        (id) => docs.find((doc) => doc.document_id === id)?.display_name ?? "Removed document",
      )
    : [];

  return (
    <div className="space-y-8">
      <ViewHeading
        title="AI Analysis"
        description="Select documents and ask the ClauseSphere supervisor to analyze payment and liability terms. Results come from the live multi-agent workflow."
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <fieldset disabled={running}>
            <legend className="text-[0.8rem] font-semibold text-quiet">Documents to analyze</legend>
            {noDocs ? (
              <p className="mt-3 text-[0.88rem] text-quiet">No documents available.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {docs.map((doc) => {
                  const picked = selectedIds.includes(doc.document_id);
                  return (
                    <li key={doc.document_id}>
                      <label
                        className={`relative flex cursor-pointer items-start gap-3 border px-4 py-3 transition-colors ${
                          picked ? "border-ink bg-paper" : "border-line bg-paper hover:border-ink"
                        } ${running ? "opacity-60" : ""}`}
                      >
                        {picked && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-lime" />}
                        <input
                          type="checkbox"
                          checked={picked}
                          onChange={() => toggle(doc.document_id)}
                          className="mt-1 h-4 w-4 shrink-0 accent-[#151715]"
                        />
                        <span className="min-w-0">
                          <span className="block font-serif text-[1.1rem] leading-tight">{doc.display_name}</span>
                          <span className="mt-1 block truncate font-mono text-[0.68rem] text-quiet">{doc.filename}</span>
                          <span className="mt-1.5 flex flex-wrap gap-1.5">
                            <SourceBadge doc={doc} />
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>

          <div className="border border-line bg-paper p-4">
            <label htmlFor={queryId} className="text-[0.8rem] font-semibold text-quiet">
              Analysis query
            </label>
            <textarea
              id={queryId}
              rows={4}
              value={query}
              disabled={running}
              onChange={(event) => onQuery(event.target.value)}
              className="mt-2 w-full resize-y border border-line bg-ivory px-3 py-2.5 text-[0.92rem] leading-relaxed outline-none transition-colors focus:border-ink disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => onQuery(DEFAULT_ANALYSIS_QUERY)}
              disabled={running || query === DEFAULT_ANALYSIS_QUERY}
              className="nav-link mt-1 text-[0.76rem] font-medium disabled:opacity-40"
            >
              Use the suggested query
            </button>

            <div className="mt-4 border-t border-line pt-4 text-[0.86rem]">
              <p className="flex justify-between">
                <span>Analyses left</span>
                <span className="font-medium">
                  {usage.analysesRemaining} of {LIMITS.analyses}
                </span>
              </p>
              <p className="mt-1 flex justify-between">
                <span>Cost when it succeeds</span>
                <span className="font-mono text-[0.8rem]">{fmt(TOKEN_COSTS.analysis)} tokens</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onRun}
              disabled={!canRun}
              className="btn btn-ink mt-4 w-full disabled:pointer-events-none disabled:opacity-45"
            >
              {running ? "Running analysis…" : "Run analysis"}
            </button>

            {!usage.canAnalyze && !running && (
              <div className="mt-3">
                <LimitNotice>
                  {usage.analyzeBlock}{" "}
                  {usage.analysesRemaining <= 0 && (
                    <Link href="/auth" className="font-semibold underline underline-offset-2">
                      Create your workspace
                    </Link>
                  )}
                </LimitNotice>
              </div>
            )}
            {usage.canAnalyze && hint && !running && (
              <p className="mt-3 text-[0.78rem] text-quiet">{hint}</p>
            )}
            <p className="mt-3 text-[0.74rem] leading-relaxed text-quiet">
              Your allowance changes only after an analysis succeeds. A failed run costs nothing.
            </p>
          </div>
        </div>

        <div className="lg:col-span-8">
          {error && (
            <div className="mb-6">
              <ErrorNotice error={error} onRetry={onRetry} />
            </div>
          )}

          {running ? (
            <div role="status" className="border border-line bg-paper p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <Spinner className="h-5 w-5" />
                <div>
                  <p className="font-serif text-[1.4rem] leading-tight">Running contract analysis…</p>
                  <p className="mt-1 text-[0.86rem] text-quiet">
                    The supervisor is routing your query to specialist agents. This can take a
                    minute. Elapsed <Elapsed />
                  </p>
                </div>
              </div>
            </div>
          ) : result ? (
            <AnalysisResults
              query={result.query}
              documentNames={resultNames}
              finalResponse={result.finalResponse}
              agents={result.agents}
            />
          ) : (
            <EmptyState
              title="No analysis yet"
              body="Choose one or more documents, adjust the query if you like, and run the analysis. The final analysis and each agent's structured findings appear here."
              action={
                <button type="button" onClick={() => onGo("ask")} className="nav-link text-[0.86rem] font-medium">
                  Prefer a quick question? Open Ask ClauseSphere
                </button>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ====================================================================== */
/* Compare                                                                 */
/* ====================================================================== */

function statusTone(status: string): Tone {
  const s = status.toLowerCase();
  if (/(differ|mismatch|conflict|diverg|not[_ ]match|gap|missing)/.test(s)) return "review";
  if (/(match|same|align|consistent|equal)/.test(s)) return "lime";
  return "neutral";
}

function FindingCard({ finding }: { finding: ComparisonFinding }) {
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

function CompareView({
  docs,
  usage,
  running,
  result,
  error,
  onRun,
  onRetry,
}: {
  docs: DemoDocumentSummary[];
  usage: DemoUsage;
  running: boolean;
  result: {
    documentNames: [string, string];
    topics: ComparisonTopic[];
    findings: ComparisonFinding[];
  } | null;
  error: DemoErrorInfo | null;
  onRun: (
    a: { id: string; name: string },
    b: { id: string; name: string },
    topics: ComparisonTopic[],
  ) => void;
  onRetry: () => void;
}) {
  const [pickA, setPickA] = useState<string | null>(null);
  const [pickB, setPickB] = useState<string | null>(null);
  const [topics, setTopics] = useState<ComparisonTopic[]>(["payment_terms", "liability"]);
  const idA = useId();
  const idB = useId();

  const docA = docs.find((d) => d.document_id === pickA) ?? docs[0];
  const docB = docs.find((d) => d.document_id === pickB) ?? docs[1] ?? docs[0];
  const toggleTopic = (id: ComparisonTopic) =>
    setTopics((current) =>
      current.includes(id) ? current.filter((t) => t !== id) : [...current, id],
    );

  let hint: string | null = null;
  if (docs.length < 2) hint = "You need at least two documents to compare.";
  else if (docA?.document_id === docB?.document_id) hint = "Choose two different documents to compare.";
  else if (topics.length === 0) hint = "Select at least one comparison topic.";

  const canRun = usage.canCompare && !running && hint === null && Boolean(docA) && Boolean(docB);

  const grouped = useMemo(() => {
    if (!result) return [];
    const order = COMPARISON_TOPICS.map((t) => t.id as string);
    const topicsSeen = Array.from(new Set(result.findings.map((f) => f.topic)));
    topicsSeen.sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return topicsSeen.map((topic) => ({
      topic,
      findings: result.findings.filter((f) => f.topic === topic),
    }));
  }, [result]);

  const missingTopics = result
    ? result.topics.filter((t) => !result.findings.some((f) => f.topic === t))
    : [];

  const select = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
  ) => (
    <div>
      <label htmlFor={id} className="text-[0.8rem] font-semibold text-quiet">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={running || docs.length === 0}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full border border-line bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-ink disabled:opacity-60"
      >
        {docs.map((d) => (
          <option key={d.document_id} value={d.document_id}>
            {d.display_name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="space-y-8">
      <ViewHeading
        title="Compare Agreements"
        description="Select two documents and the topics to compare. Findings come from the live comparison service, with evidence from each document."
      />

      <div className="space-y-6 border border-line bg-paper p-5 sm:p-6">
        <div className="grid gap-5 md:grid-cols-2">
          {select(idA, "Document A", docA?.document_id ?? "", setPickA)}
          {select(idB, "Document B", docB?.document_id ?? "", setPickB)}
        </div>

        <fieldset disabled={running}>
          <legend className="text-[0.8rem] font-semibold text-quiet">Comparison topics</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {COMPARISON_TOPICS.map((topic) => {
              const on = topics.includes(topic.id);
              return (
                <label
                  key={topic.id}
                  className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-[0.84rem] transition-colors ${
                    on ? "border-ink bg-ink text-ivory" : "border-line bg-ivory hover:border-ink"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggleTopic(topic.id)}
                    className="sr-only"
                  />
                  {on && <Icon name="check" className="h-3.5 w-3.5" />}
                  {topic.label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.8rem] text-quiet">
            Uses {usage.comparisonsRemaining} of {LIMITS.comparisons} comparison and{" "}
            {fmt(TOKEN_COSTS.comparison)} tokens when it succeeds.
          </p>
          <button
            type="button"
            onClick={() =>
              docA &&
              docB &&
              onRun(
                { id: docA.document_id, name: docA.display_name },
                { id: docB.document_id, name: docB.display_name },
                topics,
              )
            }
            disabled={!canRun}
            className="btn btn-ink disabled:pointer-events-none disabled:opacity-45"
          >
            {running ? "Comparing…" : "Start comparison"}
          </button>
        </div>
      </div>

      {!usage.canCompare && !running && (
        <LimitNotice>
          {usage.compareBlock}{" "}
          {usage.comparisonsRemaining <= 0 && (
            <Link href="/auth" className="font-semibold underline underline-offset-2">
              Create your workspace
            </Link>
          )}
        </LimitNotice>
      )}
      {usage.canCompare && hint && !running && <p className="text-[0.82rem] text-quiet">{hint}</p>}
      {error && <ErrorNotice error={error} onRetry={onRetry} />}

      {running && (
        <div role="status" className="flex items-center gap-4 border border-line bg-paper px-5 py-5">
          <Spinner className="h-5 w-5" />
          <div>
            <p className="font-serif text-[1.3rem] leading-tight">Comparing the two documents…</p>
            <p className="mt-1 text-[0.84rem] text-quiet">
              This can take a minute. Elapsed <Elapsed />
            </p>
          </div>
        </div>
      )}

      {!running && result && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-3">
            <h3 className="font-serif text-[1.7rem] leading-none tracking-[-0.02em]">
              {result.documentNames[0]} and {result.documentNames[1]}
            </h3>
            <Chip tone="lime">Live result</Chip>
          </div>

          {grouped.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No findings returned"
                body="The comparison finished but returned no findings for the selected topics."
              />
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {grouped.map((group) => (
                <section key={group.topic} aria-label={topicLabel(group.topic)} className="space-y-4">
                  {group.findings.map((finding, index) => (
                    <FindingCard key={`${group.topic}-${index}`} finding={finding} />
                  ))}
                </section>
              ))}
            </div>
          )}

          {missingTopics.length > 0 && grouped.length > 0 && (
            <p className="mt-5 text-[0.84rem] text-quiet">
              No finding was returned for: {missingTopics.map(topicLabel).join(", ")}.
            </p>
          )}
        </div>
      )}

      {!running && !result && !error && (
        <EmptyState
          title="No comparison yet"
          body="Pick two documents and at least one topic, then start the comparison. Each finding shows a status, a summary, attribute differences and the evidence behind it."
        />
      )}
    </div>
  );
}

/* ====================================================================== */
/* Ask ClauseSphere                                                        */
/* ====================================================================== */

function SourceCard({ source, open }: { source: ChatSource; open: boolean }) {
  return (
    <details open={open} className="border border-line bg-ivory">
      <summary className="cursor-pointer select-none px-3 py-2.5 text-[0.82rem]">
        <span className="font-mono text-[0.7rem] text-quiet">[{source.source_id}]</span>{" "}
        <span className="font-semibold">{source.filename}</span>
        <span className="text-quiet">
          {" · "}
          {source.section ?? "Section not available"}
          {" · "}
          {source.page_number !== null ? `Page ${source.page_number}` : "Page n/a"}
        </span>
      </summary>
      <div className="space-y-3 border-t border-line px-3 py-3">
        <dl className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-[0.7rem] text-quiet">
          <div className="flex gap-1.5">
            <dt>Chunk</dt>
            <dd className="text-ink">{source.chunk_index}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>Relevance</dt>
            <dd className="text-ink">{source.relevance_score.toFixed(4)}</dd>
          </div>
        </dl>
        <p className="whitespace-pre-wrap border-l-2 border-lime pl-4 font-serif text-[0.98rem] italic leading-snug">
          {source.content}
        </p>
      </div>
    </details>
  );
}

/** Answers that already finished their typing animation (so revisiting the tab doesn't replay it). */
const REVEALED_ANSWERS = new WeakSet<object>();

function ChatEntry({
  message,
  onRetry,
}: {
  message: ChatMessage;
  onRetry: (id: string) => void;
}) {
  const [revealed, setRevealed] = useState(() => REVEALED_ANSWERS.has(message));
  if (message.role === "user") {
    return (
      <div>
        <p className="text-[0.74rem] font-semibold text-quiet">
          Your question <span className="font-normal">· {message.documentName}</span>
        </p>
        <p className="mt-1 border-l-2 border-ink pl-3 font-serif text-[1.2rem] leading-snug">
          {message.text}
        </p>
      </div>
    );
  }
  if (message.kind === "error") {
    const errorMessage: ErrorChatMessage = message;
    return (
      <ErrorNotice
        error={{ message: errorMessage.message, retryable: errorMessage.retryable }}
        onRetry={() => onRetry(errorMessage.id)}
      />
    );
  }
  const { response } = message;
  return (
    <article className="border border-line bg-paper">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <span className="text-[0.78rem] font-semibold">Response</span>
        <Chip>{message.documentName}</Chip>
      </header>
      <div className="space-y-6 p-4 sm:p-5">
        {revealed ? (
          <Markdown text={response.answer} />
        ) : (
          <StreamedAnswer
            text={response.answer}
            render={(visible) => <Markdown text={visible} />}
            onDone={() => {
              REVEALED_ANSWERS.add(message);
              setRevealed(true);
            }}
          />
        )}
        {!revealed ? null : response.sources.length > 0 ? (
          <div>
            <p className="text-[0.76rem] font-semibold text-quiet">Supporting evidence</p>
            <ul className="mt-3 space-y-2">
              {response.sources.map((source, index) => (
                <li key={`${source.source_id}-${source.chunk_index}`}>
                  <SourceCard source={source} open={index === 0} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-[0.84rem] text-quiet">No supporting passages were returned.</p>
        )}
      </div>
      <footer className="flex flex-wrap justify-between gap-2 border-t border-line bg-ivory px-4 py-2.5 font-mono text-[0.68rem] text-quiet">
        <span>{response.retrieval_count} passages retrieved</span>
        <span>{fmt(TOKEN_COSTS.chat)} tokens per answer</span>
      </footer>
    </article>
  );
}

function AskView({
  docs,
  usage,
  messages,
  asking,
  note,
  docId,
  onDoc,
  onSubmit,
  onRetry,
  onClearNote,
}: {
  docs: DemoDocumentSummary[];
  usage: DemoUsage;
  messages: ChatMessage[];
  asking: boolean;
  note: string | null;
  docId: string;
  onDoc: (id: string) => void;
  onSubmit: (question: string) => void;
  onRetry: (id: string) => void;
  onClearNote: () => void;
}) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const contextId = useId();
  const disabled = asking || !usage.canAsk || !docId;

  useEffect(() => {
    if (messages.length === 0) return;
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, asking]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (disabled || !draft.trim()) return;
    onSubmit(draft);
    setDraft("");
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="space-y-8">
      <ViewHeading
        title="Ask ClauseSphere"
        description="Ask about one document at a time. Every answer comes with the passages it was drawn from, so you can check the source."
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="border border-line bg-ivory-deep">
            <div
              role="log"
              aria-live="polite"
              aria-label="Conversation"
              className="max-h-[38rem] min-h-[18rem] space-y-6 overflow-y-auto p-4 sm:p-6"
            >
              {messages.length === 0 && (
                <div className="py-8 text-center">
                  <p className="font-serif text-[1.5rem] leading-tight tracking-[-0.01em]">
                    Ask about payment, liability or termination
                  </p>
                  <p className="mx-auto mt-2 max-w-md text-[0.88rem] leading-relaxed text-quiet">
                    Pick a suggested question or type your own. You have {usage.questionsRemaining} of{" "}
                    {LIMITS.questions} questions left.
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <ChatEntry key={message.id} message={message} onRetry={onRetry} />
              ))}

              {asking && (
                <p role="status" className="flex items-center gap-3 text-[0.86rem] text-quiet">
                  <Spinner />
                  Retrieving passages and writing an answer…
                </p>
              )}
              <div ref={endRef} />
            </div>

            <form onSubmit={submit} className="border-t border-line bg-paper p-3 sm:p-4">
              {!usage.canAsk && !asking && (
                <div className="mb-3">
                  <LimitNotice>
                    {usage.askBlock}{" "}
                    {usage.questionsRemaining <= 0 && (
                      <Link href="/auth" className="font-semibold underline underline-offset-2">
                        Create your workspace
                      </Link>
                    )}
                  </LimitNotice>
                </div>
              )}
              {note && (
                <p
                  role="status"
                  className="mb-3 flex items-start gap-2 border border-line bg-ivory px-3 py-2 text-[0.82rem]"
                >
                  <span className="flex-1">{note}</span>
                  <button type="button" onClick={onClearNote} aria-label="Dismiss note">
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                </p>
              )}
              <label htmlFor={inputId} className="sr-only">
                Ask a question about the selected document
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  id={inputId}
                  rows={2}
                  value={draft}
                  disabled={disabled}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Ask about a clause, for example: What is the liability cap?"
                  className="min-h-[3.25rem] flex-1 resize-none border border-line bg-ivory px-3 py-2.5 text-[0.92rem] outline-none transition-colors placeholder:text-quiet/70 focus:border-ink disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={disabled || !draft.trim()}
                  aria-label="Send question"
                  className="btn btn-ink h-[3.25rem] px-4 disabled:pointer-events-none disabled:opacity-45"
                >
                  <Icon name="send" className="h-4 w-4" />
                  <span className="ml-2 hidden sm:inline">Send</span>
                </button>
              </div>
              <p className="mt-2 text-[0.72rem] text-quiet">
                Enter to send, Shift+Enter for a new line. Each answer uses one question and{" "}
                {fmt(TOKEN_COSTS.chat)} tokens.
              </p>
            </form>
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div>
            <label htmlFor={contextId} className="text-[0.8rem] font-semibold text-quiet">
              Document context
            </label>
            <select
              id={contextId}
              value={docId}
              disabled={docs.length === 0}
              onChange={(event) => onDoc(event.target.value)}
              className="mt-2 w-full border border-line bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-ink disabled:opacity-60"
            >
              {docs.map((d) => (
                <option key={d.document_id} value={d.document_id}>
                  {d.display_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-[0.8rem] font-semibold text-quiet">Suggested questions</p>
            <ul className="mt-3 space-y-2">
              {SUGGESTED_QUESTIONS.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSubmit(question)}
                    className="group flex w-full items-start justify-between gap-3 border border-line bg-paper px-3.5 py-3 text-left text-[0.88rem] leading-snug transition-colors hover:border-ink disabled:pointer-events-none disabled:opacity-50"
                  >
                    <span>{question}</span>
                    <Icon
                      name="arrow"
                      className="mt-0.5 h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-line bg-paper p-4 text-[0.84rem]">
            <p className="flex justify-between">
              <span className="text-quiet">Questions left</span>
              <span className="font-medium">
                {usage.questionsRemaining} of {LIMITS.questions}
              </span>
            </p>
            <div className="mt-2">
              <Meter
                label="Questions used"
                value={Math.max(0, LIMITS.questions - usage.questionsRemaining)}
                max={LIMITS.questions}
                fraction={Math.max(0, LIMITS.questions - usage.questionsRemaining) / LIMITS.questions}
                tone={meterTone(usage.questionsRemaining, LIMITS.questions)}
              />
            </div>
            <p className="mt-3 flex justify-between">
              <span className="text-quiet">Tokens left</span>
              <span className="font-mono text-[0.8rem]">{fmt(usage.tokensRemaining)}</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ====================================================================== */
/* Usage & Limits                                                          */
/* ====================================================================== */

function UsageView({
  usage,
  secondsLeft,
  expiresAt,
}: {
  usage: DemoUsage;
  secondsLeft: number | null;
  expiresAt: string | null;
}) {
  const limits: { label: string; remaining: number; max: number; unit: string }[] = [
    { label: "Analyses", remaining: usage.analysesRemaining, max: LIMITS.analyses, unit: "remaining" },
    { label: "Follow-up questions", remaining: usage.questionsRemaining, max: LIMITS.questions, unit: "remaining" },
    { label: "Comparisons", remaining: usage.comparisonsRemaining, max: LIMITS.comparisons, unit: "remaining" },
    { label: "Uploads", remaining: usage.uploadsRemaining, max: LIMITS.uploads, unit: "remaining" },
  ];
  const reached = limits.filter((l) => l.remaining <= 0).map((l) => l.label.toLowerCase());
  const tokenTone = meterTone(usage.tokensRemaining, usage.tokensTotal);
  const expiryText = expiresAt
    ? new Date(expiresAt.match(/(?:Z|[+-]\d{2}:?\d{2})$/i) ? expiresAt : `${expiresAt}Z`).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Unknown";

  return (
    <div className="space-y-10">
      <ViewHeading
        title="Usage & Limits"
        description="These numbers come straight from your demo workspace on the server, so they match what the rest of the app can do."
      />

      {(reached.length > 0 || usage.tokensRemaining <= 0) && (
        <LimitNotice>
          Demo limit reached for {usage.tokensRemaining <= 0 ? "AI tokens" : reached.join(", ")}.{" "}
          <Link href="/auth" className="font-semibold underline underline-offset-2">
            Create your workspace
          </Link>{" "}
          for a larger allowance.
        </LimitNotice>
      )}

      <section aria-labelledby="token-heading" className="on-dark bg-ink p-6 text-ivory sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h3 id="token-heading" className="text-[0.8rem] font-semibold text-quiet-dark">
              AI Token Budget
            </h3>
            <p className="mt-3 font-serif text-[clamp(3rem,7vw,4.8rem)] leading-none tracking-[-0.035em]">
              {fmt(usage.tokensRemaining)}
              <span className="ml-2 text-[1.2rem] text-quiet-dark">remaining</span>
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-10 gap-y-2 text-[0.86rem]">
            <dt className="text-quiet-dark">Total</dt>
            <dd className="text-right font-mono">{fmt(usage.tokensTotal)}</dd>
            <dt className="text-quiet-dark">Consumed</dt>
            <dd className="text-right font-mono">{fmt(usage.tokensUsed)}</dd>
            <dt className="text-quiet-dark">Remaining</dt>
            <dd className="text-right font-mono text-lime">{fmt(usage.tokensRemaining)}</dd>
          </dl>
        </div>
        <div
          role="progressbar"
          aria-label="AI tokens consumed"
          aria-valuemin={0}
          aria-valuemax={usage.tokensTotal}
          aria-valuenow={usage.tokensUsed}
          className="mt-8 h-2 w-full bg-line-dark"
        >
          <div
            className={`h-full transition-[width] duration-700 ${
              tokenTone === "empty" ? "bg-alert" : tokenTone === "low" ? "bg-signal" : "bg-lime"
            }`}
            style={{ width: `${Math.min(100, (usage.tokensUsed / usage.tokensTotal) * 100)}%` }}
          />
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        <section aria-labelledby="ops-heading" className="lg:col-span-7">
          <h3
            id="ops-heading"
            className="border-b border-ink pb-3 font-serif text-[1.5rem] leading-none tracking-[-0.02em]"
          >
            Operation allowances
          </h3>
          <ul className="divide-y divide-line">
            {limits.map((item) => {
              const used = Math.max(0, item.max - item.remaining);
              return (
                <li key={item.label} className="py-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[0.95rem] font-semibold">{item.label}</span>
                    <span className="text-[0.86rem] text-quiet">
                      {item.remaining} of {item.max} {item.unit}
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <Meter
                      label={`${item.label} used`}
                      value={used}
                      max={item.max}
                      fraction={used / item.max}
                      tone={meterTone(item.remaining, item.max)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <h3 className="mt-10 border-b border-ink pb-3 font-serif text-[1.5rem] leading-none tracking-[-0.02em]">
            Token cost per operation
          </h3>
          <dl className="divide-y divide-line text-[0.9rem]">
            {[
              ["Analysis", TOKEN_COSTS.analysis],
              ["Follow-up question", TOKEN_COSTS.chat],
              ["Comparison", TOKEN_COSTS.comparison],
            ].map(([label, cost]) => (
              <div key={label} className="flex justify-between py-3">
                <dt className="text-quiet">{label}</dt>
                <dd className="font-mono text-[0.82rem]">{fmt(Number(cost))} tokens</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[0.78rem] text-quiet">
            Tokens are charged only when an operation succeeds.
          </p>
        </section>

        <section aria-labelledby="session-heading" className="lg:col-span-5">
          <h3
            id="session-heading"
            className="border-b border-ink pb-3 font-serif text-[1.5rem] leading-none tracking-[-0.02em]"
          >
            Session information
          </h3>
          <dl className="divide-y divide-line text-[0.9rem]">
            <div className="flex justify-between py-3">
              <dt className="text-quiet">Session type</dt>
              <dd className="font-medium">Guest session</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-quiet">Status</dt>
              <dd className="flex items-center gap-2 font-medium">
                <span aria-hidden className="h-1.5 w-1.5 bg-lime ring-1 ring-ink/40" />
                Active
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-quiet">Expires in</dt>
              <dd className="font-mono tabular-nums">
                {secondsLeft === null ? "--:--" : clock(secondsLeft)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-quiet">Expires at</dt>
              <dd className="font-mono tabular-nums">{expiryText}</dd>
            </div>
          </dl>
          <p className="mt-4 border-l-2 border-ink pl-3 text-[0.84rem] leading-relaxed text-quiet">
            This is a temporary workspace. Your activity is not saved permanently and ends when
            the session expires.
          </p>
        </section>
      </div>
    </div>
  );
}

/* ====================================================================== */
/* Session screens                                                         */
/* ====================================================================== */

function SessionScreen({
  title,
  body,
  loading = false,
  children,
}: {
  title: string;
  body: string;
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <main className="grid min-h-dvh flex-1 place-items-center bg-ivory px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/" aria-label="ClauseSphere home" className="inline-flex items-center gap-2.5">
          <BrandMark />
          <span className="font-serif text-[1.3rem] font-medium leading-none tracking-[-0.02em]">
            ClauseSphere
          </span>
        </Link>
        <div
          role={loading ? "status" : undefined}
          className="mt-8 border border-ink bg-paper p-6 sm:p-8"
        >
          {loading && <Spinner className="mb-5 h-5 w-5" />}
          <h1 className="font-serif text-[1.9rem] leading-[1.05] tracking-[-0.025em]">{title}</h1>
          <p className="mt-3 text-[0.94rem] leading-relaxed text-quiet">{body}</p>
          {children && <div className="mt-7 flex flex-col gap-3 sm:flex-row">{children}</div>}
        </div>
      </div>
    </main>
  );
}

/* ====================================================================== */
/* Workspace shell                                                         */
/* ====================================================================== */

function WorkspaceShell({ session }: { session: DemoSession }) {
  const router = useRouter();
  const { recover, secondsLeft, expiresAt } = session;
  const { workspace, loading, error, refreshWorkspace, refreshDocuments, reload } =
    useDemoWorkspace(recover);
  const usage = useDemoUsage(workspace);

  const context = useMemo<DemoOpContext>(
    () => ({ usage, refreshWorkspace, refreshDocuments, onUnauthorized: recover }),
    [usage, refreshWorkspace, refreshDocuments, recover],
  );

  const documentsState = useDemoDocuments(context);
  const analysis = useDemoAnalysis(context);
  const chat = useDemoChat(context);
  const comparison = useDemoComparison(context);

  const [view, setView] = useState<ViewId>("overview");
  const [navOpen, setNavOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [analysisSelection, setAnalysisSelection] = useState<string[] | null>(null);
  const [analysisQuery, setAnalysisQuery] = useState(DEFAULT_ANALYSIS_QUERY);
  const [chatDocId, setChatDocId] = useState<string | null>(null);
  const exitTitleId = useId();

  const docs = useMemo(() => workspace?.documents ?? [], [workspace]);
  const docIds = docs.map((d) => d.document_id);
  const selectedIds =
    analysisSelection === null
      ? docIds
      : analysisSelection.filter((id) => docIds.includes(id));
  const chatDoc = docs.find((d) => d.document_id === chatDocId) ?? docs[0] ?? null;
  const detailsDoc = docs.find((d) => d.document_id === detailsId) ?? null;

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const go = useCallback((next: ViewId) => {
    setView(next);
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const openAnalysis = (id: string) => {
    setAnalysisSelection([id]);
    setDetailsId(null);
    go("analysis");
  };

  const openAsk = (id: string) => {
    setChatDocId(id);
    setDetailsId(null);
    go("ask");
  };

  const handleUpload = async (file: File) => {
    await documentsState.upload(file);
  };

  if (!workspace) {
    if (loading) {
      return (
        <SessionScreen
          loading
          title="Loading your workspace"
          body="Fetching your sample documents and remaining demo allowance."
        />
      );
    }
    return (
      <SessionScreen
        title="We couldn't load your workspace"
        body={error?.message ?? "Something went wrong while loading your demo workspace."}
      >
        <button type="button" onClick={reload} className="btn btn-ink">
          Try again
        </button>
        <Link href="/" className="btn btn-ghost">
          Back to home
        </Link>
      </SessionScreen>
    );
  }

  const sidebarProps = {
    view,
    onNav: go,
    onExit: () => {
      setNavOpen(false);
      setConfirmExit(true);
    },
    tokensLeft: usage.tokensRemaining,
    secondsLeft: secondsLeft ?? 0,
  };
  const timeText = secondsLeft === null ? "--:--" : clock(secondsLeft);
  const timeTone = secondsLeft !== null && secondsLeft <= 300 ? REVIEW_TEXT : "text-ink";

  return (
    <div className="min-h-dvh flex-1 bg-ivory lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>

      <aside
        aria-label="Demo navigation"
        className="on-dark hidden bg-ink text-ivory lg:sticky lg:top-0 lg:block lg:h-dvh"
      >
        <SidebarBody {...sidebarProps} />
      </aside>

      <div className="min-w-0">
        <div className="on-dark sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line-dark bg-ink px-4 text-ivory lg:hidden">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            aria-expanded={navOpen}
            className="grid h-9 w-9 place-items-center border border-line-dark"
          >
            <Icon name="menu" />
          </button>
          <span className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-serif text-[1.1rem] leading-none">ClauseSphere</span>
            <span className="border border-lime/70 px-1.5 py-1 text-[0.6rem] font-semibold leading-none text-lime">
              DEMO
            </span>
          </span>
          <span className="font-mono text-[0.78rem] tabular-nums">{timeText}</span>
        </div>

        {navOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setNavOpen(false)}
              className="absolute inset-0 bg-ink/60"
            />
            <div className="on-dark absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-ink text-ivory">
              <SidebarBody {...sidebarProps} onClose={() => setNavOpen(false)} />
            </div>
          </div>
        )}

        <main
          id="workspace-main"
          className="mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8 lg:px-12 lg:pt-10"
        >
          <header className="border-b border-line pb-8">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-2 text-[0.8rem] text-quiet">
                <li>Workspace</li>
                <li aria-hidden>/</li>
                <li aria-current="page" className="font-medium text-ink">
                  Demo
                </li>
              </ol>
            </nav>
            <div className="mt-5 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl">
                <h1 className="font-serif text-[clamp(2.2rem,4.4vw,3.4rem)] font-normal leading-[0.98] tracking-[-0.035em]">
                  Contract Intelligence Workspace
                </h1>
                <p className="mt-4 text-[1rem] leading-relaxed text-quiet">
                  Explore how ClauseSphere understands, compares, and evaluates contractual
                  agreements.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 border border-ink/30 bg-lime/50 px-3 py-2 text-[0.8rem] font-semibold">
                  <span aria-hidden className="h-1.5 w-1.5 bg-ink" />
                  Guest session
                </span>
                <span className="inline-flex items-center gap-2 border border-line bg-paper px-3 py-2 text-[0.8rem]">
                  <Icon name="clock" className="h-3.5 w-3.5" />
                  <span className="text-quiet">Time remaining</span>
                  <span className={`font-mono tabular-nums ${timeTone}`}>{timeText}</span>
                </span>
              </div>
            </div>
          </header>

          <div className="mt-6 flex items-start gap-3 border border-line bg-ivory-deep px-4 py-3.5">
            <Icon name="info" className="mt-0.5 h-4 w-4" />
            <div className="min-w-0 text-[0.86rem] leading-relaxed">
              <p className="font-semibold">{BANNER_TITLE}</p>
              <p className="mt-0.5 text-quiet">{BANNER_BODY}</p>
              <Link href="/auth" className="nav-link mt-1.5 inline-block text-[0.82rem] font-semibold">
                Create your workspace
              </Link>
            </div>
          </div>

          <div className="mt-12">
            {view === "overview" && (
              <OverviewView
                usage={usage}
                docs={docs}
                onGo={go}
                onDetails={setDetailsId}
                onAnalyze={openAnalysis}
                onAsk={openAsk}
              />
            )}
            {view === "documents" && (
              <DocumentsView
                docs={docs}
                usage={usage}
                uploading={documentsState.uploading}
                feedback={documentsState.feedback}
                onClearFeedback={documentsState.clearFeedback}
                onUpload={handleUpload}
                onDetails={setDetailsId}
                onAnalyze={openAnalysis}
                onAsk={openAsk}
              />
            )}
            {view === "analysis" && (
              <AnalysisView
                docs={docs}
                usage={usage}
                selectedIds={selectedIds}
                onSelection={setAnalysisSelection}
                query={analysisQuery}
                onQuery={setAnalysisQuery}
                running={analysis.running}
                result={
                  analysis.result
                    ? {
                        query: analysis.result.query,
                        documentIds: analysis.result.documentIds,
                        finalResponse: analysis.result.response.final_response,
                        agents: analysis.result.response.agent_results,
                      }
                    : null
                }
                error={analysis.error}
                onRun={() => void analysis.run(analysisQuery.trim(), selectedIds)}
                onRetry={analysis.retry}
                onGo={go}
              />
            )}
            {view === "compare" && (
              <CompareView
                docs={docs}
                usage={usage}
                running={comparison.running}
                result={
                  comparison.result
                    ? {
                        documentNames: comparison.result.documentNames,
                        topics: comparison.result.topics,
                        findings: comparison.result.response.findings ?? [],
                      }
                    : null
                }
                error={comparison.error}
                onRun={(a, b, topics) => void comparison.compare([a, b], topics)}
                onRetry={comparison.retry}
              />
            )}
            {view === "ask" && (
              <AskView
                docs={docs}
                usage={usage}
                messages={chat.messages}
                asking={chat.asking}
                note={chat.note}
                docId={chatDoc?.document_id ?? ""}
                onDoc={setChatDocId}
                onSubmit={(question) => {
                  if (chatDoc) void chat.ask(question, chatDoc.document_id, chatDoc.display_name);
                }}
                onRetry={chat.retry}
                onClearNote={chat.clearNote}
              />
            )}
            {view === "usage" && (
              <UsageView usage={usage} secondsLeft={secondsLeft} expiresAt={expiresAt} />
            )}
          </div>
        </main>
      </div>

      {detailsDoc && (
        <DetailsDialog
          doc={detailsDoc}
          onClose={() => setDetailsId(null)}
          onAnalyze={() => openAnalysis(detailsDoc.document_id)}
          onAsk={() => openAsk(detailsDoc.document_id)}
        />
      )}

      {confirmExit && (
        <Modal labelledBy={exitTitleId} onClose={() => setConfirmExit(false)}>
          <h2 id={exitTitleId} className="font-serif text-[1.8rem] leading-tight tracking-[-0.02em]">
            Exit the demo?
          </h2>
          <p className="mt-3 text-[0.94rem] leading-relaxed text-quiet">
            Your demo activity is temporary and will not be saved. You can come back to the demo
            while your session is still active.
          </p>
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setConfirmExit(false)} className="btn btn-ghost">
              Stay in demo
            </button>
            <button type="button" onClick={() => router.push("/")} className="btn btn-ink">
              Exit demo
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ====================================================================== */
/* Page                                                                    */
/* ====================================================================== */

export default function DemoPage() {
  const session = useDemoSession();

  if (session.status === "initializing") {
    return (
      <SessionScreen
        loading
        title="Starting your demo workspace"
        body="Setting up a guest session. No account is needed."
      />
    );
  }

  if (session.status === "error") {
    return (
      <SessionScreen
        title="We couldn't start your demo"
        body={session.error ?? "Something went wrong while starting your demo session."}
      >
        <button type="button" onClick={session.retry} className="btn btn-ink">
          Try again
        </button>
        <button type="button" onClick={session.restart} className="btn btn-ghost">
          Start a new session
        </button>
      </SessionScreen>
    );
  }

  if (session.status === "expired") {
    return (
      <SessionScreen
        title="Your demo session has expired"
        body="Guest sessions are temporary and the work in them is not saved. Start a new demo session with fresh sample data, or create a personal workspace to keep your work."
      >
        <button type="button" onClick={session.restart} className="btn btn-ink">
          Start a new demo session
        </button>
        <Link href="/auth" className="btn btn-ghost">
          Create your workspace
        </Link>
      </SessionScreen>
    );
  }

  return <WorkspaceShell key={session.generation} session={session} />;
}