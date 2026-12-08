"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { FormErrors } from "@/components/form-errors";
import { Alert, Button, ButtonLink, Input, LoadingState } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";

function ResetPasswordForm() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const missingParams = !email || !token;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const local: string[] = [];
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(newPassword)) {
      local.push("Password must have at least 8 characters, including a letter and a digit");
    }
    if (newPassword !== confirmPassword) {
      local.push("Passwords do not match");
    }
    setErrors(local);
    if (local.length) return;

    setBusy(true);
    try {
      // ACC-07: consumes the single-use reset token and revokes active sessions
      await api.post("/auth/reset-password", { email, token, newPassword });
      setDone(true);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  if (missingParams) {
    return (
      <div className="space-y-4">
        <Alert tone="error" title="Invalid reset link">
          This password reset link is incomplete. Request a new one below.
        </Alert>
        <ButtonLink href="/forgot-password" className="w-full">
          Request a new reset link
        </ButtonLink>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4">
        <Alert tone="success" title="Password changed">
          Your password has been updated. You can now log in with your new password.
        </Alert>
        <ButtonLink href="/login" className="w-full">
          Go to log in
        </ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormErrors messages={errors} />
      <Input
        label="New password"
        type="password"
        required
        value={newPassword}
        hint="At least 8 characters, with a letter and a digit"
        onChange={(e) => setNewPassword(e.target.value)}
        autoComplete="new-password"
      />
      <Input
        label="Confirm new password"
        type="password"
        required
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        autoComplete="new-password"
      />
      <Button type="submit" loading={busy} className="w-full">
        Reset password
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Reset your password" subtitle="Choose a new password for your account.">
      <Suspense fallback={<LoadingState />}>
        <ResetPasswordForm />
      </Suspense>
      <p className="mt-6 text-sm text-slate-600">
        Need another link?{" "}
        <Link href="/forgot-password" className="font-medium text-brand-700 hover:underline">
          Forgot password
        </Link>
      </p>
    </AuthShell>
  );
}
