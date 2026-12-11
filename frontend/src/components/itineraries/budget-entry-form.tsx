"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, Input, Select } from "@/components/ui";
import { errorMessages } from "@/lib/api";
import { SUPPORTED_CURRENCIES } from "@/lib/types";
import type { BudgetCategory, BudgetEntry } from "@/lib/types-itineraries";

export const CATEGORY_LABELS: Record<BudgetCategory, string> = {
  food: "Food",
  accommodation: "Accommodation",
  transport: "Transport in the city",
  activities: "Activities",
};

export interface BudgetValues {
  category: BudgetCategory;
  amount: number;
  currency: string;
  note: string;
}

interface Props {
  initial?: BudgetEntry;
  submitLabel: string;
  onSubmit: (values: BudgetValues) => Promise<void>;
  onCancel: () => void;
}

/** ITN-14: category, non-negative amount, currency and an optional note. */
export function BudgetEntryForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [category, setCategory] = useState<BudgetCategory>(initial?.category ?? "food");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [currency, setCurrency] = useState(initial?.currency ?? "EGP");
  const [note, setNote] = useState(initial?.note ?? "");
  const [fieldErrors, setFieldErrors] = useState<{ amount?: string; note?: string }>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const found: typeof fieldErrors = {};
    if (amount === "") found.amount = "Enter an amount";
    else if (!(Number(amount) >= 0)) found.amount = "The amount cannot be negative";
    if (note.length > 200) found.note = "The note can be at most 200 characters";
    setFieldErrors(found);
    setErrors([]);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSubmit({ category, amount: Number(amount), currency, note: note.trim() });
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <FormErrors messages={errors} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Select label="Category" value={category}
          onChange={(e) => setCategory(e.target.value as BudgetCategory)}>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </Select>
        <Input label="Amount" type="number" min="0" step="0.01" value={amount}
          error={fieldErrors.amount} onChange={(e) => setAmount(e.target.value)} />
        <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {SUPPORTED_CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </div>
      <Input label="Note (optional)" value={note} error={fieldErrors.note}
        onChange={(e) => setNote(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>{submitLabel}</Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}