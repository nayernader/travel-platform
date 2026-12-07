"use client";

import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import type { AdminAccount } from "@/lib/types-admin";

interface ResetResult {
  userId: string;
  email: string;
  temporaryPassword: string;
  mustChangePassword: boolean;
  message: string;
}

/**
 * ACC-07a: the admin resets a user's or moderator's password to a temporary one (after a confirmation, GEN-03).
 * The temporary password is shown ONCE; the user must change it at the next login (ACC-13).
 * Admin and deactivated accounts cannot be reset (the backend refuses too).
 */
export function ResetPasswordButton({ account, onError }: {
  account: Pick<AdminAccount, "_id" | "name" | "email" | "role" | "status">;
  onError: (messages: string[]) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ResetResult | null>(null);
  const [copied, setCopied] = useState(false);
  if (account.role === "admin" || account.status === "deactivated") return null;

  async function reset() {
    setBusy(true);
    try {
      const res = await api.patch<ResetResult>(`/admin/users/${account._id}/reset-password`);
      setConfirming(false);
      setCopied(false);
      setResult(res);
    } catch (err) {
      setConfirming(false);
      onError(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.temporaryPassword);
      setCopied(true);
    } catch {
      setCopied(false); // clipboard blocked: the admin can still select the text
    }
  }

  return (
    <>
      <Button size="sm" variant="outline"  className="whitespace-nowrap" onClick={() => setConfirming(true)}>Reset password</Button>
      <ConfirmDialog open={confirming} loading={busy} confirmLabel="Reset password"
        title={`Reset the password of ${account.name}?`}
        message={`${account.email} gets a temporary password and must choose a new one at the next login. Their current password stops working.`}
        onConfirm={reset} onCancel={() => setConfirming(false)} />
      <ConfirmDialog open={!!result} confirmLabel="Done"
        title="Temporary password"
        message={
          <div className="space-y-3">
            <p>Give this password to <b>{result?.email}</b> privately. It is shown only once.</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 select-all rounded-lg bg-slate-100 px-3 py-2 font-mono text-base text-slate-900">
                {result?.temporaryPassword}
              </code>
              <Button size="sm" variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
            </div>
          </div>
        }
        onConfirm={() => setResult(null)} onCancel={() => setResult(null)} />
    </>
  );
}
