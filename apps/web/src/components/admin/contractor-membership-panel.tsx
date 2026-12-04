"use client";

import { BuildingIcon, LinkIcon, UnlinkIcon } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/client";
import { linkAdminUserContractor } from "@/lib/admin-users/api";
import type { AdminUserRecord } from "@/lib/admin-users/types";
import { fetchContractors } from "@/lib/contractors/api";
import { EMPTY_LIST_STATE } from "@/lib/contractors/list-query";

/** Plain-language message for each failure the link API can return. Never exposes internals. */
export function membershipErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return "You are not authorised to change contractor organisation membership.";
    if (error.status === 404) return "That organisation is not available for this account (it may belong to another agency).";
    if (error.status === 409) return "This change was refused: the account or organisation is not eligible, or the record changed. Refresh and try again.";
    if (error.status === 400) return "The request was incomplete. Choose an organisation and give a reason of at least 5 characters.";
  }
  return "Membership could not be updated right now. Try again shortly.";
}

/**
 * Contractor organisation membership for one CONTRACTOR account. Membership is explicit and audited: it is never inferred from
 * email or name, and changing it ends the account's current sessions. Only SUPER_ADMIN and GOV_ADMIN see the controls.
 */
export function ContractorMembershipPanel({
  user,
  canManage,
  onUpdated,
}: {
  user: AdminUserRecord;
  canManage: boolean;
  onUpdated: (user: AdminUserRecord, message: string) => void;
}) {
  const queryClient = useQueryClient();
  const [choice, setChoice] = useState("");
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState<"link" | "unlink" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const organisations = useQuery({
    queryKey: ["admin", "users", "contractor-options", user.agencyId],
    queryFn: () => fetchContractors({ ...EMPTY_LIST_STATE, status: ["ACTIVE"], agencyId: user.agencyId ?? "", limit: 50 }),
    enabled: canManage && user.roleKey === "CONTRACTOR",
    staleTime: 30_000,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: (next: string | null) => linkAdminUserContractor(user.id, { revision: user.revision, contractorId: next, reason: reason.trim() }),
    onSuccess: (updated) => {
      setConfirm(null);
      setError(null);
      setReason("");
      setChoice("");
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      onUpdated(
        updated,
        updated.contractorName
          ? `${updated.email} is now a member of ${updated.contractorName}. Their sessions were ended and the change is in the audit log.`
          : `${updated.email} was removed from their contractor organisation and now has no project access.`,
      );
    },
    onError: (e) => {
      setConfirm(null);
      setError(membershipErrorMessage(e));
    },
  });

  if (user.roleKey !== "CONTRACTOR") return null;
  const options = (organisations.data?.rows ?? []).filter((row) => row.status === "ACTIVE");
  const reasonOk = reason.trim().length >= 5;
  const target = options.find((o) => o.id === choice);

  return (
    <section data-slot="contractor-membership" aria-label="Contractor organisation membership" className="flex flex-col gap-2 border-t border-border pt-3">
      <span className="text-xs font-semibold text-text-secondary">3. Contractor Organisation Membership</span>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-[var(--surface-secondary,var(--surface-muted))] p-3 text-xs">
        <BuildingIcon className="size-4 shrink-0 text-text-muted" aria-hidden="true" />
        {user.contractorName ? (
          <span>
            Member of <strong className="text-text">{user.contractorName}</strong>
          </span>
        ) : (
          <span>
            <strong className="text-text">Not linked.</strong> This account has no project access until an organisation is assigned.
          </span>
        )}
      </div>

      {!canManage ? (
        <p className="text-xs text-text-secondary">Only Super Administrators and Government Administrators can change organisation membership.</p>
      ) : (
        <>
          <label className="flex flex-col gap-1 text-xs font-semibold text-text">
            Organisation
            <select
              aria-label="Contractor organisation"
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
              className="h-9 rounded border border-border bg-surface px-2.5 text-xs"
              disabled={organisations.isPending}
            >
              <option value="">{organisations.isPending ? "Loading organisations…" : "Select an active organisation"}</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} · {o.registrationNumber}
                </option>
              ))}
            </select>
          </label>
          {organisations.isError ? <p role="alert" className="text-xs text-status-danger-fg">Organisations could not be loaded.</p> : null}
          {!organisations.isPending && options.length === 0 && !organisations.isError ? (
            <p className="text-xs text-text-secondary">No active organisation registered by this account&apos;s agency is available.</p>
          ) : null}
          <label className="flex flex-col gap-1 text-xs font-semibold text-text">
            Reason (recorded in the audit log)
            <input
              aria-label="Membership change reason"
              value={reason}
              maxLength={300}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Site engineer employed by this contractor (verified)"
              className="h-9 rounded border border-border bg-surface px-2.5 text-xs font-normal"
            />
          </label>
          {error ? <p role="alert" className="text-xs text-status-danger-fg">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            {user.contractorId ? (
              <button
                type="button"
                disabled={!reasonOk || mutation.isPending}
                onClick={() => setConfirm("unlink")}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-status-danger-border bg-status-danger-bg px-3 text-xs font-semibold text-status-danger-fg disabled:opacity-50"
              >
                <UnlinkIcon className="size-3.5" aria-hidden="true" />
                Remove membership
              </button>
            ) : null}
            <button
              type="button"
              disabled={!choice || !reasonOk || mutation.isPending || choice === user.contractorId}
              onClick={() => setConfirm("link")}
              className="inline-flex h-8 items-center gap-1.5 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
            >
              <LinkIcon className="size-3.5" aria-hidden="true" />
              {user.contractorId ? "Change organisation" : "Link to organisation"}
            </button>
          </div>
          {confirm ? (
            <div role="dialog" aria-label="Confirm membership change" className="flex flex-col gap-2 rounded border border-status-warning-border bg-status-warning-bg p-3 text-xs text-status-warning-fg">
              <p>
                {confirm === "link"
                  ? `Link ${user.email} to ${target?.name ?? "the selected organisation"}? They will be able to read that organisation's assigned projects. Their current sessions will end.`
                  : `Remove ${user.email} from ${user.contractorName ?? "their organisation"}? They will lose all project access and their sessions will end.`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate(confirm === "link" ? choice : null)}
                  className="rounded bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                >
                  Confirm
                </button>
                <button type="button" onClick={() => setConfirm(null)} className="rounded border border-border bg-surface px-3 py-1 text-xs text-text">
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
