"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { FormErrors } from "@/components/form-errors";
import { Alert, Button, Input, LoadingState } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";

function ForgotPasswordForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSentMessage(null);
    setBusy(true);
    try {
      // ACC-07: always returns a generic response; link expires after 30 minutes
      const res = await api.post<{ message?: string }>("/auth/forgot-password", { email });
      setSentMessage(
        res?.message ?? "If an account with that email exists, a password reset link was sent.",
      );
    } catch (err) {
      setErrors(errorMessages(err)); // e.g. 429 rate limit or invalid email
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormErrors messages={errors} />
      {sentMessage && (
        <Alert tone="success" title="Check your inbox">
          <p className="mt-1">{sentMessage}</p>
          <p className="mt-1 text-xs">The reset link expires in 30 minutes and can only be used once.</p>
        </Alert>
      )}
      <Input
        label="Email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
      />
      <Button type="submit" loading={busy} className="w-full">
        Send reset link
      </Button>
    </form>
  );
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot password"
      subtitle="Enter your email address and we'll send you a link to reset your password."
    >
      <Suspense fallback={<LoadingState />}>
        <ForgotPasswordForm />
      </Suspense>
      <p className="mt-6 text-sm text-slate-600">
        Remembered your password?{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Back to log in
        </Link>
      </p>
    </AuthShell>
  );
}
