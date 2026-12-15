type BrandMarkProps = {
  className?: string;
};

/** Two intersecting document layers, joined by two connected nodes. */
export function BrandMark({ className = "h-6 w-6" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 26 26"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="9.5" y="6.5" width="7" height="13" fill="#c5e86c" />
      <rect
        x="2.5"
        y="2.5"
        width="14"
        height="17"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect
        x="9.5"
        y="6.5"
        width="14"
        height="17"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M9.5 6.5L16.5 19.5" stroke="currentColor" strokeWidth="1" />
      <circle cx="9.5" cy="6.5" r="1.7" fill="currentColor" />
      <circle cx="16.5" cy="19.5" r="1.7" fill="currentColor" />
    </svg>
  );
}

type WordmarkProps = {
  tone?: "light" | "dark";
  href?: string;
};

export function Wordmark({ tone = "light", href = "#top" }: WordmarkProps) {
  return (
    <a
      href={href}
      aria-label="ClauseSphere, back to top"
      className={`inline-flex items-center gap-2.5 ${
        tone === "dark" ? "text-ivory" : "text-ink"
      }`}
    >
      <BrandMark />
      <span className="font-serif text-[1.4rem] font-medium leading-none tracking-[-0.02em]">
        ClauseSphere
      </span>
    </a>
  );
}
