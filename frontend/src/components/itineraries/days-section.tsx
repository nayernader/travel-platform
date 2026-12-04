"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, Card, CardTitle, ConfirmDialog, EmptyState } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { BudgetSummaryData, Day, Itinerary } from "@/lib/types-itineraries";
import { DayForm, type DayValues } from "./day-form";
import { useCityNames } from "./use-city-names";
import { DayActivities } from "./day-activities";
import { useApi } from "@/lib/use-api";
import { BudgetSummary } from "./budget-summary";
import { DayBudgets } from "./day-budgets";
import { DayTransports } from "./day-transports";



interface Props {
  itinerary: Itinerary;
  /** Called after a successful change, with the message to show. */
  onChanged: (message: string) => void;
}

/** ITN-05, 07, 08, 09: add, edit, move and delete days, grouped by city. */
export function DaysSection({ itinerary, onChanged }: Props) {
  const cityName = useCityNames();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Day | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const base = `/itineraries/${itinerary._id}/days`;
  const { data: summary, errors: summaryErrors } =
  useApi<BudgetSummaryData>(`/itineraries/${itinerary._id}/budget-summary`);

  async function add(values: DayValues) {
    await api.post(base, values);
    onChanged("Day added.");
  }

  async function update(dayId: string, values: DayValues) {
    await api.patch(`${base}/${dayId}`, values);
    setEditingId(null);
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

  return (
    <div className="space-y-6">
      <FormErrors messages={errors} />
      <FormErrors messages={summaryErrors ?? []} />
      {summary && <BudgetSummary summary={summary} cityName={cityName} />}
      {!itinerary.days.length && (
        <EmptyState title="No days yet" description="Add your first day below and choose its city." />
      )}

      {itinerary.groups.map((group) => (
        <section key={group.fromDay} className="space-y-2">
          <h2 className="text-xl">
            {cityName(group.city)}
            <span className="ml-2 font-sans text-sm text-slate-600">
              {group.dayCount} {group.dayCount === 1 ? "day" : "days"} · {formatDate(group.startDate)}
              {group.dayCount > 1 && ` to ${formatDate(group.endDate)}`}
              {summary && ` · subtotal ${formatMoney(
                summary.byGroup.find((g) => g.fromDay === group.fromDay)?.subtotal ?? 0, summary.currency)}`}
            </span>

          </h2>
          {itinerary.days
            .filter((d) => d.dayNumber >= group.fromDay && d.dayNumber <= group.toDay)
            .map((day) => (
              <Card key={day._id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm font-medium">
                    Day {day.dayNumber} <span className="font-normal text-slate-600">{formatDate(day.date)}</span>
                  </p>
                  {editingId !== day._id && (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" aria-label={`Move day ${day.dayNumber} up`}
                        disabled={busy || day.dayNumber === 1}
                        onClick={() => move(day, day.dayNumber - 1)}>↑</Button>
                      <Button variant="outline" size="sm" aria-label={`Move day ${day.dayNumber} down`}
                        disabled={busy || day.dayNumber === itinerary.days.length}
                        onClick={() => move(day, day.dayNumber + 1)}>↓</Button>
                      <Button variant="outline" size="sm" disabled={busy}
                        onClick={() => setEditingId(day._id)}>Edit</Button>
                      <Button variant="danger" size="sm" disabled={busy}
                        onClick={() => setDeleting(day)}>Delete</Button>
                    </div>
                  )}
                </div>
                {editingId === day._id ? (
                  <div className="mt-3">
                    <DayForm
                      initial={{ city: day.city, notes: day.notes ?? "" }}
                      submitLabel="Save day"
                      onSubmit={(values) => update(day._id, values)}
                      onCancel={() => setEditingId(null)}
                    />
                  </div>
                ) : (
                  <p className="mt-1 text-sm break-words whitespace-pre-line text-slate-600">
                    {day.notes || "No notes"}
                  </p>
                )}
                  <DayActivities itineraryId={itinerary._id} day={day} onChanged={onChanged} />
                  <DayBudgets itineraryId={itinerary._id} day={day} onChanged={onChanged} />
                  <DayTransports itineraryId={itinerary._id} day={day} days={itinerary.days} onChanged={onChanged} />
                </Card>
                  
           ))}
        </section>
      ))}

      <Card>
        <CardTitle>Add a day</CardTitle>
        <div className="mt-3">
          <DayForm submitLabel="Add day" onSubmit={add} />
        </div>
      </Card>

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