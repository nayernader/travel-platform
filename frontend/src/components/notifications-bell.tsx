"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { Page } from "@/lib/types";
import { NOTIFICATIONS_CHANGED, notificationLink, notificationsChanged, type AppNotification } from "@/lib/types-notifications";

const REFRESH_MS = 60_000;

/**
 * GEN-01: bell with the unread count and a dropdown of the 5 latest notifications.
 * The count refreshes every minute, on every page change and when notifications are read anywhere.
 */
export function NotificationsBell({ transparent = false }: { transparent?: boolean }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const loggedIn = !!user;

  // Unread count: now, on page change, every minute, and when someone marks notifications as read
  useEffect(() => {
    if (!loggedIn) return;
    let active = true;
    const load = () =>
      api.get<{ count: number }>("/notifications/unread-count")
        .then((r) => active && setUnread(r.count))
        .catch(() => undefined); // a failed count is not worth an error on every page
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED, load);
    };
  }, [loggedIn, pathname]);

  // Close the dropdown when clicking outside it
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  if (!user) return null;

  async function loadLatest() {
    setItems(null);
    setError(null);
    try {
      const page = await api.get<Page<AppNotification>>("/notifications", { page: 1 });
      setItems(page.items.slice(0, 5));
    } catch (err) {
      setError(errorMessages(err)[0]);
    }
  }

  function toggle() {
    if (open) return setOpen(false);
    setOpen(true);
    void loadLatest();
  }

    // Opening a notification closes the list and marks it as read
  function opened(n: AppNotification) {
    setOpen(false);
    if (n.read) return;
    api.patch(`/notifications/${n._id}/read`).then(notificationsChanged, () => undefined);
  }

  async function markAll() {
    try {
      await api.patch("/notifications/read-all");
      await loadLatest();
    } catch (err) {
      setError(errorMessages(err)[0]);
    } finally {
      notificationsChanged();
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <button type="button" onClick={toggle} aria-label={`Notifications, ${unread} unread`} aria-expanded={open}
        className={`relative rounded-full p-2 transition ${transparent ? "text-white hover:bg-white/15" : "text-stone-700 hover:bg-stone-100"}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-600 px-1 text-[10px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-stone-200 bg-white text-slate-800 shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <p className="font-semibold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-xs font-medium text-brand-700 hover:underline">Mark all as read</button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {!items && !error && <li className="px-4 py-6 text-center text-sm text-slate-500">Loading…</li>}
            {error && <li className="px-4 py-6 text-center text-sm text-red-700">{error}</li>}
            {items && !items.length && <li className="px-4 py-6 text-center text-sm text-slate-500">You have no notifications yet.</li>}
                        {items?.map((n) => {
              const link = notificationLink(n);
              const body = (
                <>
                  <p className={n.read ? "text-slate-600" : "font-medium text-slate-900"}>{n.message}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDateTime(n.createdAt)}
                    {link && <span className="ml-2 font-medium text-brand-700">{link.label} →</span>}
                  </p>
                </>
              );
              const rowClass = `block border-b border-stone-100 px-4 py-3 text-sm ${n.read ? "" : "bg-brand-50"}`;
              return (
                <li key={n._id}>
                  {link ? (
                    <Link href={link.href} onClick={() => opened(n)} className={`${rowClass} hover:bg-stone-50`}>{body}</Link>
                  ) : (
                    <div className={rowClass}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <Link href="/notifications" onClick={() => setOpen(false)}
            className="block bg-stone-50 px-4 py-3 text-center text-sm font-medium text-brand-700 hover:bg-stone-100">
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
