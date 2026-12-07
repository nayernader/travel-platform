"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, Card, CardTitle, ConfirmDialog, Input } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";

/**
 * ACC-12: deactivate my own account with my current password, after a confirmation (GEN-03).
 * The backend refuses with 409 HAS_FUTURE_BOOKINGS while the user has upcoming confirmed bookings,
 * and admins cannot deactivate themselves (the section is hidden for them).
 */
export function DeactivateAccount() {
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  function ask(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setConfirming(true);
  }

  async function deactivate() {
    setBusy(true);
    try {
      await api.patch("/users/me/deactivate", { password });
      // The backend already cleared the login cookies. A full page load starts the app logged out,
      // so the login guard of this page cannot redirect first and hide the message.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login?deactivated=1");
      return;
    } catch (err) {
      setConfirming(false);
      setErrors(errorMessages(err)); // wrong password (400) or upcoming bookings (409)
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
      <form onSubmit={ask} className="mt-4 space-y-4">
        <FormErrors messages={errors} />
        <Input label="Current password" type="password" required autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" variant="danger">Deactivate my account</Button>
      </form>
      <ConfirmDialog open={confirming} danger loading={busy} confirmLabel="Deactivate"
        title="Deactivate your account?"
        message="You will be logged out immediately and cannot log in with this account again."
        onConfirm={deactivate} onCancel={() => setConfirming(false)} />
    </Card>
  );
}