"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Badge, Button, Card, EmptyState, Input, LoadingState, PageHeader, Pagination, Select, StatusBadge } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { BookingStatus, Page } from "@/lib/types";
import type { AdminBooking } from "@/lib/types-admin";
import { useApi } from "@/lib/use-api";

const STATUSES: { value: BookingStatus; label: string }[] = [
  { value: "PENDING_PAYMENT", label: "Pending payment" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CANCELLED", label: "Cancelled" },
];

interface Filters {
  type: string;
  status: string;
  from: string;
  to: string;
}

const EMPTY: Filters = { type: "", status: "", from: "", to: "" };

/** ACC-17: read-only list of all flight and hotel bookings, filter by type, status and travel dates. */
export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <BookingsContent />
    </Suspense>
  );
}

function BookingsContent() {
  // ?status= opens the list already filtered (links from the admin overview)
  const initial: Filters = { ...EMPTY, status: useSearchParams().get("status") ?? "" };
  const [form, setForm] = useState<Filters>(initial);
  const [filters, setFilters] = useState<Filters>(initial);
  const [dateError, setDateError] = useState<string>();
  const [page, setPage] = useState(1);
  const { data, errors, loading } = useApi<Page<AdminBooking>>("/admin/bookings", { ...filters, page });
  const filtered = Object.values(filters).some(Boolean);

  function apply(e?: React.FormEvent) {
    e?.preventDefault();
    if (form.from && form.to && form.from > form.to) return setDateError("The start date must be before the end date");
    setDateError(undefined);
    setFilters(form);
    setPage(1);
  }

  function clear() {
    setForm(EMPTY);
    setFilters(EMPTY);
    setDateError(undefined);
    setPage(1);
  }

  return (
    <div>
      <PageHeader title="All bookings" description="Every flight and hotel booking, read-only. Dates filter the travel date (departure or check-in)." />

      <Card className="mb-6">
        <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end" onSubmit={apply}>
          <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="">Flights and hotels</option>
            <option value="flight">Flights</option>
            <option value="hotel">Hotels</option>
          </Select>
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <Input label="From" type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} />
          <Input label="To" type="date" value={form.to} error={dateError} onChange={(e) => setForm({ ...form, to: e.target.value })} />
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <Button type="submit">Apply filters</Button>
            {(filtered || Object.values(form).some(Boolean)) && <Button type="button" variant="outline" onClick={clear}>Clear</Button>}
          </div>
        </form>
      </Card>

      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && !data.items.length && (
        <EmptyState title="No bookings found" description={filtered ? "Try another type, status or date range." : "Bookings appear here when travellers book."}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined} />
      )}

      {data && data.items.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((b) => (
                <tr key={`${b.type}-${b.id}`}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">{b.reference ?? b.id}</td>
                  <td className="px-4 py-3"><Badge tone={b.type === "flight" ? "info" : "brand"}>{b.type === "flight" ? "Flight" : "Hotel"}</Badge></td>
                  <td className="px-4 py-3">
                    <p className="text-slate-900">{b.user?.name ?? "-"}</p>
                    {b.user?.email && <p className="text-xs text-slate-500">{b.user.email}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-900">{b.provider ?? "-"}</p>
                    <p className="text-xs text-slate-500">
                      {b.type === "flight" ? [b.route, b.flights?.join(", ")].filter(Boolean).join(" · ") : b.rooms ? `${b.rooms} room(s)` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(b.from)} – {formatDate(b.to)}</td>
                  <td className="px-4 py-3 text-right text-slate-900">{formatMoney(b.amount, b.currency || "USD")}</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}
    </div>
  );
}
