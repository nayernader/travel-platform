"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { VerifyEmailBanner } from "@/components/account/verify-email-banner";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Button, Input, LoadingState } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { errorMessages } from "@/lib/api";
import { homeFor, safeNext } from "@/lib/roles";

function LoginForm() {
  const { login, sessionExpired } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const deactivated = params.get("deactivated") === "1";
  const registered = params.get("registered") === "1";
  const initialEmail = params.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      const user = await login(email, password);
      // ACC-10: back to the page that needed login; otherwise the role's home page (ACC-04)
      router.push(user.mustChangePassword ? "/change-password" : next ?? homeFor(user.role));
    } catch (err) {
      setErrors(errorMessages(err)); // wrong password, locked (ACC-05), suspended...
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* ACC-06 and ACC-12 */}
      {sessionExpired && <Alert tone="warning">Your session expired after 30 minutes without activity. Please log in again.</Alert>}
      {deactivated && <Alert tone="info">Your account has been deactivated. You have been logged out.</Alert>}
      {/* ACC-02: post-registration prompt with one-click resend */}
      {registered && (
        initialEmail ? (
          <VerifyEmailBanner
            tone="info"
            email={initialEmail}
            message="Account created. Check your email for a verification link before booking flights or hotels."
          />
        ) : (
          <Alert tone="info">
            Account created. Check your email for a verification link, or{" "}
            <Link href="/verify-email" className="font-medium underline">resend it</Link>.
          </Alert>
        )
      )}
      <FormErrors messages={errors} />
      <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <div className="space-y-1.5">
        <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password" />
        {/* ACC-07 */}
        <div className="flex justify-end">
          <Link
            href={email ? `/forgot-password?email=${encodeURIComponent(email)}` : "/forgot-password"}
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </div>
      <Button type="submit" loading={busy} className="w-full">Log in</Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your bookings and trips.">
      <Suspense fallback={<LoadingState />}>
        <LoginForm />
      </Suspense>
      <div className="mt-6 space-y-2 text-sm text-slate-600">
        <p>
          No account yet? <Link href="/register" className="font-medium text-brand-700 hover:underline">Create one</Link>
        </p>
        <p>
          Need to verify your email?{" "}
          <Link href="/verify-email" className="font-medium text-brand-700 hover:underline">Resend verification email</Link>
        </p>
      </div>
    </AuthShell>
  );
}
