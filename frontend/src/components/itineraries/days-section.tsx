"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog, EmptyState, RowMenu } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import type { Day, Itinerary } from "@/lib/types-itineraries";
import { DayForm, type DayValues } from "./day-form";
import { useCityNames } from "./use-city-names";
import { DayActivities } from "./day-activities";
import { DayBudgets } from "./day-budgets";
import { DayTransports } from "./day-transports";

interface Props {
  itinerary: Itinerary;
  /** Called after a successful change, with the message to show. */
  onChanged: (message: string) => void;
}

const dayDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * ITN-05, 07, 08, 09: the days of the trip. A list of days on the left; one day at a time on the right,
 * with its activities, spending and transport. Edit and delete live in the ⋯ menus.
 */
export function DaysSection({ itinerary, onChanged }: Props) {
  const cityName = useCityNames();
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<Day | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const base = `/itineraries/${itinerary._id}/days`;
  const days = itinerary.days;
  const current = days.find((d) => d._id === selected) ?? days[0];

  async function add(values: DayValues) {
    await api.post(base, values);
    setAdding(false);
    setSelected(null);
    onChanged("Day added.");
  }

  async function update(dayId: string, values: DayValues) {
    await api.patch(`${base}/${dayId}`, values);
    setEditing(false);
    onChanged("Day updated.");
  }

  /** Move and delete: show the backend's message if it fails. */
  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    setErrors([]);
    try {
      await action();
      onChanged(message);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  const move = (day: Day, position: number) =>
    run(() => api.patch(`${base}/reorder`, { dayId: day._id, position }), "Day moved.");

  function pick(id: string) {
    setSelected(id);
    setAdding(false);
    setEditing(false);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      {/* Days */}
      <aside className="space-y-2 self-start rounded-2xl border border-slate-200 bg-white p-3 lg:sticky lg:top-20">
        <p className="px-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">Days</p>
        {days.map((d) => {
          const on = !adding && current?._id === d._id;
          return (
            <button key={d._id} type="button" onClick={() => pick(d._id)} aria-current={on ? "true" : undefined}
              className={`block w-full rounded-xl p-3 text-left transition ${
                on ? "bg-brand-600 text-cream shadow" : "border border-slate-200 hover:border-brand-300 hover:bg-brand-50"
              }`}>
              <span className={`block text-xs ${on ? "text-accent-300" : "text-accent-700"}`}>
                Day {d.dayNumber} · {dayDate(d.date)}
              </span>
              <span className={`block font-display text-lg leading-tight ${on ? "" : "text-night-900"}`}>{cityName(d.city)}</span>
              <span className={`block text-xs ${on ? "text-cream/70" : "text-slate-500"}`}>
                {d.activities.length} activit{d.activities.length === 1 ? "y" : "ies"}
              </span>
            </button>
          );
        })}
        <button type="button" onClick={() => { setAdding(true); setEditing(false); }}
          className={`block w-full rounded-xl border border-dashed p-3 text-center text-sm font-medium transition ${
            adding ? "border-brand-600 bg-brand-50 text-brand-700" : "border-brand-300 text-brand-700 hover:bg-brand-50"
          }`}>
          + Add a day
        </button>
      </aside>

      {/* One day */}
      <section className="min-w-0 space-y-4">
        <FormErrors messages={errors} />

        {adding ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-2xl text-night-900">Add a day</h2>
            <p className="mb-3 text-sm text-slate-500">It is added after Day {days.length || 0}. Choose its city.</p>
            <DayForm submitLabel="Add day" onSubmit={add} onCancel={() => setAdding(false)} />
          </div>
        ) : !current ? (
          <EmptyState title="No days yet" description="Add your first day and choose its city."
            action={<Button onClick={() => setAdding(true)}>+ Add the first day</Button>} />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">
                  Day {current.dayNumber} · {dayDate(current.date)}
                </p>
                <h2 className="font-display text-3xl text-night-900">{cityName(current.city)}</h2>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" aria-label={`Move day ${current.dayNumber} earlier`}
                  disabled={busy || current.dayNumber === 1} onClick={() => move(current, current.dayNumber - 1)}>↑</Button>
                <Button variant="outline" size="sm" aria-label={`Move day ${current.dayNumber} later`}
                  disabled={busy || current.dayNumber === days.length} onClick={() => move(current, current.dayNumber + 1)}>↓</Button>
                <Button variant="outline" size="sm" disabled={busy} onClick={() => setEditing(true)}>Edit day</Button>
                <RowMenu label="Day actions" items={[{ label: "Delete day", onClick: () => setDeleting(current), danger: true }]} />
              </div>
            </div>

            {editing ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <DayForm
                  initial={{ city: current.city, notes: current.notes ?? "" }}
                  submitLabel="Save day"
                  onSubmit={(values) => update(current._id, values)}
                  onCancel={() => setEditing(false)}
                />
              </div>
            ) : (
              current.notes && (
                <p className="rounded-xl bg-accent-50 px-4 py-3 text-sm break-words whitespace-pre-line text-slate-700">{current.notes}</p>
              )
            )}

            <DayActivities key={`a-${current._id}`} itineraryId={itinerary._id} day={current} onChanged={onChanged} />
            <div className="grid gap-4 md:grid-cols-2">
              <DayBudgets key={`b-${current._id}`} itineraryId={itinerary._id} day={current} onChanged={onChanged} />
              <DayTransports key={`t-${current._id}`} itineraryId={itinerary._id} day={current} days={days} onChanged={onChanged} />
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete day ${deleting?.dayNumber}?`}
        message="Its activities and budgets are removed, and the days after it are renumbered."
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={() => {
          if (deleting) run(() => api.delete(`${base}/${deleting._id}`), "Day deleted.");
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}