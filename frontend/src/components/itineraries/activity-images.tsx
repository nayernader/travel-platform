"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog, Input, LoadingState } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import type { Activity } from "@/lib/types-itineraries";

const MAX_IMAGES = 5;
const MAX_BYTES = 5 * 1024 * 1024;

interface Props {
  activity: Activity;
  onChanged: (message: string) => void;
}

/** ITN-12 and GEN-08: up to 5 JPG or PNG photos, 5 MB each. */
export function ActivityImages({ activity, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [removing, setRemoving] = useState<string | null>(null); // image id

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
      setRemoving(null);
    }
  }

  function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // so the same file can be picked again
    if (!files.length) return;

    if (activity.images.length + files.length > MAX_IMAGES)
      return setErrors([`An activity can have at most ${MAX_IMAGES} images`]);
    if (files.some((f) => !["image/jpeg", "image/png"].includes(f.type)))
      return setErrors(["Only JPG and PNG images are allowed"]);
    if (files.some((f) => f.size > MAX_BYTES)) return setErrors(["Each image can be at most 5 MB"]);

    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    run(() => api.upload(`/activities/${activity._id}/images`, form), "Photos added.");
  }

  return (
    <div className="mt-2 space-y-2">
      <FormErrors messages={errors} />
      {activity.images.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {activity.images.map((image) => (
            <div key={image._id} className="flex flex-col items-center gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={activity.name} className="h-16 w-24 rounded-lg object-cover" />
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => setRemoving(image._id)}>
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}

      {busy && <LoadingState />}
      {activity.images.length < MAX_IMAGES && (
        <Input label={`Add photos (${activity.images.length} of ${MAX_IMAGES})`} type="file"
          accept="image/jpeg,image/png" multiple disabled={busy} onChange={upload} />
      )}

      <ConfirmDialog
        open={removing !== null}
        title="Remove this photo?"
        confirmLabel="Remove"
        danger
        loading={busy}
        onConfirm={() => {
          if (removing)
            run(() => api.delete(`/activities/${activity._id}/images/${removing}`), "Photo removed.");
        }}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}