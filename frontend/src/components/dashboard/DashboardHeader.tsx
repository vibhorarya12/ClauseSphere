"use client";

import { useUser } from "@clerk/nextjs";
import { Icon, BTN_ROW } from "@/components/workspace-ui";
import { Avatar } from "./Common";
import { NAV, type ViewId } from "./nav";

export function DashboardHeader({
  view,
  organizationName,
  onUpload,
}: {
  view: ViewId;
  organizationName: string;
  onUpload: () => void;
}) {
  const { user } = useUser();
  const item = NAV.find((n) => n.id === view) ?? NAV[0];
  const name = user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? "Account";
  const showUpload = view === "overview" || view === "documents";

  return (
    <header className="border-b border-line pb-8">
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex min-w-0 items-center gap-2 text-[0.8rem] text-quiet">
            <li className="truncate">{organizationName}</li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="font-medium text-ink">
              {item.label}
            </li>
          </ol>
        </nav>
        <Avatar name={name} imageUrl={user?.imageUrl} className="h-8 w-8" />
      </div>
      <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-serif text-[clamp(2.2rem,4.4vw,3.4rem)] font-normal leading-[0.98] tracking-[-0.035em]">
            {item.label}
          </h1>
          <p className="mt-4 text-[1rem] leading-relaxed text-quiet">{item.description}</p>
        </div>
        {showUpload && (
          <button type="button" onClick={onUpload} className={`btn btn-ink ${BTN_ROW}`}>
            <Icon name="upload" className="h-4 w-4" />
            Upload Document
          </button>
        )}
      </div>
    </header>
  );
}
