"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/workspace-ui";
import type { OrganizationMembership } from "@/services/apiTypes";

export function OrganizationSwitcher({
  organizations,
  activeId,
  onSelect,
  onCreate,
}: {
  organizations: OrganizationMembership[];
  activeId: number;
  onSelect: (id: number) => void;
  onCreate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const active = organizations.find((o) => o.id === activeId) ?? organizations[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={listId}
        className="flex w-full items-center gap-3 border border-line-dark px-3 py-2.5 text-left transition-colors hover:bg-ink-2/60"
      >
        <Icon name="building" className="h-4 w-4 text-lime" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9rem] font-semibold">{active.name}</span>
          <span className="block text-[0.72rem] capitalize text-quiet-dark">{active.role}</span>
        </span>
        <Icon
          name="chevron"
          className={`h-4 w-4 text-quiet-dark transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          id={listId}
          className="absolute inset-x-0 top-full z-30 mt-1 border border-line-dark bg-ink-2 shadow-[0_12px_30px_rgba(0,0,0,0.35)]"
        >
          <p className="px-3 pb-1 pt-2.5 text-[0.68rem] font-semibold uppercase tracking-wider text-quiet-dark">
            Organizations
          </p>
          <ul className="max-h-60 overflow-y-auto">
            {organizations.map((org) => {
              const current = org.id === activeId;
              return (
                <li key={org.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      if (!current) onSelect(org.id);
                    }}
                    aria-current={current ? "true" : undefined}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[0.86rem] transition-colors hover:bg-ink"
                  >
                    <span className="min-w-0 flex-1 truncate">{org.name}</span>
                    <span className="text-[0.68rem] capitalize text-quiet-dark">{org.role}</span>
                    {current && <Icon name="check" className="h-3.5 w-3.5 text-lime" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onCreate();
            }}
            className="flex w-full items-center gap-2.5 border-t border-line-dark px-3 py-2.5 text-left text-[0.86rem] text-lime transition-colors hover:bg-ink"
          >
            <Icon name="plus" className="h-4 w-4" />
            Create organization
          </button>
        </div>
      )}
    </div>
  );
}
