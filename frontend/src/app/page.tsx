"use client";

import { useEffect, useState, useRef } from "react";

/* ------------------------------------------------------------------ */
/*  Design tokens                                                      */
/* ------------------------------------------------------------------ */
const C = {
  ivory: "#F5F3ED",
  charcoal: "#151715",
  charcoal2: "#20231F",
  lime: "#C5E86C",
  muted: "#777970",
  border: "#D8D5CC",
  borderDark: "#33362F",
  white: "#FFFFFF",
};

/* ------------------------------------------------------------------ */
/*  Inline SVG icons                                                   */
/* ------------------------------------------------------------------ */
function IconLayers({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2 2 7l10 5 10-5-10-5Z" />
      <path d="m2 12 10 5 10-5" />
      <path d="m2 17 10 5 10-5" />
    </svg>
  );
}

function IconArrow({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function IconSearch({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function IconShield({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    </svg>
  );
}

function IconGrid({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function IconNodes({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5" r="2.5" />
      <circle cx="5" cy="19" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="M12 7.5v4" />
      <path d="M10.5 11.5 6.5 17" />
      <path d="M13.5 11.5 17.5 17" />
    </svg>
  );
}

function IconDoc({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8" />
      <path d="M8 17h5" />
    </svg>
  );
}

function IconCheck({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Hooks                                                              */
/* ------------------------------------------------------------------ */
function useReveal<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            obs.disconnect();
          }
        });
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(18px)",
        transition: `opacity 700ms cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 700ms cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Small primitives                                                   */
/* ------------------------------------------------------------------ */
function SectionLabel({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.22em] ${
        dark ? "text-[#8E9187]" : "text-[#777970]"
      }`}
    >
      <span className={`h-px w-5 ${dark ? "bg-[#C5E86C]" : "bg-[#151715]"}`} />
      {children}
    </span>
  );
}

function PrimaryButton({
  children,
  href = "#platform",
  dark = false,
  className = "",
}: {
  children: React.ReactNode;
  href?: string;
  dark?: boolean;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={`group inline-flex items-center gap-2.5 px-5 py-3 text-[13px] font-medium tracking-[0.01em] transition-colors duration-200 ${
        dark
          ? "bg-[#C5E86C] text-[#151715] hover:bg-[#d4f07e]"
          : "bg-[#151715] text-[#F5F3ED] hover:bg-[#20231F]"
      } ${className}`}
    >
      {children}
      <IconArrow className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
    </a>
  );
}

function SecondaryButton({
  children,
  href = "#how-it-works",
  dark = false,
  className = "",
}: {
  children: React.ReactNode;
  href?: string;
  dark?: boolean;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={`group inline-flex items-center gap-2.5 border px-5 py-3 text-[13px] font-medium tracking-[0.01em] transition-colors duration-200 ${
        dark
          ? "border-[#33362F] text-[#F5F3ED] hover:border-[#C5E86C] hover:text-[#C5E86C]"
          : "border-[#D8D5CC] text-[#151715] hover:border-[#151715]"
      } ${className}`}
    >
      {children}
      <IconArrow className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
    </a>
  );
}

/* ------------------------------------------------------------------ */
/*  Navigation                                                         */
/* ------------------------------------------------------------------ */
const NAV_LINKS = [
  { label: "Platform", href: "#platform" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "How it works", href: "#how-it-works" },
  { label: "About", href: "#about" },
];

function Navigation() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        scrolled
          ? "border-[#D8D5CC] bg-[#F5F3ED]/92 backdrop-blur-md"
          : "border-transparent bg-[#F5F3ED]/0"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 sm:px-8">
        {/* Wordmark */}
        <a href="#top" className="flex items-center gap-2.5" aria-label="ClauseSphere home">
          <span className="relative flex h-7 w-7 items-center justify-center">
            <span className="absolute inset-0 rotate-45 border border-[#151715]" />
            <span className="absolute inset-[5px] rotate-45 border border-[#C5E86C]" />
            <span className="h-1 w-1 rounded-full bg-[#151715]" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#151715]">
            ClauseSphere
          </span>
        </a>

        {/* Desktop links */}
        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="group relative text-[13px] font-medium text-[#4A4C45] transition-colors hover:text-[#151715]"
            >
              {l.label}
              <span className="absolute -bottom-1 left-0 h-px w-0 bg-[#151715] transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </nav>

        <div className="hidden md:block">
          <PrimaryButton href="#platform">Explore ClauseSphere</PrimaryButton>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <span className="relative block h-4 w-5">
            <span
              className={`absolute left-0 top-0 h-px w-5 bg-[#151715] transition-transform duration-200 ${
                open ? "translate-y-[7px] rotate-45" : ""
              }`}
            />
            <span
              className={`absolute left-0 top-[7px] h-px w-5 bg-[#151715] transition-opacity duration-200 ${
                open ? "opacity-0" : ""
              }`}
            />
            <span
              className={`absolute left-0 top-[14px] h-px w-5 bg-[#151715] transition-transform duration-200 ${
                open ? "-translate-y-[7px] -rotate-45" : ""
              }`}
            />
          </span>
        </button>
      </div>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden border-b border-[#D8D5CC] bg-[#F5F3ED] md:hidden ${
          open ? "max-h-96" : "max-h-0"
        } transition-[max-height] duration-300`}
      >
        <nav className="flex flex-col px-5 py-4">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="border-b border-[#E6E3DA] py-3 text-[14px] font-medium text-[#151715]"
            >
              {l.label}
            </a>
          ))}
          <div className="pt-4">
            <PrimaryButton href="#platform" className="w-full justify-between">
              Explore ClauseSphere
            </PrimaryButton>
          </div>
        </nav>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  Hero visualization                                                 */
/* ------------------------------------------------------------------ */
function HeroVisual() {
  return (
    <div className="relative w-full select-none" aria-hidden="true">
      {/* Layered document stack */}
      <div className="relative mx-auto w-full max-w-[420px]">
        {/* Back layers */}
        <div className="absolute left-6 top-4 h-full w-[86%] rotate-[2.5deg] border border-[#D8D5CC] bg-[#EDEAE2]" />
        <div className="absolute left-3 top-2 h-full w-[93%] rotate-[1deg] border border-[#D8D5CC] bg-[#F0EDE5]" />

        {/* Main document */}
        <div className="relative border border-[#D8D5CC] bg-white shadow-[0_24px_60px_-30px_rgba(21,23,21,0.35)]">
          {/* Document header */}
          <div className="flex items-center justify-between border-b border-[#EDEAE2] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <IconDoc className="h-3.5 w-3.5 text-[#777970]" />
              <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#777970]">
                Master Services Agreement
              </span>
            </div>
            <span className="text-[10px] text-[#A3A196]">PDF · 24 pages</span>
          </div>

          {/* Body */}
          <div className="space-y-4 px-5 py-5">
            {/* Clause row 1 — payment */}
            <div className="relative">
              <div className="mb-1.5 flex items-center gap-2">
                <span className="rounded-[2px] bg-[#151715] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-[#F5F3ED]">
                  4.2
                </span>
                <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#4A4C45]">
                  Payment Terms
                </span>
                <span className="ml-auto flex items-center gap-1 text-[9px] font-medium text-[#8A8B83]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C5E86C]" />
                  Extracted
                </span>
              </div>
              <div className="rounded-[2px] border-l-2 border-[#C5E86C] bg-[#F7F9EE] px-3 py-2">
                <p className="text-[11px] leading-relaxed text-[#3A3C36]">
                  Invoices are payable within <span className="bg-[#C5E86C]/50 px-0.5 font-medium">30 days</span> of
                  receipt. Late payments accrue interest at{" "}
                  <span className="bg-[#C5E86C]/50 px-0.5 font-medium">1.5% per month</span>.
                </p>
              </div>
            </div>

            {/* Clause row 2 — liability */}
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="rounded-[2px] bg-[#151715] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-[#F5F3ED]">
                  8.1
                </span>
                <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#4A4C45]">
                  Limitation of Liability
                </span>
                <span className="ml-auto flex items-center gap-1 text-[9px] font-medium text-[#B4552D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D97A4A]" />
                  Review
                </span>
              </div>
              <div className="rounded-[2px] border-l-2 border-[#D97A4A] bg-[#FBF4EF] px-3 py-2">
                <p className="text-[11px] leading-relaxed text-[#3A3C36]">
                  Aggregate liability shall not exceed the{" "}
                  <span className="bg-[#D97A4A]/20 px-0.5 font-medium">fees paid in the preceding 12 months</span>,
                  excluding indirect or consequential damages.
                </p>
              </div>
            </div>

            {/* Evidence connector */}
            <div className="relative flex items-center gap-2 pt-1">
              <span className="h-px flex-1 bg-[#EDEAE2]" />
              <span className="text-[9px] font-medium uppercase tracking-[0.16em] text-[#A3A196]">
                Evidence
              </span>
              <span className="h-px flex-1 bg-[#EDEAE2]" />
            </div>

            {/* Evidence snippets */}
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-[#EDEAE2] bg-[#FAF9F5] px-2.5 py-2">
                <p className="mb-1 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#8A8B83]">
                  Source · p.14
                </p>
                <p className="text-[10px] leading-snug text-[#5A5C54]">
                  &ldquo;…the Customer shall pay each undisputed invoice within thirty (30) days…&rdquo;
                </p>
              </div>
              <div className="border border-[#EDEAE2] bg-[#FAF9F5] px-2.5 py-2">
                <p className="mb-1 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#8A8B83]">
                  Source · p.19
                </p>
                <p className="text-[10px] leading-snug text-[#5A5C54]">
                  &ldquo;…liability is capped at the total amount paid by Customer…&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Footer status */}
          <div className="flex items-center justify-between border-t border-[#EDEAE2] px-5 py-3">
            <div className="flex items-center gap-2">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C5E86C] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#8FB93A]" />
              </span>
              <span className="text-[9px] font-medium uppercase tracking-[0.16em] text-[#777970]">
                Analysis complete
              </span>
            </div>
            <span className="text-[9px] text-[#A3A196]">5 clauses · 3 risks</span>
          </div>
        </div>

        {/* Floating annotation — connected nodes */}
        <div className="absolute -right-4 top-16 hidden w-[132px] border border-[#D8D5CC] bg-[#151715] px-3 py-2.5 sm:block">
          <p className="mb-1 text-[8px] font-semibold uppercase tracking-[0.16em] text-[#C5E86C]">
            Agent
          </p>
          <p className="text-[10px] leading-snug text-[#E8E6DF]">
            Payment Analysis verifying clause 4.2
          </p>
        </div>

        {/* Small connector line */}
        <svg
          className="absolute -right-4 top-24 hidden h-10 w-10 text-[#D8D5CC] sm:block"
          viewBox="0 0 40 40"
          fill="none"
        >
          <path d="M0 0 L40 20" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
        </svg>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Hero section                                                       */
/* ------------------------------------------------------------------ */
function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-[#F5F3ED] pt-28 pb-16 sm:pt-36 sm:pb-24">
      {/* Subtle grid lines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #E3E0D7 1px, transparent 1px), linear-gradient(to bottom, #E3E0D7 1px, transparent 1px)",
          backgroundSize: "80px 80px",
        }}
      />

      <div className="relative mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          {/* Left — copy */}
          <div>
            <Reveal>
              <SectionLabel>Contract Intelligence Platform</SectionLabel>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="mt-6 text-[42px] font-semibold leading-[1.02] tracking-[-0.03em] text-[#151715] sm:text-[56px] lg:text-[64px]">
                Contracts hold
                <br />
                the answers.
                <br />
                <span className="text-[#777970]">Find the intelligence</span>
                <br />
                <span className="relative inline-block">
                  within.
                  <svg
                    className="absolute -bottom-2 left-0 h-2 w-full text-[#C5E86C]"
                    viewBox="0 0 200 8"
                    preserveAspectRatio="none"
                    fill="none"
                  >
                    <path d="M2 5.5C40 2 80 2 120 4.5C150 6.5 175 5 198 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>
            </Reveal>

            <Reveal delay={160}>
              <p className="mt-8 max-w-[460px] text-[15px] leading-relaxed text-[#5A5C54]">
                Turn complex agreements into structured intelligence. ClauseSphere helps you uncover
                contractual obligations, identify risks, and connect evidence across documents with
                AI-powered analysis.
              </p>
            </Reveal>

            <Reveal delay={240}>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <PrimaryButton href="#platform">Explore the platform</PrimaryButton>
                <SecondaryButton href="#how-it-works">Discover how it works</SecondaryButton>
              </div>
            </Reveal>

            {/* Micro stats */}
            <Reveal delay={320}>
              <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-[#D8D5CC] pt-5">
                {[
                  ["PDF · DOCX", "Document formats"],
                  ["RAG", "Evidence retrieval"],
                  ["Multi-agent", "Analysis architecture"],
                ].map(([a, b]) => (
                  <div key={a}>
                    <p className="text-[13px] font-semibold tracking-[-0.01em] text-[#151715]">{a}</p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[#777970]">{b}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/* Right — visual */}
          <Reveal delay={200} className="lg:pl-6">
            <HeroVisual />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Product showcase (dark)                                            */
/* ------------------------------------------------------------------ */
function ShowcaseVisual() {
  return (
    <div className="relative w-full" aria-hidden="true">
      <div className="grid gap-3 sm:grid-cols-[1fr_1.15fr]">
        {/* Left: document list */}
        <div className="space-y-2.5">
          {[
            { name: "Master Services Agreement", pages: "24p", active: true },
            { name: "Statement of Work — Phase II", pages: "9p", active: false },
            { name: "Data Processing Addendum", pages: "12p", active: false },
          ].map((d) => (
            <div
              key={d.name}
              className={`flex items-center justify-between border px-3.5 py-3 ${
                d.active
                  ? "border-[#C5E86C]/50 bg-[#C5E86C]/[0.07]"
                  : "border-[#33362F] bg-[#1B1E1A]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <IconDoc className={`h-3.5 w-3.5 ${d.active ? "text-[#C5E86C]" : "text-[#777970]"}`} />
                <span className={`text-[11px] font-medium ${d.active ? "text-[#F5F3ED]" : "text-[#A8AAA0]"}`}>
                  {d.name}
                </span>
              </div>
              <span className="text-[9px] text-[#6B6D65]">{d.pages}</span>
            </div>
          ))}

          <div className="border border-[#33362F] bg-[#1B1E1A] px-3.5 py-3">
            <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#C5E86C]">
              Structured findings
            </p>
            <div className="space-y-1.5">
              {[
                ["Payment window", "30 days"],
                ["Late interest", "1.5% / month"],
                ["Liability cap", "12-month fees"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between text-[10px]">
                  <span className="text-[#8E9187]">{k}</span>
                  <span className="font-medium text-[#E8E6DF]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: analysis panel */}
        <div className="border border-[#33362F] bg-[#1B1E1A]">
          <div className="flex items-center justify-between border-b border-[#33362F] px-4 py-3">
            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8E9187]">
              Clause analysis
            </span>
            <span className="flex items-center gap-1.5 text-[9px] text-[#8E9187]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C5E86C]" />
              Verified
            </span>
          </div>

          <div className="space-y-3 p-4">
            <div className="border-l-2 border-[#C5E86C] bg-[#20231F] px-3 py-2.5">
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#C5E86C]">
                4.2 · Payment Terms
              </p>
              <p className="text-[11px] leading-relaxed text-[#C9CBC2]">
                Invoices due within 30 days; late payments accrue 1.5% monthly interest.
              </p>
            </div>

            <div className="border-l-2 border-[#D97A4A] bg-[#20231F] px-3 py-2.5">
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#D97A4A]">
                8.1 · Liability Cap
              </p>
              <p className="text-[11px] leading-relaxed text-[#C9CBC2]">
                Liability limited to fees paid in the preceding 12 months. Consequential damages
                excluded.
              </p>
            </div>

            <div className="border border-[#33362F] bg-[#181B17] px-3 py-2.5">
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#8E9187]">
                Supporting evidence
              </p>
              <p className="text-[10px] leading-relaxed text-[#8E9187]">
                &ldquo;…aggregate liability shall not exceed the fees paid…&rdquo; — p.19, §8.1
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Showcase() {
  return (
    <section id="platform" className="relative bg-[#151715] py-20 sm:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          {/* Copy */}
          <div>
            <Reveal>
              <SectionLabel dark>Product showcase</SectionLabel>
            </Reveal>
            <Reveal delay={80}>
              <h2 className="mt-6 text-[34px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#F5F3ED] sm:text-[44px]">
                More than document search.
                <br />
                <span className="text-[#8E9187]">A deeper understanding</span>
                <br />
                of agreements.
              </h2>
            </Reveal>
            <Reveal delay={160}>
              <p className="mt-7 max-w-[420px] text-[14px] leading-relaxed text-[#A8AAA0]">
                ClauseSphere reads across your contracts, extracts the clauses that matter, and grounds
                every finding in the source text — so you can see obligations, risks, and evidence in one
                structured view.
              </p>
            </Reveal>

            <Reveal delay={240}>
              <div className="mt-9 grid grid-cols-2 gap-px border border-[#33362F] bg-[#33362F]">
                {[
                  ["Multi-document", "Cross-agreement analysis"],
                  ["Evidence-backed", "Grounded in source text"],
                  ["Risk signals", "Provisions flagged for review"],
                  ["Structured output", "Clauses as structured data"],
                ].map(([t, s]) => (
                  <div key={t} className="bg-[#151715] px-4 py-4">
                    <p className="text-[12px] font-semibold tracking-[-0.01em] text-[#F5F3ED]">{t}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[#777970]">{s}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/* Visual */}
          <Reveal delay={180}>
            <ShowcaseVisual />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Capabilities                                                       */
/* ------------------------------------------------------------------ */
const CAPABILITIES = [
  {
    n: "01",
    title: "Document Understanding",
    desc: "Understand the structure, context, and meaning of contractual documents — beyond keyword matching.",
    icon: IconDoc,
  },
  {
    n: "02",
    title: "Evidence-Backed Retrieval",
    desc: "Find relevant clauses and support answers with actual document evidence using retrieval-augmented generation.",
    icon: IconSearch,
  },
  {
    n: "03",
    title: "Multi-Document Intelligence",
    desc: "Connect relevant information across multiple agreements rather than treating each document in isolation.",
    icon: IconLayers,
  },
  {
    n: "04",
    title: "Contractual Risk Analysis",
    desc: "Identify important provisions and potentially concerning terms, with evidence highlighted for review.",
    icon: IconShield,
  },
  {
    n: "05",
    title: "Structured Clause Extraction",
    desc: "Convert unstructured contractual language into structured, comparable information.",
    icon: IconGrid,
  },
  {
    n: "06",
    title: "Specialized AI Agents",
    desc: "Coordinate dedicated analysis agents for different contractual domains through an intelligent supervisor.",
    icon: IconNodes,
  },
];

function Capabilities() {
  return (
    <section id="capabilities" className="relative bg-[#F5F3ED] py-20 sm:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        {/* Header */}
        <div className="grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-end">
          <div>
            <Reveal>
              <SectionLabel>The intelligence layer</SectionLabel>
            </Reveal>
            <Reveal delay={80}>
              <h2 className="mt-6 max-w-[560px] text-[34px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#151715] sm:text-[44px]">
                Built around evidence,
                <br />
                not guesses.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={160}>
            <p className="max-w-[360px] text-[14px] leading-relaxed text-[#5A5C54] lg:justify-self-end">
              Each capability is designed to make contractual information more legible — grounded in the
              documents you provide and verifiable against the source.
            </p>
          </Reveal>
        </div>

        {/* Editorial list */}
        <div className="mt-14 border-t border-[#D8D5CC]">
          {CAPABILITIES.map((cap, i) => {
            const Icon = cap.icon;
            const reversed = i % 2 === 1;
            return (
              <Reveal key={cap.n} delay={i * 40}>
                <div
                  className={`group grid gap-4 border-b border-[#D8D5CC] py-8 transition-colors duration-300 hover:bg-[#EDEAE2]/60 sm:grid-cols-[auto_1fr_1fr] sm:gap-8 sm:px-4 ${
                    reversed ? "sm:[direction:rtl]" : ""
                  }`}
                >
                  {/* Number */}
                  <div className="flex items-start gap-4 sm:[direction:ltr]">
                    <span className="text-[12px] font-medium tabular-nums tracking-[0.08em] text-[#A3A196]">
                      {cap.n}
                    </span>
                    <span className="mt-0.5 flex h-8 w-8 items-center justify-center border border-[#D8D5CC] bg-white transition-colors duration-300 group-hover:border-[#151715]">
                      <Icon className="h-3.5 w-3.5 text-[#151715]" />
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-[19px] font-semibold leading-tight tracking-[-0.02em] text-[#151715] sm:[direction:ltr] sm:text-[22px]">
                    {cap.title}
                  </h3>

                  {/* Description */}
                  <p className="max-w-[420px] text-[13px] leading-relaxed text-[#5A5C54] sm:[direction:ltr] sm:justify-self-end">
                    {cap.desc}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  How it works                                                       */
/* ------------------------------------------------------------------ */
const STEPS = [
  { n: "01", title: "Upload", desc: "Import PDF and DOCX contracts." },
  { n: "02", title: "Understand", desc: "Extract text, identify document context, and understand relevant topics." },
  { n: "03", title: "Retrieve", desc: "Find the most relevant contractual information using intelligent retrieval." },
  { n: "04", title: "Analyze", desc: "Specialized AI agents analyze relevant clauses and identify structured findings." },
  { n: "05", title: "Verify", desc: "Validate findings against retrieved evidence." },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="relative bg-[#20231F] py-20 sm:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <SectionLabel dark>Behind the intelligence</SectionLabel>
        </Reveal>
        <Reveal delay={80}>
          <h2 className="mt-6 max-w-[560px] text-[34px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#F5F3ED] sm:text-[44px]">
            A workflow designed
            <br />
            for evidence.
          </h2>
        </Reveal>

        {/* Desktop horizontal workflow */}
        <div className="mt-16 hidden lg:block">
          <div className="relative">
            {/* Connector line */}
            <div className="absolute left-0 right-0 top-[13px] h-px bg-[#33362F]" />
            <div className="relative grid grid-cols-5 gap-6">
              {STEPS.map((s, i) => (
                <Reveal key={s.n} delay={i * 90}>
                  <div className="group">
                    <div className="relative mb-5 flex items-center">
                      <span className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[#33362F] bg-[#20231F] text-[10px] font-medium tabular-nums text-[#8E9187] transition-colors duration-300 group-hover:border-[#C5E86C] group-hover:text-[#C5E86C]">
                        {s.n}
                      </span>
                    </div>
                    <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#F5F3ED]">
                      {s.title}
                    </h3>
                    <p className="mt-2 max-w-[200px] text-[12px] leading-relaxed text-[#A8AAA0]">
                      {s.desc}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile vertical workflow */}
        <div className="mt-12 lg:hidden">
          <div className="relative space-y-8 pl-8">
            <div className="absolute bottom-2 left-[13px] top-2 w-px bg-[#33362F]" />
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 70}>
                <div className="relative">
                  <span className="absolute -left-8 top-0 flex h-7 w-7 items-center justify-center rounded-full border border-[#33362F] bg-[#20231F] text-[10px] font-medium tabular-nums text-[#C5E86C]">
                    {s.n}
                  </span>
                  <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#F5F3ED]">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#A8AAA0]">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Multi-agent diagram                                                */
/* ------------------------------------------------------------------ */
function MultiAgentDiagram() {
  const agents = [
    { label: "Document Understanding", pos: "top-left" },
    { label: "Payment Analysis", pos: "top-right" },
    { label: "Liability Analysis", pos: "bottom-left" },
    { label: "Evidence Verification", pos: "bottom-right" },
  ];

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[480px]" aria-hidden="true">
      {/* SVG connections */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 400" fill="none">
        {/* Animated pulsing lines from center to agents */}
        {[
          "M200 200 L90 90",
          "M200 200 L310 90",
          "M200 200 L90 310",
          "M200 200 L310 310",
        ].map((d, i) => (
          <g key={d}>
            <path d={d} stroke="#33362F" strokeWidth="1" />
            <path
              d={d}
              stroke="#C5E86C"
              strokeWidth="1"
              strokeDasharray="4 120"
              className="animate-dash"
              style={{ animationDelay: `${i * 0.6}s` }}
            />
          </g>
        ))}
        {/* Center ring */}
        <circle cx="200" cy="200" r="46" stroke="#33362F" strokeWidth="1" />
        <circle cx="200" cy="200" r="38" stroke="#C5E86C" strokeWidth="1" strokeDasharray="2 6" className="animate-spin-slow" />
      </svg>

      {/* Supervisor node */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="flex h-[76px] w-[76px] flex-col items-center justify-center rounded-full border border-[#C5E86C]/60 bg-[#1B1E1A]">
          <span className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#C5E86C]">Supervisor</span>
          <span className="mt-0.5 text-[7px] uppercase tracking-[0.1em] text-[#777970]">Agent</span>
        </div>
      </div>

      {/* Agent nodes */}
      {agents.map((a) => {
        const posClasses =
          a.pos === "top-left"
            ? "left-0 top-0"
            : a.pos === "top-right"
            ? "right-0 top-0"
            : a.pos === "bottom-left"
            ? "left-0 bottom-0"
            : "right-0 bottom-0";
        return (
          <div key={a.label} className={`absolute ${posClasses} w-[128px]`}>
            <div className="border border-[#33362F] bg-[#1B1E1A] px-3 py-2.5 transition-colors duration-300 hover:border-[#C5E86C]/50">
              <div className="mb-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C5E86C]" />
                <span className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#8E9187]">
                  Agent
                </span>
              </div>
              <p className="text-[10px] font-medium leading-snug text-[#E8E6DF]">{a.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MultiAgent() {
  return (
    <section id="about" className="relative bg-[#151715] py-20 sm:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          {/* Copy */}
          <div>
            <Reveal>
              <SectionLabel dark>Multi-agent intelligence</SectionLabel>
            </Reveal>
            <Reveal delay={80}>
              <h2 className="mt-6 text-[34px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#F5F3ED] sm:text-[44px]">
                One intelligent system.
                <br />
                <span className="text-[#8E9187]">Specialized perspectives.</span>
              </h2>
            </Reveal>
            <Reveal delay={160}>
              <p className="mt-7 max-w-[440px] text-[14px] leading-relaxed text-[#A8AAA0]">
                A supervisor agent coordinates dedicated analysis agents — each focused on a specific
                contractual domain. Findings are retrieved, cross-checked, and verified against the source
                evidence before they surface.
              </p>
            </Reveal>

            <Reveal delay={240}>
              <ul className="mt-9 space-y-3 border-t border-[#33362F] pt-6">
                {[
                  "Supervisor Agent coordinates the analysis workflow",
                  "Document Understanding Agent interprets structure and context",
                  "Payment & Liability Agents analyze domain-specific clauses",
                  "Evidence Verification validates findings against retrieved text",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <IconCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5E86C]" />
                    <span className="text-[13px] leading-relaxed text-[#C9CBC2]">{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* Diagram */}
          <Reveal delay={180}>
            <div className="border border-[#33362F] bg-[#181B17] p-6 sm:p-10">
              <div className="mb-6 flex items-center justify-between">
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8E9187]">
                  Agent topology
                </span>
                <span className="flex items-center gap-1.5 text-[9px] text-[#8E9187]">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C5E86C] opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#C5E86C]" />
                  </span>
                  Active
                </span>
              </div>
              <MultiAgentDiagram />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Final CTA                                                          */
/* ------------------------------------------------------------------ */
function FinalCTA() {
  return (
    <section className="relative overflow-hidden bg-[#151715] py-24 sm:py-32">
      {/* Large accent shape */}
      <div
        className="pointer-events-none absolute -right-40 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full opacity-[0.08]"
        style={{ background: "radial-gradient(circle, #C5E86C 0%, transparent 70%)" }}
      />

      <div className="relative mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="max-w-[720px]">
          <Reveal>
            <SectionLabel dark>Start understanding</SectionLabel>
          </Reveal>
          <Reveal delay={80}>
            <h2 className="mt-6 text-[40px] font-semibold leading-[1.02] tracking-[-0.03em] text-[#F5F3ED] sm:text-[60px]">
              Every agreement
              <br />
              has a story.
              <br />
              <span className="text-[#C5E86C]">Start understanding yours.</span>
            </h2>
          </Reveal>
          <Reveal delay={160}>
            <p className="mt-8 max-w-[460px] text-[15px] leading-relaxed text-[#A8AAA0]">
              Bring clarity to complex contractual information with intelligent, evidence-backed analysis.
            </p>
          </Reveal>
          <Reveal delay={240}>
            <div className="mt-10">
              <PrimaryButton href="#top" dark>
                Explore ClauseSphere
              </PrimaryButton>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Footer                                                             */
/* ------------------------------------------------------------------ */
function Footer() {
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="border-t border-[#33362F] bg-[#151715]">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid gap-10 py-12 sm:grid-cols-[1.2fr_0.8fr_0.8fr] sm:gap-8">
          {/* Brand */}
          <div>
            <a href="#top" className="flex items-center gap-2.5" aria-label="ClauseSphere home">
              <span className="relative flex h-6 w-6 items-center justify-center">
                <span className="absolute inset-0 rotate-45 border border-[#F5F3ED]" />
                <span className="absolute inset-[4px] rotate-45 border border-[#C5E86C]" />
              </span>
              <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#F5F3ED]">
                ClauseSphere
              </span>
            </a>
            <p className="mt-4 max-w-[280px] text-[12px] leading-relaxed text-[#777970]">
              AI-powered contract intelligence and decision-support. Understand, analyze, and compare
              business and legal documents through an intelligent multi-agent architecture.
            </p>
          </div>

          {/* Platform links */}
          <div>
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E9187]">
              Platform
            </p>
            <ul className="space-y-2.5">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    className="text-[12px] text-[#A8AAA0] transition-colors hover:text-[#F5F3ED]"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Technology */}
          <div>
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E9187]">
              Technology
            </p>
            <ul className="space-y-2.5">
              {[
                "Retrieval-Augmented Generation",
                "Multi-Agent Architecture",
                "Evidence Verification",
                "Structured Extraction",
              ].map((t) => (
                <li key={t} className="text-[12px] text-[#A8AAA0]">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-[#33362F] py-6 sm:flex-row sm:items-center">
          <p className="text-[11px] text-[#777970]">
           
          </p>
          <p className="text-[11px] text-[#777970]">
            Contract intelligence, grounded in evidence.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#F5F3ED] font-sans text-[#151715] antialiased">
      <Navigation />
      <Hero />
      <Showcase />
      <Capabilities />
      <HowItWorks />
      <MultiAgent />
      <FinalCTA />
      <Footer />

      {/* Local animations + reduced-motion guard */}
      <style jsx global>{`
        html {
          scroll-behavior: smooth;
        }
        @keyframes dashMove {
          to {
            stroke-dashoffset: -124;
          }
        }
        @keyframes spinSlow {
          to {
            transform: rotate(360deg);
          }
        }
        .animate-dash {
          animation: dashMove 2.4s linear infinite;
        }
        .animate-spin-slow {
          animation: spinSlow 24s linear infinite;
          transform-origin: 200px 200px;
        }
        @media (prefers-reduced-motion: reduce) {
          html {
            scroll-behavior: auto;
          }
          .animate-dash,
          .animate-spin-slow {
            animation: none;
          }
          .animate-ping {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}