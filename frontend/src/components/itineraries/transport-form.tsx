"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { CitySelect } from "@/components/reference/city-select";
import { Button, Input, Select } from "@/components/ui";
import { errorMessages } from "@/lib/api";
import { SUPPORTED_CURRENCIES } from "@/lib/types";
import type { Day, TransportCost } from "@/lib/types-itineraries";

export interface TransportValues {
  mode: string;
  fromCity: string;
  toCity: string;
  amount: number;
  currency: string;
  dayId: string;
}

interface Props {
  initial?: TransportCost;
  day: Day;
  days: Day[];
  submitLabel: string;
  onSubmit: (values: TransportValues) => Promise<void>;
  onCancel: () => void;
}

/** ITN-16: mode, from, to, amount, currency and day. */
export function TransportForm({ initial, day, days, submitLabel, onSubmit, onCancel }: Props) {
  const [mode, setMode] = useState(initial?.mode ?? "");
  const [fromCity, setFromCity] = useState(initial?.fromCity ?? day.city);
  const [toCity, setToCity] = useState(initial?.toCity ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [currency, setCurrency] = useState(initial?.currency ?? "USD");
  const [dayId, setDayId] = useState(day._id);
  const [fieldErrors, setFieldErrors] =
    useState<{ mode?: string; fromCity?: string; toCity?: string; amount?: string }>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const found: typeof fieldErrors = {};
    if (!mode.trim()) found.mode = "Enter how you travel";
    else if (mode.trim().length > 50) found.mode = "At most 50 characters";
    if (!fromCity) found.fromCity = "Choose a city";
    if (!toCity) found.toCity = "Choose a city";
    else if (toCity === fromCity) found.toCity = "Choose a different city";
    if (amount === "") found.amount = "Enter an amount";
    else if (!(Number(amount) >= 0)) found.amount = "The amount cannot be negative";
    setFieldErrors(found);
    setErrors([]);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSubmit({ mode: mode.trim(), fromCity, toCity, amount: Number(amount), currency, dayId });
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <FormErrors messages={errors} />
      <Input label="Mode" placeholder="Flight, train, bus" value={mode} error={fieldErrors.mode}
        onChange={(e) => setMode(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <CitySelect label="From city" value={fromCity} error={fieldErrors.fromCity}
          onChange={(id) => setFromCity(id)} />
        <CitySelect label="To city" value={toCity} error={fieldErrors.toCity}
          onChange={(id) => setToCity(id)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label="Amount" type="number" min="0" step="0.01" value={amount}
          error={fieldErrors.amount} onChange={(e) => setAmount(e.target.value)} />
        <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {SUPPORTED_CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select label="Day" value={dayId} onChange={(e) => setDayId(e.target.value)}>
          {days.map((d) => (
            <option key={d._id} value={d._id}>Day {d.dayNumber}</option>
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