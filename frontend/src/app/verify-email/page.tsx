"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { FormErrors } from "@/components/form-errors";
import { Alert, Button, ButtonLink, Input, LoadingState } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";

function VerifyEmailContent() {
  const params = useSearchParams();
  const { user, reloadUser } = useAuth();

  const urlEmail = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const hasLinkToken = Boolean(urlEmail && token);

  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [verifyErrors, setVerifyErrors] = useState<string[]>([]);

  const [emailInput, setEmailInput] = useState<string | null>(null);
  const email = emailInput ?? (urlEmail || user?.email || "");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendErrors, setResendErrors] = useState<string[]>([]);

  async function onVerify() {
    setVerifyErrors([]);
    setVerifying(true);
    try {
      await api.post("/auth/verify-email", { email: urlEmail, token });
      setVerified(true);
      if (user) await reloadUser();
    } catch (err) {
      setVerifyErrors(errorMessages(err));
    } finally {
      setVerifying(false);
    }
  }

  async function onResend(e: React.FormEvent) {
    e.preventDefault();
    setResendErrors([]);
    setResendMessage(null);
    setResending(true);
    try {
      const res = await api.post<{ message?: string }>("/auth/resend-verification", { email });
      setResendMessage(
        res?.message ?? "If the account exists and is not verified, a new verification link was sent.",
      );
    } catch (err) {
      setResendErrors(errorMessages(err));
    } finally {
      setResending(false);
    }
  }

  if (verified) {
    return (
      <div className="space-y-4">
        <Alert tone="success" title="Email verified">
          Your email address has been verified. You can now book flights and hotels.
        </Alert>
        <ButtonLink href={user ? "/" : "/login"} className="w-full">
          {user ? "Continue to home" : "Go to log in"}
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {hasLinkToken && (
        <div className="space-y-4">
          <FormErrors messages={verifyErrors} />
          <p className="text-sm text-slate-600">
            Click below to confirm <span className="font-medium text-slate-900">{urlEmail}</span>.
          </p>
          <Button type="button" loading={verifying} onClick={onVerify} className="w-full">
            Verify email
          </Button>
        </div>
      )}

      {(!hasLinkToken || verifyErrors.length > 0) && (
        <form onSubmit={onResend} className={hasLinkToken ? "space-y-4 border-t border-slate-200 pt-5" : "space-y-4"}>
          {hasLinkToken && (
            <p className="text-sm text-slate-600">Need a fresh link? Request a new verification email below.</p>
          )}
          <FormErrors messages={resendErrors} />
          {resendMessage && <Alert tone="success">{resendMessage}</Alert>}
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmailInput(e.target.value)}
            autoComplete="email"
            hint="You can request a new verification email once per minute."
          />
          <Button type="submit" loading={resending} className="w-full">
            Resend verification email
          </Button>
        </form>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Verify your email"
      subtitle="Confirm your email address or request a new verification link."
    >
      <Suspense fallback={<LoadingState />}>
        <VerifyEmailContent />
      </Suspense>
      <p className="mt-6 text-sm text-slate-600">
        Back to <Link href="/login" className="font-medium text-brand-700 hover:underline">Log in</Link>
      </p>
    </AuthShell>
  );
}
