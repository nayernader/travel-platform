"use client";

import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import type { AccountStatusResult, AdminAccount } from "@/lib/types-admin";

/**
 * ACC-15 (moderators) and ACC-16 (users): suspend or reactivate an account, after a confirmation (GEN-03).
 * Admin and deactivated accounts cannot be changed here (the backend refuses too).
 */
export function AccountStatusButton({ account, onDone, onError }: {
  account: Pick<AdminAccount, "_id" | "name" | "email" | "role" | "status">;
  onDone: (result: AccountStatusResult, message: string) => void;
  onError: (messages: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (account.role === "admin" || account.status === "deactivated") return null;

  const suspend = account.status === "active";

  async function run() {
    setBusy(true);
    try {
      const res = await api.patch<AccountStatusResult>(`/admin/accounts/${account._id}/${suspend ? "suspend" : "reactivate"}`);
      setOpen(false);
      onDone(res, suspend ? `${account.name} was suspended.` : `${account.name} was reactivated.`);
    } catch (err) {
      setOpen(false);
      onError(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size="sm" variant={suspend ? "danger" : "outline"} onClick={() => setOpen(true)}>
        {suspend ? "Suspend" : "Reactivate"}
      </Button>
      <ConfirmDialog open={open} danger={suspend} loading={busy} onConfirm={run} onCancel={() => setOpen(false)}
        title={suspend ? `Suspend ${account.name}?` : `Reactivate ${account.name}?`}
        confirmLabel={suspend ? "Suspend" : "Reactivate"}
        message={suspend
          ? `${account.email} will not be able to log in. Existing bookings stay valid and their content stays visible.`
          : `${account.email} will be able to log in again.`} />
    </>
  );
}
