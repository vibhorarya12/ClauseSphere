"use client";

import { useEffect } from "react";

/**
 * Makes in-page anchors (href="#platform" and the like) scroll to their
 * section without adding "#platform" to the address bar or the history stack.
 * Mount once on a page; it handles every anchor on it, including the nav.
 */
export function InPageScroll() {
  useEffect(() => {
    // Opened with a hash already (old link or bookmark): drop it from the URL.
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;

      const id = decodeURIComponent(anchor.getAttribute("href")?.slice(1) ?? "");
      event.preventDefault();

      if (id === "" || id === "top") {
        window.scrollTo({ top: 0 });
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;

      // CSS handles smooth scrolling (and reduced motion) plus the sticky-nav offset.
      target.scrollIntoView({ block: "start" });
      // Keep keyboard and screen-reader users in sync with where the page jumped.
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
