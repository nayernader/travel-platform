"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Alert, Button } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";

interface ResendResult {
  message?: string;
}

/**
 * ACC-02: inline alert with a "Resend verification email" button.
 * Works both for a logged-in unverified user (reads user.email from AuthContext)
 * and right after registration on /login?registered=1&email=... (via the email prop).
 */
export function VerifyEmailBanner({
  email: emailProp,
  tone = "warning",
  message,
  className = "",
}: {
  email?: string;
  tone?: "warning" | "info";
  message?: string;
  className?: string;
}) {
  const { user, reloadUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isLoggedInUnverified = Boolean(user && user.emailVerified === false);
  const targetEmail = emailProp ?? (isLoggedInUnverified ? user?.email : undefined);

  if (!targetEmail) return null;

  async function resend() {
    if (!targetEmail) return;
    setBusy(true);
    setSent(null);
    setError(null);
    try {
      const res = await api.post<ResendResult>("/auth/resend-verification", { email: targetEmail });
      setSent(res?.message ?? "A new verification link has been sent to your email.");
    } catch (err) {
      setError(errorMessages(err).join(" "));
    } finally {
      setBusy(false);
    }
  }

  async function refreshStatus() {
    setChecking(true);
    setError(null);
    try {
      await reloadUser();
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className={className}>
      <Alert tone={tone} title={tone === "warning" ? "Email not verified" : "Check your email"}>
        <p className="mt-1">
          {message ??
            "Please verify your email address before booking flights or hotels. The link expires after 15 minutes."}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" loading={busy} onClick={resend}>
            Resend verification email
          </Button>
          {isLoggedInUnverified && (
            <Button type="button" size="sm" variant="ghost" loading={checking} onClick={refreshStatus}>
              I&apos;ve verified it
            </Button>
          )}
        </div>
        {sent && <p className="mt-2 font-medium text-green-800">{sent}</p>}
        {error && <p className="mt-2 font-medium text-red-800">{error}</p>}
      </Alert>
    </div>
  );
}

/**
 * ACC-02: slim global reminder shown directly below the navbar whenever the logged-in user
 * has an unverified email, giving them one-click access to resend the verification email.
 */
export function VerifyEmailBar() {
  const { user, reloadUser } = useAuth();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  if (!user || user.emailVerified !== false || dismissed) return null;

  async function resend() {
    if (!user) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await api.post<ResendResult>("/auth/resend-verification", { email: user.email });
      setStatus({
        kind: "ok",
        text: res?.message ?? "Verification email sent. Check your inbox.",
      });
    } catch (err) {
      setStatus({ kind: "err", text: errorMessages(err).join(" ") });
    } finally {
      setBusy(false);
    }
  }

  async function refreshStatus() {
    setChecking(true);
    try {
      await reloadUser();
    } finally {
      setChecking(false);
    }
  }

  const overlay = pathname === "/";

  return (
    <div
      role="status"
      className={`border-b border-amber-200 bg-amber-50/95 text-amber-950 backdrop-blur-sm ${
        overlay ? "fixed inset-x-0 top-16 z-30 shadow-sm" : ""
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong>Verify your email</strong> ({user.email}) to book flights and hotels.
          </span>
          {status && (
            <span className={status.kind === "ok" ? "font-medium text-green-800" : "font-medium text-red-700"}>
              {status.text}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" loading={busy} onClick={resend}>
            Resend verification email
          </Button>
          <Button type="button" size="sm" variant="ghost" loading={checking} onClick={refreshStatus}>
            Refresh
          </Button>
          <button
            type="button"
            aria-label="Dismiss verification reminder"
            onClick={() => setDismissed(true)}
            className="rounded p-1 text-amber-900/70 transition hover:bg-amber-200/60 hover:text-amber-950"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
