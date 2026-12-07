"use client";

import { useState } from "react";
import { ContentPreview } from "@/components/admin/content-preview";
import { FormErrors } from "@/components/form-errors";
import { Alert, Badge, Button, Card, CardTitle, ConfirmDialog, EmptyState, Input, LoadingState, PageHeader, Pagination, Select } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { AdminReport, ReportAction, ReportTargetType } from "@/lib/types-admin";
import { useApi } from "@/lib/use-api";

const TYPES: ReportTargetType[] = ["post", "comment", "review", "itinerary"];

const ACTION_TEXT: Record<ReportAction, { title: string; message: string; label: string; done: string }> = {
  dismiss: { title: "Dismiss this report?", message: "The content stays as it is and the report is closed.", label: "Dismiss", done: "Report dismissed." },
  hide: { title: "Hide this content?", message: "Only its author and admins will see it. Other open reports on it are closed and the author is notified.", label: "Hide content", done: "Content hidden and report closed." },
  delete: { title: "Delete this content?", message: "It is removed for everyone (a post also loses its comments). This cannot be undone.", label: "Delete content", done: "Content deleted and report closed." },
};

interface Pending {
  action: ReportAction;
  reportId?: string; // resolving a report; without it the action is direct (GEN-10)
  type: ReportTargetType;
  targetId: string;
}

/** GEN-10: hide or delete any post, comment, review or itinerary directly, by its id. */
function DirectModeration({ onAsk }: { onAsk: (p: Pending) => void }) {
  const [type, setType] = useState<ReportTargetType>("post");
  const [id, setId] = useState("");
  const [shown, setShown] = useState<{ type: ReportTargetType; id: string } | null>(null);
  const [error, setError] = useState<string>();

  function look(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[a-f0-9]{24}$/i.test(id.trim())) return setError("Paste the content id (24 characters)");
    setError(undefined);
    setShown({ type, id: id.trim() });
  }

  return (
    <Card>
      <CardTitle>Moderate any content</CardTitle>
      <p className="mt-1 text-sm text-slate-600">Hide or delete a post, comment, review or itinerary directly, without a report.</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-4 sm:items-end" onSubmit={look}>
        <Select label="Type" value={type} onChange={(e) => { setType(e.target.value as ReportTargetType); setShown(null); }}>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
        <Input className="sm:col-span-2" label="Id" value={id} error={error} onChange={(e) => { setId(e.target.value); setShown(null); }} />
        <Button type="submit" variant="outline">Look up</Button>
      </form>
      {shown && (
        <div className="mt-4 space-y-3">
          <ContentPreview key={`${shown.type}-${shown.id}`} type={shown.type} id={shown.id} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => onAsk({ action: "hide", type: shown.type, targetId: shown.id })}>Hide</Button>
            <Button size="sm" variant="danger" onClick={() => onAsk({ action: "delete", type: shown.type, targetId: shown.id })}>Delete</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** GEN-10: open reports (GEN-09), oldest first: dismiss, hide the content or delete it. */
export default function AdminReportsPage() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const [directRound, setDirectRound] = useState(0);
  const { data, errors, loading, reload } = useApi<Page<AdminReport>>("/admin/reports", { page });

  // An action can close several reports at once: if this page is now empty, step back
  if (data && !data.items.length && page > 1) setPage(page - 1);

  async function run() {
    if (!pending) return;
    setBusy(true);
    setNotice(null);
    setActionErrors([]);
    try {
      if (pending.reportId) {
        await api.patch(`/admin/reports/${pending.reportId}`, { action: pending.action });
      } else if (pending.action === "hide") {
        await api.patch(`/admin/content/${pending.type}/${pending.targetId}/hide`);
      } else {
        await api.delete(`/admin/content/${pending.type}/${pending.targetId}`);
      }
      setNotice(pending.reportId ? ACTION_TEXT[pending.action].done : `The ${pending.type} was ${pending.action === "hide" ? "hidden" : "deleted"}.`);
      setOpen(null);
      if (!pending.reportId) setDirectRound((n) => n + 1); // clears the looked-up content
      reload();
    } catch (err) {
      setActionErrors(errorMessages(err));
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const text = pending ? ACTION_TEXT[pending.action] : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Open reports from travellers, oldest first. Hidden content stays visible to its author and admins." />
      <div className="space-y-3">
        {notice && <Alert tone="success">{notice}</Alert>}
        <FormErrors messages={actionErrors} />
      </div>

      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && !data.items.length && (
        <EmptyState title="No open reports" description="All caught up. You can still moderate any content directly below." />
      )}

      <div className="space-y-3">
        {data?.items.map((r) => (
          <Card key={r._id}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="warning">{r.targetType}</Badge>
                  <span className="text-sm text-slate-500">{formatDateTime(r.createdAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-slate-800">&ldquo;{r.reason}&rdquo;</p>
                <p className="mt-1 text-sm text-slate-500">
                  Reported by {r.reporter?.name ?? "a deleted user"}{r.reporter?.email ? ` (${r.reporter.email})` : ""}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => setOpen(open === r._id ? null : r._id)}>
                  {open === r._id ? "Hide preview" : "View content"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setPending({ action: "dismiss", reportId: r._id, type: r.targetType, targetId: r.targetId })}>Dismiss</Button>
                <Button size="sm" variant="outline" onClick={() => setPending({ action: "hide", reportId: r._id, type: r.targetType, targetId: r.targetId })}>Hide</Button>
                <Button size="sm" variant="danger" onClick={() => setPending({ action: "delete", reportId: r._id, type: r.targetType, targetId: r.targetId })}>Delete</Button>
              </div>
            </div>
            {open === r._id && <div className="mt-4"><ContentPreview type={r.targetType} id={r.targetId} /></div>}
          </Card>
        ))}
      </div>
      {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}

      <DirectModeration key={directRound} onAsk={setPending} />

      <ConfirmDialog open={!!pending} danger={pending?.action !== "dismiss"} loading={busy} onConfirm={run} onCancel={() => setPending(null)}
        title={text?.title ?? ""} message={text?.message} confirmLabel={text?.label} />
    </div>
  );
}
