"use client";

import { useId, useState, type FormEvent } from "react";
import type { useMembers } from "@/hooks/dashboard/useMembers";
import { Chip, ErrorNotice, Icon, Spinner, BTN_ROW } from "@/components/workspace-ui";
import type { OrganizationMember, OrganizationRole } from "@/services/apiTypes";
import { ConfirmDialog, FIELD, SectionSkeleton } from "./Common";
import { useToast } from "./Toast";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type MembersApi = ReturnType<typeof useMembers>;

type Pending =
  | { kind: "role"; member: OrganizationMember; role: OrganizationRole }
  | { kind: "remove"; member: OrganizationMember };

const ROLE_LABEL: Record<OrganizationRole, string> = { admin: "Admin", member: "Member" };

function memberName(member: OrganizationMember): string {
  return member.email ?? "Email not available yet";
}

export function MembersSection({
  members,
  isAdmin,
  currentUserId,
}: {
  members: MembersApi;
  isAdmin: boolean;
  currentUserId: number;
}) {
  const { notify } = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrganizationRole>("member");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const idInput = useId();
  const roleInput = useId();
  const helpId = useId();

  const adding = members.busy === "add";

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setFormError("Enter a valid email address.");
      return;
    }
    setFormError(null);
    const error = await members.add(value, role);
    if (error) {
      setFormError(error);
      notify("error", error);
    } else {
      setEmail("");
      notify("success", "Member added.");
    }
  };

  const confirm = async () => {
    if (!pending) return;
    const current = pending;
    const error =
      current.kind === "role"
        ? await members.changeRole(current.member.user_id, current.role)
        : await members.remove(current.member.user_id);
    setPending(null);
    if (error) notify("error", error);
    else
      notify(
        "success",
        current.kind === "role"
          ? `${memberName(current.member)} is now ${ROLE_LABEL[current.role].toLowerCase()}.`
          : `${memberName(current.member)} was removed.`,
      );
  };

  if (!members.loaded) {
    if (members.error) return <ErrorNotice error={members.error} onRetry={members.reload} />;
    return <SectionSkeleton rows={3} />;
  }

  return (
    <div className="space-y-8">
      {members.error && <ErrorNotice error={members.error} onRetry={members.reload} />}

      <section aria-label="Members">
        <ul className="divide-y divide-line border border-line bg-paper">
          {members.members.map((member) => {
            const you = member.user_id === currentUserId;
            const rowBusy = members.busy === member.user_id;
            return (
              <li
                key={member.user_id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <p className={`flex flex-wrap items-center gap-2 text-[0.92rem] font-medium ${member.email ? "" : "text-quiet"}`}>
                    <span className="break-all">{memberName(member)}</span>
                    {you && <Chip tone="lime">You</Chip>}
                  </p>
                  {!member.email && (
                    <p className="mt-1 break-all font-mono text-[0.68rem] text-quiet">{member.clerk_user_id}</p>
                  )}
                </div>

                {isAdmin ? (
                  <div className="flex items-center gap-2">
                    <label className="sr-only" htmlFor={`role-${member.user_id}`}>
                      Role for {memberName(member)}
                    </label>
                    <select
                      id={`role-${member.user_id}`}
                      value={member.role}
                      disabled={members.busy !== null}
                      onChange={(e) =>
                        setPending({ kind: "role", member, role: e.target.value as OrganizationRole })
                      }
                      className={`${FIELD} w-auto py-2 text-[0.84rem]`}
                    >
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setPending({ kind: "remove", member })}
                      disabled={members.busy !== null}
                      aria-label={`Remove ${memberName(member)}`}
                      className="grid h-10 w-10 place-items-center border border-line text-quiet transition-colors hover:border-alert hover:text-alert disabled:opacity-45"
                    >
                      {rowBusy ? <Spinner className="h-4 w-4" /> : <Icon name="trash" className="h-4 w-4" />}
                    </button>
                  </div>
                ) : (
                  <Chip tone={member.role === "admin" ? "lime" : "neutral"}>{ROLE_LABEL[member.role]}</Chip>
                )}
              </li>
            );
          })}
        </ul>
        {!isAdmin && (
          <p className="mt-3 text-[0.82rem] text-quiet">
            Only organization admins can add members, change roles or remove people.
          </p>
        )}
      </section>

      {isAdmin && (
        <section aria-label="Add member" className="border border-line bg-paper p-4 sm:p-6">
          <h2 className="font-serif text-[1.4rem] leading-tight tracking-[-0.02em]">Add a member</h2>
          <form onSubmit={add} noValidate className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-start">
            <div>
              <label htmlFor={idInput} className="text-[0.82rem] font-semibold">
                Email address
              </label>
              <input
                id={idInput}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={adding}
                placeholder="name@company.com"
                aria-describedby={helpId}
                autoComplete="off"
                spellCheck={false}
                className={`${FIELD} mt-1.5`}
              />
              <p id={helpId} className="mt-1.5 text-[0.76rem] leading-relaxed text-quiet">
                The person must have signed in to ClauseSphere at least once. No invitation email is
                sent: they get access the next time they open the app.
              </p>
            </div>
            <div>
              <label htmlFor={roleInput} className="text-[0.82rem] font-semibold">
                Role
              </label>
              <select
                id={roleInput}
                value={role}
                onChange={(e) => setRole(e.target.value as OrganizationRole)}
                disabled={adding}
                className={`${FIELD} mt-1.5`}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button type="submit" disabled={adding} className={`btn btn-ink sm:mt-[1.65rem] ${BTN_ROW}`}>
              {adding ? <Spinner className="h-3.5 w-3.5 border-ivory/30 border-t-ivory" /> : <Icon name="plus" className="h-4 w-4" />}
              Add member
            </button>
          </form>
          {formError && (
            <div className="mt-4">
              <ErrorNotice error={{ message: formError, retryable: false }} />
            </div>
          )}
        </section>
      )}

      {pending && (
        <ConfirmDialog
          title={pending.kind === "role" ? "Change role?" : "Remove member?"}
          body={
            pending.kind === "role" ? (
              <>
                {memberName(pending.member)} will become{" "}
                <strong className="text-ink">{ROLE_LABEL[pending.role].toLowerCase()}</strong>.
                {pending.member.user_id === currentUserId && pending.role === "member" &&
                  " You will lose admin access to this organization."}
              </>
            ) : (
              <>
                {memberName(pending.member)} will lose access to this organization&apos;s documents.
                {pending.member.user_id === currentUserId && " This is your own membership."}
              </>
            )
          }
          confirmLabel={pending.kind === "role" ? "Change role" : "Remove"}
          danger={pending.kind === "remove"}
          busy={members.busy !== null}
          onConfirm={() => void confirm()}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}