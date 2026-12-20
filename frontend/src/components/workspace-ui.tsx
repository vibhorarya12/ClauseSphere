"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { JsonObject, JsonValue } from "@/services/api/apiTypes";

export type Tone = "neutral" | "lime" | "review" | "alert";

export const REVIEW_TEXT = "text-[#8f5d12]";
export const BTN_ROW =
  "px-3.5 py-2 text-[0.82rem] disabled:pointer-events-none disabled:opacity-45";

export function humanize(key: string): string {
  const spaced = key.replace(/[_-]+/g, " ").trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key;
}

function isObject(value: JsonValue | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPrimitive(value: JsonValue): value is string | number | boolean | null {
  return value === null || typeof value !== "object";
}

/** Pretty date for ISO timestamps; falls back to the raw string. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/* Skeleton block for loading states. */
export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse bg-line/70 motion-reduce:animate-none ${className}`} />;
}

/* ====================================================================== */
/* Icons                                                                   */
/* ====================================================================== */

export type IconName =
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
  | "send"
  | "members"
  | "plus"
  | "chevron"
  | "trash"
  | "building"
  | "file"
  | "sparkle";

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
  members: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6" />
      <path d="M16 5.5a3 3 0 010 5M18 14.5c2 .7 3 2.6 3 5.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="M7 10l5 5 5-5" />,
  trash: (
    <>
      <path d="M4 7h16M10 3h4M6 7l1 13h10l1-13" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  building: (
    <>
      <path d="M4 21V4h10v17M14 9h6v12M2 21h20" />
      <path d="M8 8h2M8 12h2M8 16h2" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
    </>
  ),
  sparkle: <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />,
};

export function Icon({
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

export function Chip({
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
export function DocGlyph() {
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

export function Modal({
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

export function ViewHeading({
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

export function Quote({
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

export function EmptyState({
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

export function LimitNotice({ children }: { children: ReactNode }) {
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
export function Markdown({ text }: { text: string }) {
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

export function JsonBlock({ value, depth = 0 }: { value: JsonValue; depth?: number }) {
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

export function sourceLabel(obj: JsonObject | undefined, fallback: string): string {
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

export function EvidenceItem({ item }: { item: JsonValue }) {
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

export function Disclosure({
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

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-ink/20 border-t-ink motion-reduce:animate-none ${className}`}
    />
  );
}
export function ErrorNotice({
  error,
  onRetry,
}: {
  error: { message: string; retryable: boolean };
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

export function ResultSection({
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