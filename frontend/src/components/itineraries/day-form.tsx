"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { CitySelect } from "@/components/reference/city-select";
import { Button, Textarea } from "@/components/ui";
import { errorMessages } from "@/lib/api";

export interface DayValues {
  city: string;
  notes: string;
}

interface Props {
  initial?: DayValues;
  submitLabel: string;
  onSubmit: (values: DayValues) => Promise<void>;
  onCancel?: () => void;
}

/** ITN-05: city (required) and notes. Used to add and to edit a day. */
export function DayForm({ initial = { city: "", notes: "" }, submitLabel, onSubmit, onCancel }: Props) {
  const [city, setCity] = useState(initial.city);
  const [notes, setNotes] = useState(initial.notes);
  const [fieldErrors, setFieldErrors] = useState<{ city?: string; notes?: string }>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const found: typeof fieldErrors = {};
    if (!city) found.city = "Choose a city";
    if (notes.length > 2000) found.notes = "Notes can be at most 2000 characters";
    setFieldErrors(found);
    setErrors([]);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSubmit({ city, notes: notes.trim() });
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <FormErrors messages={errors} />
      <CitySelect value={city} onChange={(id) => setCity(id)} error={fieldErrors.city} />
      <Textarea label="Notes (optional)" value={notes} error={fieldErrors.notes}
        onChange={(e) => setNotes(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>{submitLabel}</Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
        )}
      </div>
    </form>
  );
}