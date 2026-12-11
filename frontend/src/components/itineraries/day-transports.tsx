"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { ConfirmDialog, RowMenu } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { Day, TransportCost } from "@/lib/types-itineraries";
import { TransportForm, type TransportValues } from "./transport-form";
import { useCityNames } from "./use-city-names";

interface Props {
  itineraryId: string;
  day: Day;
  days: Day[];
  onChanged: (message: string) => void;
}

/** ITN-16: transport costs between cities for one day. */
export function DayTransports({ itineraryId, day, days, onChanged }: Props) {
  const cityName = useCityNames();
  const [open, setOpen] = useState<string | null>(null); // "new", a transport id, or null
  const [deleting, setDeleting] = useState<TransportCost | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function add(values: TransportValues) {
    await api.post(`/itineraries/${itineraryId}/transport-costs`, values);
    setOpen(null);
    onChanged("Transport cost added.");
  }

  async function update(id: string, values: TransportValues) {
    await api.patch(`/transport-costs/${id}`, values);
    setOpen(null);
    onChanged("Transport cost updated.");
  }

  async function remove(transport: TransportCost) {
    setBusy(true);
    setErrors([]);
    try {
      await api.delete(`/transport-costs/${transport._id}`);
      onChanged("Transport cost deleted.");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <h3 className="font-semibold text-night-900">Getting to the next city</h3>
        {open !== "new" && (
          <button type="button" onClick={() => setOpen("new")} className="text-sm font-medium text-brand-700 hover:underline">+ Add</button>
        )}
      </div>
      <div className="space-y-2 px-5 py-3">
      <FormErrors messages={errors} />
      {!day.transports.length && open !== "new" && <p className="text-sm text-slate-500">No transport between cities this day.</p>}

      {day.transports.map((t) =>
        open === t._id ? (
          <TransportForm key={t._id} initial={t} day={day} days={days} submitLabel="Save transport"
            onSubmit={(values) => update(t._id, values)} onCancel={() => setOpen(null)} />
        ) : (
          <div key={t._id} className="flex items-center justify-between gap-2 rounded-xl bg-sky-50 px-3 py-2">
            <p className="min-w-0 flex-1 truncate text-sm text-night-900">
              <span className="capitalize">{t.mode}</span> · {cityName(t.fromCity)} → {cityName(t.toCity)}
            </p>
            <span className="shrink-0 text-sm font-semibold text-night-900">{formatMoney(t.amount, t.currency)}</span>
            <RowMenu label="Transport actions" items={[
              { label: "Edit", onClick: () => setOpen(t._id) },
              { label: "Delete", onClick: () => setDeleting(t), danger: true },
            ]} />
          </div>
        ),
      )}

      {open === "new" && (
        <TransportForm day={day} days={days} submitLabel="Add transport"
          onSubmit={add} onCancel={() => setOpen(null)} />
      )}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this transport cost?"
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={() => {
          if (deleting) remove(deleting);
        }}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}