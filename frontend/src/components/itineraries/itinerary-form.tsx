"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { CountrySelect } from "@/components/reference/country-select";
import { Badge, Button, Input } from "@/components/ui";
import { errorMessages } from "@/lib/api";
import { useCountryNames } from "./use-country-names";

export interface ItineraryValues {
  title: string;
  countries: string[];
  startDate: string; // YYYY-MM-DD
}

interface Props {
  initial?: ItineraryValues;
  submitLabel: string;
  onSubmit: (values: ItineraryValues) => Promise<void>;
  onCancel: () => void;
}

const EMPTY: ItineraryValues = { title: "", countries: [], startDate: "" };

/** ITN-01: title, countries and start date. Used to create and to edit. */
export function ItineraryForm({ initial = EMPTY, submitLabel, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial.title);
  const [countries, setCountries] = useState(initial.countries);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; countries?: string; startDate?: string }>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const { nameOf } = useCountryNames();

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const found: typeof fieldErrors = {};
    if (!title.trim()) found.title = "Enter a title";
    else if (title.trim().length > 100) found.title = "The title can be at most 100 characters";
    if (!countries.length) found.countries = "Select at least one country";
    if (!startDate) found.startDate = "Choose a start date";
    setFieldErrors(found);
    setErrors([]);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), countries, startDate });
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormErrors messages={errors} />
      <Input label="Title" value={title} placeholder="Dubai and Cairo trip"
        error={fieldErrors.title} onChange={(e) => setTitle(e.target.value)} />
      <div>
        <CountrySelect label="Countries" value="" error={fieldErrors.countries}
          onChange={(code) => {
            if (code && !countries.includes(code)) setCountries([...countries, code]);
          }} />
        <div className="mt-2 flex flex-wrap gap-2">
          {countries.map((code) => (
            <Badge key={code} tone="brand">
              {nameOf(code)}
              <button type="button" className="ml-1.5" aria-label={`Remove ${nameOf(code)}`}
                onClick={() => setCountries(countries.filter((c) => c !== code))}>
                ×
              </button>
            </Badge>
          ))}
        </div>
      </div>
      <Input label="Start date" type="date" value={startDate}
        error={fieldErrors.startDate} onChange={(e) => setStartDate(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>{submitLabel}</Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}