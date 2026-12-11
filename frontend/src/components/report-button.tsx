"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog, Textarea } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { loginUrl } from "@/lib/roles";

export type ReportTarget = "post" | "comment" | "review" | "itinerary";

/**
 * GEN-09: report a post, comment, review or itinerary with a reason, once per item.
 *   <ReportButton type="review" id={review._id} />
 * A guest goes to login and comes back (ACC-10). A second report shows the backend's message.
 * Only travellers (role "user") can report, so it is not shown to admins and moderators.
 */
export function ReportButton({ type, id, ownerId, className = "" }: { type: ReportTarget; id: string; ownerId?: string; className?: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (user && user.role !== "user") return null;
  if (user && ownerId && user.id === ownerId) return null;

  function start() {
    if (!user) return router.push(loginUrl(pathname));
    setReason("");
    setReasonError(undefined);
    setErrors([]);
    setOpen(true);
  }

  async function submit() {
    const text = reason.trim();
    if (text.length < 3) return setReasonError("Please give a reason (at least 3 characters)");
    if (text.length > 500) return setReasonError("At most 500 characters");
    setReasonError(undefined);
    setBusy(true);
    setErrors([]);
    try {
      await api.post("/reports", { targetType: type, targetId: id, reason: text });
      setSent(true);
      setOpen(false);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={sent ? "rounded-full !border-emerald-200 !bg-emerald-50 !text-emerald-800 hover:!bg-emerald-50" : className}
        disabled={sent}
        onClick={start}
        aria-live="polite"
      >
        {sent ? <><span aria-hidden="true">✓</span> Report sent</> : "Report"}
      </Button>
      <ConfirmDialog open={open} title={`Report this ${type}`} confirmLabel="Send report" loading={busy}
        onConfirm={submit} onCancel={() => setOpen(false)}
        message={
          <div className="space-y-3">
            <p>An admin will review it. You can report an item only once.</p>
            <FormErrors messages={errors} />
            <Textarea label="Reason" required maxLength={500} value={reason} error={reasonError}
              hint={`${reason.trim().length}/500`} onChange={(e) => setReason(e.target.value)} />
          </div>
        } />
    </>
  );
}
