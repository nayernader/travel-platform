"use client";

import { useEffect, useRef, useState } from "react";

export interface RowMenuItem {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}

/**
 * A small "⋯" button that opens a list of actions (Edit, Delete, ...), so rows don't need a row of buttons.
 *   <RowMenu label="Activity actions" items={[{ label: "Edit", onClick: edit }, { label: "Delete", onClick: del, danger: true }]} />
 */
export function RowMenu({ items, label = "More actions", light = false }: {
  items: RowMenuItem[];
  label?: string;
  /** White button, for dark backgrounds */
  light?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={`grid h-8 w-8 place-items-center rounded-full border text-lg leading-none transition ${
          light ? "border-cream/40 text-cream hover:bg-white/10" : "border-slate-200 text-slate-500 hover:border-brand-300 hover:text-brand-700"
        }`}>
        ⋯
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 min-w-36 overflow-hidden rounded-xl border border-accent-300 bg-cream py-1 text-sm shadow-xl">
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" disabled={it.disabled}
              onClick={() => { setOpen(false); it.onClick(); }}
              className={`block w-full px-4 py-2 text-left transition hover:bg-sand disabled:opacity-40 ${it.danger ? "text-red-600" : "text-night-900"}`}>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}