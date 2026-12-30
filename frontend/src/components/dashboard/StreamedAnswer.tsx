"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Markdown } from "@/components/workspace-ui";

const TICK_MS = 28;

/**
 * Reveals an answer progressively, like a chat model typing it out.
 * The backend returns the whole answer at once, so this is a display effect
 * only: it starts after the response has arrived.
 */
export function StreamedAnswer({
  text,
  render,
  onProgress,
  onDone,
}: {
  text: string;
  /** Renders the visible part of the text. Defaults to the shared Markdown renderer. */
  render?: (visible: string) => ReactNode;
  onProgress?: () => void;
  onDone: () => void;
}) {
  // Split into words and the whitespace between them so line breaks survive.
  const tokens = useMemo(() => text.match(/\s+|\S+/g) ?? [], [text]);
  const [shown, setShown] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const cbs = useRef({ onProgress, onDone });

  useEffect(() => {
    cbs.current = { onProgress, onDone };
  });

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || tokens.length === 0) {
      const id = window.setTimeout(() => cbs.current.onDone(), 0);
      return () => window.clearTimeout(id);
    }
    // Longer answers reveal faster, capped so nobody waits long.
    const words = tokens.length / 2;
    const duration = Math.min(Math.max(words * 40, 900), 6000);
    const step = Math.max(1, Math.ceil(tokens.length / (duration / TICK_MS)));
    let count = 0;
    const timer = window.setInterval(() => {
      count = Math.min(tokens.length, count + step);
      setShown(count);
      cbs.current.onProgress?.();
      if (count >= tokens.length) {
        window.clearInterval(timer);
        cbs.current.onDone();
      }
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [tokens]);

  const reduceDone = tokens.length === 0;
  const finished = skipped || reduceDone || shown >= tokens.length;
  const visible = skipped ? text : tokens.slice(0, shown).join("");

  return (
    <div>
      {shown === 0 && !skipped ? (
        <span aria-hidden className="inline-block h-4 w-2 animate-pulse bg-ink/70" />
      ) : (
        <div className={finished ? "" : "streaming-caret"}>
          {render ? render(visible) : <Markdown text={visible} />}
        </div>
      )}
      {!finished && (
        <button
          type="button"
          onClick={() => {
            setSkipped(true);
            cbs.current.onDone();
          }}
          className="mt-2 text-[0.74rem] text-quiet underline-offset-2 hover:text-ink hover:underline"
        >
          Skip animation
        </button>
      )}
    </div>
  );
}