import type { ReactNode } from "react";

type SectionLabelProps = {
  children: ReactNode;
  tone?: "light" | "dark";
};

export function SectionLabel({ children, tone = "light" }: SectionLabelProps) {
  const dark = tone === "dark";
  return (
    <p
      className={`inline-flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.16em] ${
        dark ? "text-quiet-dark" : "text-quiet"
      }`}
    >
      <span aria-hidden className={`h-2 w-2 ${dark ? "bg-lime" : "bg-ink"}`} />
      {children}
    </p>
  );
}
