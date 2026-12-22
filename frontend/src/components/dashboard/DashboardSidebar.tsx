"use client";

import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { BrandMark } from "@/components/brand-mark";
import { Icon } from "@/components/workspace-ui";
import type { OrganizationMembership } from "@/services/apiTypes";
import { Avatar } from "./Common";
import { NAV, type ViewId } from "./nav";
import { OrganizationSwitcher } from "./OrganizationSwitcher";

export function DashboardSidebar({
  organizations,
  activeId,
  view,
  onNav,
  onSelectOrg,
  onCreateOrg,
  onClose,
}: {
  organizations: OrganizationMembership[];
  activeId: number;
  view: ViewId;
  onNav: (view: ViewId) => void;
  onSelectOrg: (id: number) => void;
  onCreateOrg: () => void;
  onClose?: () => void;
}) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const name = user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? "Account";
  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  return (
    <div className="flex h-full flex-col px-4 py-5">
      <div className="flex items-start justify-between">
        <Link href="/" aria-label="ClauseSphere home" className="inline-flex items-center gap-2.5">
          <BrandMark />
          <span className="font-serif text-[1.3rem] font-medium leading-none tracking-[-0.02em]">
            ClauseSphere
          </span>
        </Link>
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

      <div className="mt-7">
        <OrganizationSwitcher
          organizations={organizations}
          activeId={activeId}
          onSelect={onSelectOrg}
          onCreate={onCreateOrg}
        />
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
                    <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-lime" />
                  )}
                  <Icon name={item.icon} />
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line-dark pt-4">
        <div className="flex items-center gap-3 px-1">
          <Avatar name={name} imageUrl={user?.imageUrl} />
          <div className="min-w-0">
            <p className="truncate text-[0.86rem] font-semibold">{name}</p>
            {email && email !== name && (
              <p className="truncate text-[0.72rem] text-quiet-dark">{email}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOut({ redirectUrl: "/auth" })}
          className="mt-3 flex w-full items-center justify-center gap-2 px-3 py-2 text-[0.84rem] text-quiet-dark transition-colors hover:text-lime"
        >
          <Icon name="exit" />
          Sign out
        </button>
      </div>
    </div>
  );
}