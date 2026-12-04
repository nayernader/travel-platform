"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog } from "@/components/ui";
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
    <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
      <p className="text-sm font-semibold">Transport between cities</p>
      <FormErrors messages={errors} />
      {!day.transports.length && <p className="text-sm text-slate-500">No transport costs yet.</p>}

      {day.transports.map((t) =>
        open === t._id ? (
          <TransportForm key={t._id} initial={t} day={day} days={days} submitLabel="Save transport"
            onSubmit={(values) => update(t._id, values)} onCancel={() => setOpen(null)} />
        ) : (
          <div key={t._id} className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 text-sm break-words">
              {t.mode} · {cityName(t.fromCity)} to {cityName(t.toCity)} · {formatMoney(t.amount, t.currency)}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setOpen(t._id)}>Edit</Button>
              <Button variant="danger" size="sm" onClick={() => setDeleting(t)}>Delete</Button>
            </div>
          </div>
        ),
      )}

      {open === "new" ? (
        <TransportForm day={day} days={days} submitLabel="Add transport"
          onSubmit={add} onCancel={() => setOpen(null)} />
      ) : (
        <Button variant="outline" size="sm" onClick={() => setOpen("new")}>Add transport cost</Button>
      )}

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
    </div>
  );
}