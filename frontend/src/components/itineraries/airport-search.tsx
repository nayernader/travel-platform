"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, Input } from "@/components/ui";
import { airportCode, airportLabel, type Airport } from "@/lib/types-airlines";
import { useApi } from "@/lib/use-api";

interface Props {
  label: string;
  value: string; // airport code, or ""
  onChange: (code: string) => void;
  error?: string;
}

/** Airport picker that shows matches only while typing. */
export function AirportSearch({ label, value, onChange, error }: Props) {
  const { data, errors } = useApi<Airport[] | { items: Airport[] }>("/reference/airports");
  const [query, setQuery] = useState("");
  const airports = !data ? [] : Array.isArray(data) ? data : (data.items ?? []);
  const q = query.trim().toLowerCase();
  const matches = q ? airports.filter((a) => airportLabel(a).toLowerCase().includes(q)) : [];

  if (errors) return <FormErrors messages={errors} />;

  if (value) {
    const selected = airports.find((a) => airportCode(a) === value);
    return (
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <div className="mt-1 flex items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-1">
          <span className="text-sm">{selected ? airportLabel(selected) : value}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>Change</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Input label={label} placeholder="Search by code, city or airport name" value={query}
        error={error} autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
      {q && (
        <div className="max-h-60 overflow-auto rounded-lg border border-slate-200 bg-white">
          {!matches.length && <p className="px-3 py-2 text-sm text-slate-500">No airports found.</p>}
          {matches.map((a) => (
            <Button key={airportCode(a)} type="button" variant="ghost" className="w-full !justify-start"
              onClick={() => {
                setQuery("");
                onChange(airportCode(a));
              }}>
              {airportLabel(a)}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}