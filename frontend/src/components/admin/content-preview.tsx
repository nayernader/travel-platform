"use client";

import { FormErrors } from "@/components/form-errors";
import { Badge, LoadingState } from "@/components/ui";
import type { AdminContent, ReportTargetType } from "@/lib/types-admin";
import { useApi } from "@/lib/use-api";

function text(v: unknown) {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
}

/** GEN-10: what was reported, loaded from GET /admin/content/:type/:id (hidden content is visible to admins). */
export function ContentPreview({ type, id }: { type: ReportTargetType; id: string }) {
  const { data, errors, loading } = useApi<AdminContent>(`/admin/content/${type}/${id}`);
  if (loading) return <LoadingState label="Loading content…" />;
  if (errors || !data) return <FormErrors messages={errors ?? ["Content not found"]} />;

  const c = data.content;
  const owner = c.author ?? c.user;
  const title = text(c.title);
  const body = type === "review"
    ? `${text(c.rating) ? `${text(c.rating)}/5 · ` : ""}${text(c.comment)}`
    : text(c.body) || text(c.text) || text(c.description);
  const shortBody = body.length > 400 ? `${body.slice(0, 397)}...` : body;

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{type}</Badge>
        {c.hidden && <Badge tone="danger">Hidden by an admin</Badge>}
        {owner && <span className="text-slate-600">by {owner.name ?? "unknown"}{owner.email ? ` (${owner.email})` : ""}</span>}
        <span className="text-slate-500">· {data.openReports.length} open report(s)</span>
      </div>
      {title && <p className="font-semibold text-slate-900">{title}</p>}
      {shortBody && <p className="whitespace-pre-line text-slate-700">{shortBody}</p>}
    </div>
  );
}
