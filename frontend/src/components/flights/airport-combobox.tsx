"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Input, LoadingState } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { airportCode, airportLabel, type Airport } from "@/lib/types-airlines";

/** Same props as AirportSelect, but the list only opens when the field is clicked or focused. */
export function AirportCombobox({
  label = "Airport",
  value,
  onChange,
  error,
  excludeCode,
}: {
  label?: string;
  value: string;
  onChange: (code: string, airport: Airport | null) => void;
  error?: string;
  excludeCode?: string;
}) {
  const { data, errors, loading } = useApi<Airport[] | { items: Airport[] }>("/reference/airports");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const airports: Airport[] = useMemo(() => {
    if (!data) return [];
    return Array.isArray(data) ? data : (data.items ?? []);
  }, [data]);

  const selected = airports.find((a) => airportCode(a) === value.toUpperCase());
  const selectedText = value ? (selected ? airportLabel(selected) : value.toUpperCase()) : "";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return airports
      .filter((a) => airportCode(a) !== (excludeCode ?? "").toUpperCase())
      .filter((a) => !q || airportLabel(a).toLowerCase().includes(q));
  }, [airports, query, excludeCode]);

  // close when clicking outside
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  if (loading) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;

  return (
    <div ref={box} className="relative">
      <Input
        label={label}
        placeholder="Search by code, city or airport name"
        autoComplete="off"
        value={open ? query : selectedText}
        error={error}
        onFocus={() => { setQuery(""); setOpen(true); }}
        onClick={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      />
      {open && (
        <div className="absolute left-0 right-0 z-20 mt-1 max-h-72 overflow-auto rounded-xl border border-accent-300 bg-cream p-1.5 shadow-2xl shadow-night-900/20">
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-600">No airports found. Try a different code, city or name.</p>
          ) : (
            filtered.map((a) => {
              const code = airportCode(a);
              const isSelected = code === value.toUpperCase();
              const city = (a.city ?? a.cityId ?? "").replace(/_/g, " ");
              return (
                <button
                  key={code}
                  type="button"
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                    isSelected ? "bg-brand-600 text-cream" : "text-night-900 hover:bg-sand"
                  }`}
                  onClick={() => {
                    onChange(code, a);
                    setOpen(false);
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                    className={`shrink-0 ${isSelected ? "text-accent-300" : "text-accent-600"}`}>
                    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" />
                  </svg>
                  <span className={`w-10 shrink-0 font-semibold tracking-wide ${isSelected ? "" : "text-brand-700"}`}>{code}</span>
                  <span className="min-w-0 flex-1 truncate">{a.name ?? "Airport"}</span>
                  {city && (
                    <span className={`shrink-0 text-xs capitalize ${isSelected ? "text-accent-300" : "text-accent-700"}`}>{city}</span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}