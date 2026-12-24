import Link from "next/link";
import { AgentDiagram } from "@/components/agent-diagram";
import { Wordmark } from "@/components/brand-mark";
import {
  ArtAgents,
  ArtExtract,
  ArtMulti,
  ArtRetrieve,
  ArtRisk,
  ArtStructure,
} from "@/components/capability-art";
import { HeroWorkspace } from "@/components/hero-workspace";
import { InPageScroll } from "@/components/in-page-scroll";
import { PlatformShowcase } from "@/components/platform-showcase";
import { SectionLabel } from "@/components/section-label";
import { SiteNav } from "@/components/site-nav";

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

const HERO_LINES = ["Contracts", "hold the", "answers."] as const;

function Hero() {
  return (
    <section id="top" className="relative overflow-x-clip bg-ivory">
      {/* Structural column guides */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-1/2 w-full max-w-7xl -translate-x-1/2 px-5 sm:px-8"
      >
        <div className="relative -mx-4 h-full sm:-mx-6 sm:border-x sm:border-line/70">
          <span className="absolute inset-y-0 left-1/3 hidden w-px bg-line/60 lg:block" />
          <span className="absolute inset-y-0 left-2/3 hidden w-px bg-line/60 lg:block" />
        </div>
      </div>

      <div className="relative mx-auto grid max-w-7xl gap-x-10 gap-y-16 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-12 lg:pb-28 lg:pt-20">
        <div className="lg:col-span-5 lg:pt-4">
          <SectionLabel>AI contract intelligence</SectionLabel>

          <h1 className="mt-8 font-serif font-normal text-ink">
            {HERO_LINES.map((line, index) => (
              <span
                key={line}
                className="block overflow-hidden py-[0.04em] text-[clamp(3.4rem,8vw,6.3rem)] leading-[0.92] tracking-[-0.04em]"
              >
                <span
                  className="rise block"
                  style={{ animationDelay: `${index * 120}ms` }}
                >
                  {line}
                </span>
              </span>
            ))}
            <span className="settle mt-7 block max-w-[26rem] text-balance text-[clamp(1.6rem,3vw,2.4rem)] italic leading-[1.08] tracking-[-0.02em] text-quiet [animation-delay:520ms]">
              Find the intelligence within.
            </span>
          </h1>

          <p className="settle mt-9 max-w-[30rem] text-[1.05rem] leading-relaxed text-quiet [animation-delay:640ms]">
            Turn complex agreements into structured intelligence. ClauseSphere
            helps you uncover contractual obligations, identify risks, and
            connect evidence across documents with AI-powered analysis.
          </p>

          <div className="settle mt-9 flex flex-col gap-3 sm:flex-row [animation-delay:740ms]">
            <Link href="/demo" className="btn btn-ink group gap-2.5">
              <span
                aria-hidden
                className="h-1.5 w-1.5 bg-lime ring-1 ring-lime/40"
              />
              Try the demo
              <span
                aria-hidden
                className="transition-transform duration-300 group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
            <Link href="/dashboard" className="btn btn-ghost group gap-2.5">
              Explore ClauseSphere
              <span
                aria-hidden
                className="transition-transform duration-300 group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
          </div>
          <p className="settle mt-4 text-[0.82rem] text-quiet [animation-delay:800ms]">
            No account needed. Sample agreements included.
          </p>

          <dl className="settle mt-14 grid max-w-[30rem] gap-y-4 border-t border-line pt-5 text-[0.85rem] sm:grid-cols-3 sm:gap-x-5 [animation-delay:840ms]">
            <div>
              <dt className="font-semibold">PDF and DOCX</dt>
              <dd className="text-quiet">Upload agreements as they are</dd>
            </div>
            <div>
              <dt className="font-semibold">Clause-level evidence</dt>
              <dd className="text-quiet">Every finding cites its source</dd>
            </div>
            <div>
              <dt className="font-semibold">Across documents</dt>
              <dd className="text-quiet">Compare terms between files</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7">
          <HeroWorkspace />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Capabilities                                                        */
/* ------------------------------------------------------------------ */

const CAPABILITIES = [
  {
    n: "01",
    title: "Document Understanding",
    body: "Understand the structure, context, and meaning of contractual documents.",
    art: <ArtStructure />,
  },
  {
    n: "02",
    title: "Evidence-Backed Retrieval",
    body: "Find relevant clauses and support answers with actual document evidence.",
    art: <ArtRetrieve />,
  },
  {
    n: "03",
    title: "Multi-Document Intelligence",
    body: "Connect relevant information across multiple agreements.",
    art: <ArtMulti />,
  },
  {
    n: "04",
    title: "Contractual Risk Analysis",
    body: "Identify important provisions and potentially concerning terms.",
    art: <ArtRisk />,
  },
  {
    n: "05",
    title: "Structured Clause Extraction",
    body: "Convert unstructured contractual language into structured information.",
    art: <ArtExtract />,
  },
  {
    n: "06",
    title: "Specialized AI Agents",
    body: "Coordinate dedicated analysis agents for different contractual domains.",
    art: <ArtAgents />,
  },
];

function Capabilities() {
  return (
    <section
      id="capabilities"
      className="bg-ivory"
      aria-labelledby="capabilities-heading"
    >
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <SectionLabel>Capabilities</SectionLabel>
            <h2
              id="capabilities-heading"
              className="mt-7 font-serif text-[clamp(2.5rem,5.2vw,4.6rem)] font-normal leading-[0.96] tracking-[-0.035em]"
            >
              <span className="block">The intelligence layer.</span>
              <span className="mt-1 block text-balance italic text-quiet">
                Six ways text becomes evidence.
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-[1rem] leading-relaxed text-quiet lg:col-span-4 lg:pb-3">
            Each capability works on the agreement itself, so every answer
            traces back to the clause that supports it.
          </p>
        </div>

        <ol className="mt-16 grid gap-x-14 gap-y-16 lg:mt-24 lg:grid-cols-2 lg:gap-y-20">
          {CAPABILITIES.map((capability, index) => (
            <li key={capability.n} className={index % 2 === 1 ? "lg:mt-28" : ""}>
              <article className="border-t border-ink pt-5">
                <span className="font-serif text-[3.25rem] italic leading-none text-fog">
                  {capability.n}
                </span>
                <h3 className="mt-6 font-serif text-[2rem] font-normal leading-[1.05] tracking-[-0.02em]">
                  {capability.title}
                </h3>
                <p className="mt-3 max-w-md text-[1rem] leading-relaxed text-quiet">
                  {capability.body}
                </p>
                <div className="mt-8">{capability.art}</div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    n: "1",
    title: "Upload",
    body: "Import PDF and DOCX contracts.",
    io: "Accepts",
    detail: "PDF, DOCX",
  },
  {
    n: "2",
    title: "Understand",
    body: "Extract text, identify document context, and understand relevant topics.",
    io: "Produces",
    detail: "Text, context, topics",
  },
  {
    n: "3",
    title: "Retrieve",
    body: "Find the most relevant contractual information using intelligent retrieval.",
    io: "Returns",
    detail: "Ranked passages",
  },
  {
    n: "4",
    title: "Analyze",
    body: "Specialized AI agents analyze relevant clauses and identify structured findings.",
    io: "Produces",
    detail: "Structured findings",
  },
  {
    n: "5",
    title: "Verify",
    body: "Validate findings against retrieved evidence.",
    io: "Returns",
    detail: "Evidence-checked results",
  },
] as const;

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-line bg-ivory-deep"
      aria-labelledby="how-heading"
    >
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <SectionLabel>How it works</SectionLabel>
            <h2
              id="how-heading"
              className="mt-7 font-serif text-[clamp(2.5rem,5.2vw,4.6rem)] font-normal leading-[0.96] tracking-[-0.035em]"
            >
              <span className="block">Behind the intelligence.</span>
              <span className="mt-1 block text-balance italic text-quiet">
                Five stages from file to finding.
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-[1rem] leading-relaxed text-quiet lg:col-span-4 lg:pb-3">
            A document moves through the same sequence every time, and each
            stage hands the next one something it can check.
          </p>
        </div>

        <ol className="mt-16 lg:mt-24 lg:grid lg:grid-cols-5">
          {STEPS.map((step, index) => {
            const delay = `${(index * 1.7).toFixed(1)}s`;
            const isLast = index === STEPS.length - 1;
            return (
              <li
                key={step.title}
                className="relative pb-12 pl-16 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-6"
              >
                <div className="absolute left-0 top-0 lg:relative">
                  <span className="relative z-10 grid h-11 w-11 place-items-center overflow-hidden border border-ink bg-ivory-deep font-mono text-sm">
                    <span
                      aria-hidden
                      className="lit absolute inset-0 bg-lime opacity-0"
                      style={{ animationDelay: delay }}
                    />
                    <span className="relative">{step.n}</span>
                  </span>
                </div>

                {!isLast && (
                  <span
                    aria-hidden
                    className="absolute bottom-0 left-[21px] top-11 w-px bg-ink/20 lg:bottom-auto lg:left-11 lg:right-0 lg:top-[21px] lg:h-px lg:w-auto"
                  >
                    <span
                      className="seg-fill absolute inset-0 origin-top bg-ink lg:origin-left"
                      style={{ animationDelay: delay }}
                    />
                  </span>
                )}

                <div className="lg:mt-8">
                  <h3 className="font-serif text-[1.75rem] leading-none tracking-[-0.02em]">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[0.95rem] leading-relaxed text-quiet">
                    {step.body}
                  </p>
                  <p className="mt-4 inline-flex flex-wrap items-baseline gap-x-2 border border-line bg-paper px-2.5 py-1.5 text-[0.7rem]">
                    <span className="text-quiet">{step.io}</span>
                    <span className="font-mono text-ink">{step.detail}</span>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Multi-agent intelligence                                            */
/* ------------------------------------------------------------------ */

const AGENT_LEGEND = [
  {
    name: "Supervisor Agent",
    body: "Routes each question to the right specialists and assembles the answer.",
  },
  {
    name: "Document Understanding Agent",
    body: "Reads the structure, definitions and context of each document.",
  },
  {
    name: "Payment Analysis Agent",
    body: "Handles payment terms, invoicing conditions, late-payment interest and service credits.",
  },
  {
    name: "Liability Analysis Agent",
    body: "Extracts liability provisions, limitations and financial caps.",
  },
  {
    name: "Evidence Verification",
    body: "Checks each finding against the passages it was drawn from.",
  },
] as const;

const FLOW = [
  "Question",
  "Routing",
  "Specialist analysis",
  "Evidence check",
  "Answer with sources",
] as const;

function Agents() {
  return (
    <section
      id="agents"
      className="on-dark bg-ink-2 text-ivory"
      aria-labelledby="agents-heading"
    >
      <div className="mx-auto grid max-w-7xl gap-16 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-32">
        <div className="lg:col-span-5">
          <SectionLabel tone="dark">Multi-agent intelligence</SectionLabel>
          <h2
            id="agents-heading"
            className="mt-7 font-serif text-[clamp(2.5rem,4.6vw,4rem)] font-normal leading-[0.96] tracking-[-0.035em]"
          >
            <span className="block text-balance">One intelligent system.</span>
            <span className="mt-1 block text-balance italic text-quiet-dark">
              Specialized perspectives.
            </span>
          </h2>
          <p className="mt-7 max-w-md text-[1rem] leading-relaxed text-quiet-dark">
            A supervisor decides which specialists a question needs, then
            brings their findings together, so payment terms and liability
            limits are each read by an agent built for them.
          </p>

          <dl className="mt-10 divide-y divide-line-dark border-y border-line-dark">
            {AGENT_LEGEND.map((agent) => (
              <div key={agent.name} className="py-4">
                <dt className="text-[0.92rem] font-semibold">{agent.name}</dt>
                <dd className="mt-1 text-[0.88rem] leading-relaxed text-quiet-dark">
                  {agent.body}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="self-start lg:sticky lg:top-24 lg:col-span-7">
          <AgentDiagram />

          <ol className="mt-8 grid grid-cols-2 gap-px border border-line-dark bg-line-dark text-[0.78rem] sm:grid-cols-5">
            {FLOW.map((stage, index) => (
              <li
                key={stage}
                className={`bg-ink-2 p-3 ${
                  index === FLOW.length - 1 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <span className="block font-mono text-[0.66rem] text-quiet-dark">
                  {index + 1}
                </span>
                <span className="mt-1 block leading-snug">{stage}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Closing call to action                                              */
/* ------------------------------------------------------------------ */

function FinalCta() {
  return (
    <section
      id="start"
      className="on-dark relative overflow-hidden bg-ink text-ivory"
      aria-labelledby="cta-heading"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 top-1/2 -translate-y-1/2 select-none font-serif text-[18rem] leading-none text-transparent [-webkit-text-stroke:1px_rgb(197_232_108/0.18)] sm:-right-10 sm:text-[34rem] sm:[-webkit-text-stroke:1px_rgb(197_232_108/0.28)]"
      >
        §
      </span>

      <div className="relative mx-auto max-w-7xl px-5 py-28 sm:px-8 lg:py-40">
        <h2
          id="cta-heading"
          className="font-serif text-[clamp(3rem,9.5vw,8.5rem)] font-normal leading-[0.92] tracking-[-0.04em]"
        >
          <span className="block">Every agreement</span>
          <span className="block">has a story.</span>
          <span className="mt-2 block text-balance italic text-lime">
            Start understanding yours.
          </span>
        </h2>
        <p className="mt-10 max-w-lg text-[1.1rem] leading-relaxed text-quiet-dark">
          Bring clarity to complex contractual information with intelligent,
          evidence-backed analysis.
        </p>
        <div className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-7">
          <Link href="/demo" className="btn btn-lime">
            Try the demo, no account needed
          </Link>
          <a href="#platform" className="nav-link text-[0.95rem] font-medium">
            Explore ClauseSphere
          </a>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

const FOOTER_LINKS = [
  { href: "#platform", label: "Platform" },
  { href: "#capabilities", label: "Capabilities" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#agents", label: "Multi-agent intelligence" },
] as const;

function Footer() {
  return (
    <footer
      id="about"
      className="on-dark border-t border-line-dark bg-ink text-ivory"
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Wordmark tone="dark" />
          <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-quiet-dark">
            ClauseSphere is an AI-powered contract intelligence platform. It
            reads PDF and DOCX agreements, retrieves the relevant clauses and
            grounds every finding in document evidence.
          </p>
        </div>

        <nav aria-label="Footer" className="lg:col-span-3">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-quiet-dark">
            Platform
          </p>
          <ul className="mt-4 space-y-2.5 text-[0.92rem]">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="nav-link">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-4">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-quiet-dark">
            Technology
          </p>
          <p className="mt-4 text-[0.92rem] leading-relaxed text-quiet-dark">
            Built on retrieval-augmented generation and a supervisor-led
            multi-agent architecture, with every finding checked against its
            source passages.
          </p>
        </div>
      </div>

      <div className="border-t border-line-dark">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-[0.78rem] text-quiet-dark sm:flex-row sm:justify-between sm:px-8">
          <p>© 2026 ClauseSphere. All rights reserved.</p>
          <p>ClauseSphere supports contract review and analysis. It does not provide legal advice.</p>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>
      <InPageScroll />
      <SiteNav />
      <main id="main">
        <Hero />
        <PlatformShowcase />
        <Capabilities />
        <HowItWorks />
        <Agents />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}