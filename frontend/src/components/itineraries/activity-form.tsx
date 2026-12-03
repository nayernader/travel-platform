"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { errorMessages } from "@/lib/api";
import { SUPPORTED_CURRENCIES } from "@/lib/types";
import type { Activity } from "@/lib/types-itineraries";

export interface ActivityValues {
  name: string;
  description: string;
  time: string | null;
  cost: number | null;
  costCurrency: string;
}

interface Props {
  initial?: Activity;
  submitLabel: string;
  onSubmit: (values: ActivityValues) => Promise<void>;
  onCancel: () => void;
}

/** ITN-10: name, description, optional time and cost. Used to add and to edit. */
export function ActivityForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [time, setTime] = useState(initial?.time ?? "");
  const [cost, setCost] = useState(initial?.cost != null ? String(initial.cost) : "");
  const [currency, setCurrency] = useState(initial?.costCurrency ?? "USD");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; description?: string; cost?: string }>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const found: typeof fieldErrors = {};
    if (!name.trim()) found.name = "Enter a name";
    else if (name.trim().length > 120) found.name = "The name can be at most 120 characters";
    if (description.length > 1000) found.description = "The description can be at most 1000 characters";
    if (cost && !(Number(cost) >= 0)) found.cost = "The cost cannot be negative";
    setFieldErrors(found);
    setErrors([]);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        time: time || null, // null clears it
        cost: cost === "" ? null : Number(cost),
        costCurrency: currency,
      });
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <FormErrors messages={errors} />
      <Input label="Name" value={name} error={fieldErrors.name} onChange={(e) => setName(e.target.value)} />
      <Textarea label="Description (optional)" value={description} error={fieldErrors.description}
        onChange={(e) => setDescription(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label="Time (optional)" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        <Input label="Cost (optional)" type="number" min="0" step="0.01" value={cost}
          error={fieldErrors.cost} onChange={(e) => setCost(e.target.value)} />
        <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {SUPPORTED_CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>{submitLabel}</Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}