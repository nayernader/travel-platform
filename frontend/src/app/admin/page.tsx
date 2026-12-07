"use client";

import Link from "next/link";
import { Card, PageHeader, Spinner } from "@/components/ui";
import type { Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** One count from the total of a paginated admin list (page 1 is enough). */
function Count({ path, query, label, href, hint }: {
  path: string;
  query?: Record<string, string>;
  label: string;
  href: string;
  hint: string;
}) {
  const { data, errors, loading } = useApi<Page<unknown>>(path, query);
  return (
    <Link href={href} className="block">
      <Card className="h-full transition-colors hover:border-brand-300">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="mt-2 text-3xl font-semibold text-slate-900">
          {loading ? <Spinner size="sm" /> : errors ? "-" : data?.total ?? 0}
        </p>
        <p className="mt-1 text-xs text-slate-500">{errors ? errors[0] : hint}</p>
      </Card>
    </Link>
  );
}

const SHORTCUTS = [
  { href: "/admin/accounts", label: "Accounts", text: "Search, suspend and reactivate travellers and moderators." },
  { href: "/admin/moderators", label: "Moderators", text: "Create an airline or hotel moderator." },
  { href: "/admin/providers", label: "Airlines & hotels", text: "Create, deactivate and reactivate providers." },
  { href: "/admin/bookings", label: "Bookings", text: "Every flight and hotel booking, read-only." },
  { href: "/admin/reports", label: "Reports", text: "Dismiss reports, hide or delete content." },
  { href: "/admin/audit-logs", label: "Audit log", text: "Every admin action." },
];

/** Admin overview: counts and shortcuts to the admin pages. */
export default function AdminOverviewPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Overview" description="Platform at a glance. Click a number to open the list." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Count path="/admin/reports" label="Open reports" href="/admin/reports" hint="Waiting for a decision" />
        <Count path="/admin/accounts" query={{ role: "user" }} label="Travellers" href="/admin/accounts?role=user" hint="Registered traveller accounts" />
        <Count path="/admin/accounts" query={{ status: "suspended" }} label="Suspended accounts" href="/admin/accounts?status=suspended" hint="Cannot log in" />
        <Count path="/admin/bookings" query={{ status: "CONFIRMED" }} label="Confirmed bookings" href="/admin/bookings?status=CONFIRMED" hint="Flights and hotels" />
        <Count path="/admin/bookings" query={{ status: "PENDING_PAYMENT" }} label="Pending payment" href="/admin/bookings?status=PENDING_PAYMENT" hint="Holds waiting for payment" />
        <Count path="/admin/accounts" query={{ role: "airline_moderator" }} label="Airline moderators" href="/admin/moderators" hint="Linked to one airline each" />
      </div>

      <section>
        <h2 className="text-xl text-slate-900">Shortcuts</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((s) => (
            <Link key={s.href} href={s.href} className="block">
              <Card className="h-full transition-colors hover:border-brand-300">
                <p className="font-semibold text-slate-900">{s.label}</p>
                <p className="mt-1 text-sm text-slate-600">{s.text}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
