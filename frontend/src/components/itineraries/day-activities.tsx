"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog, RowMenu } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { Activity, Day } from "@/lib/types-itineraries";
import { ActivityForm, type ActivityValues } from "./activity-form";
import { ActivityImages } from "./activity-images";

interface Props {
  itineraryId: string;
  day: Day;
  onChanged: (message: string) => void;
}

/** ITN-10 and ITN-12: the activities of one day as short rows. Edit/Delete are in the ⋯ menu; photos open on demand. */
export function DayActivities({ itineraryId, day, onChanged }: Props) {
  const [open, setOpen] = useState<string | null>(null); // "new", an activity id, or null
  const [photosOf, setPhotosOf] = useState<string | null>(null); // activity whose photos are open
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function add(values: ActivityValues) {
    await api.post(`/itineraries/${itineraryId}/days/${day._id}/activities`, values);
    setOpen(null);
    onChanged("Activity added.");
  }

  async function update(activityId: string, values: ActivityValues) {
    await api.patch(`/activities/${activityId}`, values);
    setOpen(null);
    onChanged("Activity updated.");
  }

  async function remove(activity: Activity) {
    setBusy(true);
    setErrors([]);
    try {
      await api.delete(`/activities/${activity._id}`);
      onChanged("Activity deleted.");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  // Activities with a time first, in time order
  const sorted = [...day.activities].sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <h3 className="font-semibold text-night-900">Activities</h3>
        {open !== "new" && (
          <Button size="sm" onClick={() => setOpen("new")}>+ Add activity</Button>
        )}
      </div>
      <div className="px-5"><FormErrors messages={errors} /></div>

      {open === "new" && (
        <div className="border-b border-slate-100 px-5 py-4">
          <ActivityForm submitLabel="Add activity" onSubmit={add} onCancel={() => setOpen(null)} />
        </div>
      )}

      {!day.activities.length && open !== "new" && (
        <p className="px-5 py-4 text-sm text-slate-500">No activities yet. Add what you plan to do this day.</p>
      )}

      <div className="divide-y divide-slate-100">
        {sorted.map((activity) =>
          open === activity._id ? (
            <div key={activity._id} className="px-5 py-4">
              <ActivityForm initial={activity} submitLabel="Save activity"
                onSubmit={(values) => update(activity._id, values)} onCancel={() => setOpen(null)} />
            </div>
          ) : (
            <div key={activity._id} className="px-5 py-3">
              <div className="flex items-center gap-4">
                <span className="w-12 shrink-0 text-sm font-semibold text-brand-700">{activity.time || "—"}</span>
                {activity.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={activity.images[0].url} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-sand text-lg" aria-hidden="true">📍</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-night-900">{activity.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {activity.images.length} photo{activity.images.length === 1 ? "" : "s"}
                    {activity.description ? ` · ${activity.description}` : ""}
                  </p>
                </div>
                {activity.cost != null && (
                  <span className="shrink-0 text-sm font-semibold text-night-900">{formatMoney(activity.cost, activity.costCurrency)}</span>
                )}
                <button type="button" onClick={() => setPhotosOf(photosOf === activity._id ? null : activity._id)}
                  aria-expanded={photosOf === activity._id}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    photosOf === activity._id ? "border-brand-600 bg-brand-600 text-cream" : "border-slate-200 text-slate-600 hover:border-brand-300"
                  }`}>
                  Photos
                </button>
                <RowMenu label={`Actions for ${activity.name}`} items={[
                  { label: "Edit", onClick: () => setOpen(activity._id) },
                  { label: "Delete", onClick: () => setDeleting(activity), danger: true },
                ]} />
              </div>
              {photosOf === activity._id && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3">
                  <ActivityImages activity={activity} onChanged={onChanged} />
                </div>
              )}
            </div>
          ),
        )}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this activity?"
        message={deleting?.name}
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