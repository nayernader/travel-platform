"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");
const toKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`; // m is 0-based

/** Today as "YYYY-MM-DD" in the user's own time zone. */
export function todayISO() {
  const t = new Date();
  return toKey(t.getFullYear(), t.getMonth(), t.getDate());
}
function parse(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m: m - 1, d };
}
function pretty(key: string) {
  const { y, m, d } = parse(key);
  return new Date(y, m, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export interface DateFieldProps {
  /** "YYYY-MM-DD" or "". Leave out (with defaultValue) to let the field keep its own value, e.g. inside a plain form. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Sent with the form like a normal input */
  name?: string;
  /** Earliest and latest dates that can be picked, "YYYY-MM-DD" (no limit when left out) */
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  /** Normal field with a label (like <Input>) */
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  /** Classes for the visible button instead of the normal field look (used by the home page booking bar) */
  buttonClassName?: string;
}

/**
 * Date picker in our theme (cream calendar, green selection, gold today) with month and year menus.
 * <Input type="date"> uses it automatically, so every date field in the app looks the same.
 *   <DateField label="Check-in date" value={q.checkIn} min={todayISO()} onChange={(v) => set("checkIn", v)} />
 *   <DateField name="checkIn" required buttonClassName="..." />            (inside a plain <form>)
 */
export function DateField({
  value, defaultValue = "", onChange, name, min, max, required, disabled, placeholder = "Add a date",
  label, hint, error, className = "", buttonClassName,
}: DateFieldProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  // Which month to show first: the chosen date, else today moved inside the allowed range
  function startKey() {
    if (current) return current;
    const t = todayISO();
    if (max && t > max) return max;
    if (min && t < min) return min;
    return t;
  }
  const [view, setView] = useState(() => {
    const s = parse(startKey());
    return { y: s.y, m: s.m };
  });

  function show() {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const width = 304;
    const below = r.bottom + 6;
    const height = 380;
    setPos({
      top: below + height > window.innerHeight && r.top > height ? r.top - height - 6 : below,
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
    });
    const s = parse(startKey());
    setView({ y: s.y, m: s.m });
    setOpen(true);
  }

  function pick(key: string) {
    if (value === undefined) setInner(key);
    onChange?.(key);
    setOpen(false);
    btn.current?.focus();
  }

  // Close on outside click, Escape, page scroll or resize (the popup is placed under the button)
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!pop.current?.contains(t) && !btn.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onScroll = (e: Event) => {
      if (!pop.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const thisYear = new Date().getFullYear();
  const firstYear = min ? parse(min).y : thisYear - 100;
  const lastYear = max ? parse(max).y : thisYear + 5;
  const years: number[] = [];
  for (let y = lastYear; y >= firstYear; y--) years.push(y);

  const first = new Date(view.y, view.m, 1).getDay();
  const count = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const today = todayISO();
  const monthStart = toKey(view.y, view.m, 1);
  const monthEnd = toKey(view.y, view.m, count);
  const prevDisabled = !!min && monthStart <= min;
  const nextDisabled = !!max && monthEnd >= max;
  const move = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const allowed = (key: string) => (!min || key >= min) && (!max || key <= max);

  const field =
    buttonClassName ??
    `mt-1 flex w-full items-center justify-between rounded-lg border bg-white px-3 py-2 text-left text-sm text-slate-900 shadow-sm hover:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:cursor-not-allowed disabled:bg-slate-100 ${
      error ? "border-red-500" : "border-slate-300"
    }`;
  const menu = "rounded-md border border-sand bg-white px-2 py-1 text-sm text-night-900 focus:outline-none focus:ring-2 focus:ring-brand-500";

  return (
    <div className={`${label ? "" : "w-full"} ${className}`}>
      {label && <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>}
      <button id={id} ref={btn} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open}
        aria-describedby={`${id}-msg`}
        onClick={() => (open ? setOpen(false) : show())} className={field}>
        <span className={current ? "" : "text-slate-400"}>{current ? pretty(current) : placeholder}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2f5540" strokeWidth="1.8" strokeLinecap="round"
          strokeLinejoin="round" aria-hidden="true" className="ml-2 shrink-0">
          <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      </button>
      {/* Keeps the value in the form and lets the browser ask for it when it is required */}
      <input tabIndex={-1} aria-hidden="true" className="sr-only" name={name} required={required} disabled={disabled}
        value={current} onChange={() => undefined} onFocus={() => btn.current?.focus()} />
      {error ? (
        <p id={`${id}-msg`} className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p id={`${id}-msg`} className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}

      {open && typeof document !== "undefined" && createPortal(
        <div ref={pop} role="dialog" aria-label="Choose a date" style={{ top: pos.top, left: pos.left }}
          className="fixed z-[60] w-76 rounded-xl border border-accent-300 bg-cream p-3 font-sans text-night-900 shadow-2xl shadow-night-900/20">
          <div className="mb-2 flex items-center justify-between gap-1">
            <button type="button" aria-label="Previous month" disabled={prevDisabled} onClick={() => move(-1)}
              className="rounded-md px-2 py-1 text-lg leading-none text-brand-700 hover:bg-sand disabled:opacity-30">‹</button>
            <div className="flex items-center gap-1.5">
              <select aria-label="Month" value={view.m} className={menu}
                onChange={(e) => setView({ ...view, m: Number(e.target.value) })}>
                {MONTHS.map((name, i) => <option key={name} value={i}>{name}</option>)}
              </select>
              <select aria-label="Year" value={view.y} className={menu}
                onChange={(e) => setView({ ...view, y: Number(e.target.value) })}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button type="button" aria-label="Next month" disabled={nextDisabled} onClick={() => move(1)}
              className="rounded-md px-2 py-1 text-lg leading-none text-brand-700 hover:bg-sand disabled:opacity-30">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {DAYS.map((d) => <span key={d} className="pb-1 text-[11px] font-medium text-accent-700">{d}</span>)}
            {cells.map((d, i) => {
              if (d === null) return <span key={`e${i}`} />;
              const key = toKey(view.y, view.m, d);
              const ok = allowed(key);
              const selected = key === current;
              return (
                <button key={key} type="button" disabled={!ok} onClick={() => pick(key)}
                  aria-label={pretty(key)} aria-pressed={selected}
                  className={`h-9 rounded-full transition ${
                    selected
                      ? "bg-brand-600 font-medium text-cream"
                      : !ok
                        ? "cursor-not-allowed text-stone-300"
                        : key === today
                          ? "ring-1 ring-accent-500 hover:bg-sand"
                          : "hover:bg-sand"
                  }`}>
                  {d}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between border-t border-sand pt-2 text-xs">
            <button type="button" className="text-stone-500 hover:text-night-900"
              onClick={() => { if (value === undefined) setInner(""); onChange?.(""); setOpen(false); }}>Clear</button>
            {allowed(today) && (
              <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => pick(today)}>Today</button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}