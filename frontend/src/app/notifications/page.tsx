"use client";

import Link from "next/link";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { RequireAuth } from "@/components/require-auth";
import { Badge, Button, Card, EmptyState, LoadingState, PageContainer, PageHeader, Pagination } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { Page } from "@/lib/types";
import { notificationLink, notificationsChanged, type AppNotification } from "@/lib/types-notifications";
import { useApi } from "@/lib/use-api";

/** "BOOKING_CONFIRMED" -> "Booking confirmed" */
function typeLabel(type: string) {
  const text = type.toLowerCase().replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** GEN-01: all my notifications, newest first, 10 per page; mark one or all as read. */
function NotificationsList() {
  const [page, setPage] = useState(1);
  const { data, errors, loading, reload } = useApi<Page<AppNotification>>("/notifications", { page });
  const [busy, setBusy] = useState<string | null>(null);
  const [actionErrors, setActionErrors] = useState<string[]>([]);

  async function run(key: string, path: string) {
    setBusy(key);
    setActionErrors([]);
    try {
      await api.patch(path);
      reload();
      notificationsChanged();
    } catch (err) {
      setActionErrors(errorMessages(err));
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  if (!data?.items.length)
    return <EmptyState title="No notifications yet" description="Booking confirmations, cancellations, refunds and account changes will appear here." />;

  const anyUnread = data.items.some((n) => !n.read);

  // Opening a notification also marks it as read (no need to wait for it)
  function opened(n: AppNotification) {
    if (n.read) return;
    api.patch(`/notifications/${n._id}/read`).then(notificationsChanged, () => undefined);
  }

  return (
    <>
      <FormErrors messages={actionErrors} />
      {anyUnread && (
        <div className="mb-4 flex justify-end">
          <Button variant="outline" size="sm" loading={busy === "all"} onClick={() => run("all", "/notifications/read-all")}>
            Mark all as read
          </Button>
        </div>
      )}
      <div className="space-y-3">
        {data.items.map((n) => {
          const link = notificationLink(n);
          const body = (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={n.read ? "neutral" : "brand"}>{typeLabel(n.type)}</Badge>
                {!n.read && <span className="text-xs font-semibold uppercase tracking-wide text-brand-700">New</span>}
              </div>
              <p className={`mt-2 ${n.read ? "text-slate-600" : "font-medium text-slate-900"}`}>{n.message}</p>
              <p className="mt-1 text-xs text-slate-500">
                {formatDateTime(n.createdAt)}
                {link && <span className="ml-3 font-medium text-brand-700 group-hover:underline">{link.label} →</span>}
              </p>
            </>
          );
          return (
          <Card key={n._id} className={`transition hover:border-brand-300 ${n.read ? "" : "border-brand-300 bg-brand-50/40"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              {link ? (
                <Link href={link.href} onClick={() => opened(n)} className="group min-w-0 flex-1">{body}</Link>
              ) : (
                <div className="min-w-0 flex-1">{body}</div>
              )}
              {!n.read && (
                <Button variant="ghost" size="sm" loading={busy === n._id} onClick={() => run(n._id, `/notifications/${n._id}/read`)}>
                  Mark as read
                </Button>
              )}
            </div>
          </Card>
          );
        })}
      </div>
      <Pagination page={data.page} total={data.total} onPageChange={setPage} />
    </>
  );
}

export default function NotificationsPage() {
  return (
    <RequireAuth>
      <PageContainer size="md">
        <PageHeader title="Notifications" description="Updates about your bookings, refunds and account" />
        <NotificationsList />
      </PageContainer>
    </RequireAuth>
  );
}