"use client";

import { useId } from "react";
import { DateField } from "./date-field";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, h) => pad(h));
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));

const BOX =
  "rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-100";

/** Hour and minute menus in our theme (24-hour). value is "HH:mm" or "". */
function TimeMenus({ id, value, onChange, required, disabled, error }: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
}) {
  const [h = "", m = ""] = value ? value.split(":") : [];
  // Keep a minute that is not on the 5-minute list (e.g. 14:07) so it is not lost
  const minutes = m && !MINUTES.includes(m) ? [...MINUTES, m].sort() : MINUTES;
  const border = error ? "border-red-500" : "border-slate-300";
  return (
    <div className="mt-1 flex items-center gap-1.5">
      <select id={id} aria-label="Hour" required={required} disabled={disabled} value={h} className={`${BOX} ${border}`}
        onChange={(e) => onChange(e.target.value ? `${e.target.value}:${m || "00"}` : "")}>
        <option value="">--</option>
        {HOURS.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <span className="font-semibold text-slate-500">:</span>
      <select aria-label="Minute" required={required} disabled={disabled} value={m} className={`${BOX} ${border}`}
        onChange={(e) => onChange(`${h || "00"}:${e.target.value || "00"}`)}>
        <option value="">--</option>
        {minutes.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
    </div>
  );
}

function Footer({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (error) return <p id={`${id}-msg`} className="mt-1 text-xs text-red-600">{error}</p>;
  if (hint) return <p id={`${id}-msg`} className="mt-1 text-xs text-slate-500">{hint}</p>;
  return null;
}

/** <Input type="time"> in our theme: hour and minute menus. */
export function TimeField({ label, hint, error, value, onChange, required, disabled, className = "" }: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      <TimeMenus id={id} value={value} onChange={onChange} required={required} disabled={disabled} error={error} />
      <Footer id={id} hint={hint} error={error} />
    </div>
  );
}

/** <Input type="datetime-local"> in our theme: the calendar and the time menus. value is "YYYY-MM-DDTHH:mm" or "". */
export function DateTimeField({ label, hint, error, value, onChange, min, max, required, disabled, className = "" }: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (v: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const [date = "", time = ""] = value ? value.split("T") : [];
  const join = (d: string, t: string) => (d ? `${d}T${(t || "00:00").slice(0, 5)}` : "");
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <DateField value={date} onChange={(d) => onChange(join(d, time))} required={required} disabled={disabled}
          min={min?.slice(0, 10)} max={max?.slice(0, 10)} />
        <TimeMenus id={id} value={time.slice(0, 5)} onChange={(t) => onChange(join(date, t))} required={required} disabled={disabled || !date} />
      </div>
      <Footer id={id} hint={hint} error={error} />
    </div>
  );
}