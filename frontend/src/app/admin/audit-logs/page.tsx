"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Badge, Card, EmptyState, LoadingState, PageHeader, Pagination } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import type { Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** One row of GET /api/admin/audit-logs (GEN-07). actorId is the admin, with name and email. */
interface AuditLogEntry {
  _id: string;
  actorId: { _id: string; name: string; email: string } | string | null;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  createdAt: string;
}

const DANGER = ["USER_SUSPENDED", "CONTENT_DELETED", "CONTENT_HIDDEN", "PROVIDER_DEACTIVATED"];
const GOOD = ["USER_REACTIVATED", "PROVIDER_REACTIVATED", "MODERATOR_CREATED"];

/** "PASSWORD_RESET_BY_ADMIN" -> "Password reset by admin" */
function actionLabel(action: string) {
  const text = action.toLowerCase().replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function actor(entry: AuditLogEntry) {
  if (!entry.actorId) return { name: "Unknown admin", email: "" };
  if (typeof entry.actorId === "string") return { name: "Admin", email: entry.actorId };
  return { name: entry.actorId.name, email: entry.actorId.email };
}

/** Small "key: value" list for the details object (reason, old status, ...). */
function Details({ details }: { details?: Record<string, unknown> }) {
  const entries = Object.entries(details ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (!entries.length) return <span className="text-slate-400">-</span>;
  return (
    <ul className="space-y-0.5">
      {entries.map(([k, v]) => (
        <li key={k}><span className="text-slate-500">{k}:</span> {typeof v === "object" ? JSON.stringify(v) : String(v)}</li>
      ))}
    </ul>
  );
}

/** GEN-07: every admin action (who, what, on which item, when), newest first, read-only. */
export default function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const { data, errors, loading } = useApi<Page<AuditLogEntry>>("/admin/audit-logs", { page });

  return (
    <div>
      <PageHeader title="Audit log" description="Every admin action, newest first. Records cannot be edited or deleted." />
      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && !data.items.length && (
        <EmptyState title="No admin actions yet" description="Suspensions, password resets, moderation and provider changes will be recorded here." />
      )}
      {data && data.items.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((e) => {
                const a = actor(e);
                return (
                  <tr key={e._id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(e.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{a.name}</p>
                      <p className="text-xs text-slate-500">{a.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={DANGER.includes(e.action) ? "danger" : GOOD.includes(e.action) ? "success" : "brand"}>
                        {actionLabel(e.action)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <p className="capitalize text-slate-900">{e.targetType}</p>
                      {e.targetId && <p className="font-mono text-xs text-slate-500">{e.targetId}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700"><Details details={e.details} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}
    </div>
  );
}
