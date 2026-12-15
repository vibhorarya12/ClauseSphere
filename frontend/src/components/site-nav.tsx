"use client";

import { useEffect, useState } from "react";
import { Wordmark } from "./brand-mark";

const LINKS = [
  { href: "#platform", label: "Platform" },
  { href: "#capabilities", label: "Capabilities" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#about", label: "About" },
] as const;

export function SiteNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Wordmark />

        <nav aria-label="Primary" className="hidden items-center gap-5 md:flex lg:gap-9">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="nav-link text-[0.9rem] font-medium text-ink/75 transition-colors hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a href="#platform" className="btn btn-ink hidden md:inline-flex">
            Explore ClauseSphere
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
            className="flex h-10 w-10 items-center justify-center border border-line transition-colors hover:border-ink md:hidden"
          >
            <span className="relative block h-4 w-5">
              <span
                className={`absolute left-0 h-px w-5 bg-ink transition-all duration-300 ${
                  open ? "top-[7.5px] rotate-45" : "top-[4px]"
                }`}
              />
              <span
                className={`absolute left-0 h-px w-5 bg-ink transition-all duration-300 ${
                  open ? "top-[7.5px] -rotate-45" : "top-[11px]"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-ivory md:hidden"
        >
          <nav aria-label="Mobile" className="px-5 pb-8 pt-2 sm:px-8">
            <ul>
              {LINKS.map((link) => (
                <li key={link.href} className="border-b border-line">
                  <a
                    href={link.href}
                    onClick={close}
                    className="flex items-center justify-between py-4 font-serif text-[2rem] leading-none tracking-[-0.02em]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href="#platform"
              onClick={close}
              className="btn btn-ink mt-6 w-full"
            >
              Explore ClauseSphere
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
