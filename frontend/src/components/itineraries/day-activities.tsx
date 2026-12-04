"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog } from "@/components/ui";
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

/** ITN-10 and ITN-12: the activities of one day, with their photos. */
export function DayActivities({ itineraryId, day, onChanged }: Props) {
  const [open, setOpen] = useState<string | null>(null); // "new", an activity id, or null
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

  return (
    <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
      <FormErrors messages={errors} />
      {!day.activities.length && <p className="text-sm text-slate-500">No activities yet.</p>}

      {day.activities.map((activity) =>
        open === activity._id ? (
          <ActivityForm key={activity._id} initial={activity} submitLabel="Save activity"
            onSubmit={(values) => update(activity._id, values)} onCancel={() => setOpen(null)} />
        ) : (
          <div key={activity._id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium break-words">
                  {activity.name}
                  <span className="ml-2 font-normal text-slate-600">
                    {[activity.time, activity.cost != null ? formatMoney(activity.cost, activity.costCurrency) : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </p>
                {activity.description && (
                  <p className="text-sm break-words whitespace-pre-line text-slate-600">{activity.description}</p>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setOpen(activity._id)}>Edit</Button>
                <Button variant="danger" size="sm" onClick={() => setDeleting(activity)}>Delete</Button>
              </div>
            </div>
                       <ActivityImages activity={activity} onChanged={onChanged} />
          </div>
        ),
      )}

      {open === "new" ? (
        <ActivityForm submitLabel="Add activity" onSubmit={add} onCancel={() => setOpen(null)} />
      ) : (
        <Button variant="outline" size="sm" onClick={() => setOpen("new")}>Add activity</Button>
      )}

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
    </div>
  );
}