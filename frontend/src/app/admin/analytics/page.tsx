"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Badge, Button, Card, EmptyState, Input, LoadingState, PageHeader, Pagination, Select } from "@/components/ui";
import { formatDate, formatMoney, toDateInput } from "@/lib/format";
import type { AnalyticsResult } from "@/lib/types-favourites";
import { useApi } from "@/lib/use-api";

const DAY_MS = 24 * 60 * 60 * 1000;

interface Filters {
  from: string;
  to: string;
  type: "" | "flight" | "hotel";
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  );
}

/** BON-01: bookings and revenue per airline and hotel over a chosen period (default: the last 30 days). */
export default function AdminAnalyticsPage() {
  const [form, setForm] = useState<Filters>(() => {
    const now = new Date();
    return { from: toDateInput(new Date(now.getTime() - 30 * DAY_MS)), to: toDateInput(now), type: "" };
  });
  const [applied, setApplied] = useState<Filters>(form);
  const [page, setPage] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);
  const { data, errors, loading } = useApi<AnalyticsResult>("/admin/analytics/bookings", {
    from: applied.from || undefined,
    to: applied.to || undefined,
    type: applied.type || undefined,
    page,
  });

  function apply(e: React.FormEvent) {
    e.preventDefault();
    if (form.from && form.to && form.from > form.to) {
      setFormError("The start date must be before the end date.");
      return;
    }
    setFormError(null);
    setApplied(form);
    setPage(1);
  }

  const currency = data?.currency ?? "EGP";

  return (
    <div>
      <PageHeader title="Analytics" description="Bookings and revenue per airline and hotel over a period" />

      <Card className="mb-6">
        <form onSubmit={apply} className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input label="From" type="date" value={form.from} error={formError ?? undefined}
            onChange={(e) => setForm({ ...form, from: e.target.value })} />
          <Input label="To" type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
          <Select label="Providers" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Filters["type"] })}>
            <option value="">Airlines and hotels</option>
            <option value="flight">Airlines only</option>
            <option value="hotel">Hotels only</option>
          </Select>
          <Button type="submit">Show</Button>
        </form>
      </Card>

      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && (
        <>
          <p className="mb-3 text-sm text-slate-600">
            Bookings made from <b>{formatDate(data.period.from)}</b> to <b>{formatDate(data.period.to)}</b>. Revenue counts paid
            bookings (Confirmed or Completed), in {currency}.
          </p>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Revenue" value={formatMoney(data.totals.revenue, currency)} hint="From paid bookings" />
            <Stat label="Bookings" value={String(data.totals.bookings)} hint={`${data.totals.providers} provider(s)`} />
            <Stat label="Paid" value={String(data.totals.paidBookings)} hint="Confirmed or completed" />
            <Stat label="Cancelled" value={String(data.totals.cancelledBookings)} />
          </div>

          {!data.items.length ? (
            <EmptyState title="No bookings in this period" description="Try a longer period or another provider type." />
          ) : (
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Bookings</th>
                    <th className="px-4 py-3 text-right">Paid</th>
                    <th className="px-4 py-3 text-right">Cancelled</th>
                    <th className="px-4 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((r) => (
                    <tr key={`${r.type}-${r.providerId}`}>
                      <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                      <td className="px-4 py-3"><Badge tone={r.type === "airline" ? "info" : "brand"}>{r.type === "airline" ? "Airline" : "Hotel"}</Badge></td>
                      <td className="px-4 py-3 text-right">{r.bookings}</td>
                      <td className="px-4 py-3 text-right">{r.paidBookings}</td>
                      <td className="px-4 py-3 text-right">{r.cancelledBookings}</td>
                      <td className="px-4 py-3 text-right font-semibold text-brand-700">{formatMoney(r.revenue, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
          <Pagination page={data.page} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
