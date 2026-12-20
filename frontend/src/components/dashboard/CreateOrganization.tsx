"use client";

import { useId, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Modal, Spinner, BTN_ROW, ErrorNotice } from "@/components/workspace-ui";
import { FIELD } from "./Common";

function CreateOrganizationForm({
  submitLabel,
  creating,
  error,
  onSubmit,
  onCancel,
}: {
  submitLabel: string;
  creating: boolean;
  error: string | null;
  onSubmit: (name: string) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const inputId = useId();
  const trimmed = name.trim();
  const invalid = touched && trimmed.length === 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (trimmed) onSubmit(trimmed);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <label htmlFor={inputId} className="text-[0.82rem] font-semibold">
          Organization name
        </label>
        <input
          id={inputId}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched(true)}
          disabled={creating}
          autoFocus
          autoComplete="organization"
          placeholder="Acme Legal"
          aria-invalid={invalid}
          className={`${FIELD} mt-1.5 ${invalid ? "border-alert" : ""}`}
        />
        {invalid && <p className="mt-1.5 text-[0.78rem] text-alert">Enter a name for your organization.</p>}
        <p className="mt-2 text-[0.78rem] text-quiet">You will become the admin of this organization.</p>
      </div>
      {error && <ErrorNotice error={{ message: error, retryable: false }} />}
      <div className="flex flex-wrap justify-end gap-3">
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={creating} className={`btn btn-ghost ${BTN_ROW}`}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={creating} className="btn btn-ink">
          {creating && <Spinner className="h-3.5 w-3.5 border-ivory/30 border-t-ivory" />}
          {creating ? "Creating…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

/** First-run screen for users who belong to no organization yet. */
export function OnboardingScreen({
  creating,
  error,
  onCreate,
  onSignOut,
}: {
  creating: boolean;
  error: string | null;
  onCreate: (name: string) => void;
  onSignOut: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-ivory px-5 py-12">
      <div className="w-full max-w-md">
        <BrandMark className="h-9 w-9" />
        <h1 className="mt-6 font-serif text-[clamp(2.2rem,5vw,3rem)] font-normal leading-[1] tracking-[-0.03em]">
          Welcome to ClauseSphere
        </h1>
        <p className="mt-4 text-[1rem] leading-relaxed text-quiet">
          Create your organization to start uploading and analyzing contracts with your team.
        </p>
        <div className="mt-8 border border-line bg-paper p-5 sm:p-6">
          <CreateOrganizationForm
            submitLabel="Create organization"
            creating={creating}
            error={error}
            onSubmit={onCreate}
          />
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-6 text-[0.84rem] text-quiet underline-offset-2 hover:text-ink hover:underline"
        >
          Sign out
        </button>
      </div>
    </main>
  );
}

export function CreateOrganizationDialog({
  creating,
  error,
  onCreate,
  onClose,
}: {
  creating: boolean;
  error: string | null;
  onCreate: (name: string) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  return (
    <Modal labelledBy={titleId} onClose={creating ? undefined : onClose}>
      <h2 id={titleId} className="font-serif text-[1.6rem] leading-tight tracking-[-0.02em]">
        Create organization
      </h2>
      <p className="mb-5 mt-2 text-[0.9rem] leading-relaxed text-quiet">
        Organizations keep documents, analyses and members separate.
      </p>
      <CreateOrganizationForm
        submitLabel="Create"
        creating={creating}
        error={error}
        onSubmit={onCreate}
        onCancel={onClose}
      />
    </Modal>
  );
}