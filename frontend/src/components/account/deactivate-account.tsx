"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, Card, CardTitle, ConfirmDialog, Input } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";

/**
 * ACC-12: deactivate my own account. One button opens a dialog that asks for the current password (GEN-03).
 * The backend refuses with 409 HAS_FUTURE_BOOKINGS while the user has upcoming confirmed bookings,
 * and admins cannot deactivate themselves (the section is hidden for them).
 */
export function DeactivateAccount() {
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  function open() {
    setPassword("");
    setErrors([]);
    setConfirming(true);
  }

  function close() {
    setConfirming(false);
    setPassword("");
    setErrors([]);
  }

  async function deactivate() {
    if (!password) {
      setErrors(["Enter your current password"]);
      return;
    }
    setBusy(true);
    setErrors([]);
    try {
      await api.patch("/users/me/deactivate", { password });
      // The backend already cleared the login cookies. A full page load starts the app logged out,
      // so the login guard of this page cannot redirect first and hide the message.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login?deactivated=1");
      return;
    } catch (err) {
      setErrors(errorMessages(err)); // wrong password (400) or upcoming bookings (409), shown inside the dialog
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mt-6 border-red-200">
      <CardTitle>Deactivate account</CardTitle>
      <p className="mt-2 text-sm text-slate-600">
        You will be logged out and will not be able to log in again. This is only possible when you have no upcoming
        confirmed bookings. Your past bookings, posts and reviews are kept.
      </p>
      <Button type="button" variant="outline" className="mt-4 border-red-300! text-red-700! hover:bg-red-50!" onClick={open}>
        Deactivate
      </Button>
      <ConfirmDialog open={confirming} danger loading={busy} confirmLabel="Deactivate"
        title="Enter your password to confirm"
        message={
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); deactivate(); }}>
            <p>You will be logged out immediately and cannot log in with this account again.</p>
            <FormErrors messages={errors} />
            <Input label="Current password" type="password" autoComplete="current-password" autoFocus
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </form>
        }
        onConfirm={deactivate} onCancel={close} />
    </Card>
  );
}