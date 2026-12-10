"use client";

import { useMemo } from "react";
import type { SeatMapSeat } from "@/lib/types-flights";

interface SeatMapProps {
  seats: SeatMapSeat[];
  /** seatNumber -> passenger index (0-based) chosen on this screen */
  selected: Record<string, number>;
  /** Seats this booking already holds: the map reports them as TAKEN, but they stay selectable */
  own?: string[];
  onPick: (seatNumber: string) => void;
  disabled?: boolean;
}

const WING = "absolute top-1/3 hidden h-28 w-8 bg-sand sm:block";

/** FLT-28: airplane-shaped seat map (nose, fuselage, wings, aisle). */
export function SeatMap({ seats, selected, own = [], onPick, disabled }: SeatMapProps) {
  const { rows, letters } = useMemo(() => {
    const byRow = new Map<number, Map<string, SeatMapSeat>>();
    const set = new Set<string>();
    for (const s of seats) {
      const m = /^(\d+)([A-Z])$/.exec(s.seatNumber);
      if (!m) continue;
      set.add(m[2]);
      const row = byRow.get(Number(m[1])) ?? new Map<string, SeatMapSeat>();
      row.set(m[2], s);
      byRow.set(Number(m[1]), row);
    }
    return { letters: [...set].sort(), rows: [...byRow.entries()].sort((a, b) => a[0] - b[0]) };
  }, [seats]);

  const aisleAfter = Math.floor(letters.length / 2) - 1;
  const size = letters.length <= 4 ? "h-11 w-11" : "h-9 w-9";
  const mine = new Set(own);

  return (
       <div className="cursor-flight space-y-4">
      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
        <Legend className="border-brand-300 bg-white" label="Available" />
        <Legend className="border-brand-600 bg-brand-600" label="Selected" />
        <Legend className="border-accent-400 bg-accent-100" label="Your current seat" />
        <Legend className="border-sand bg-sand" label="Taken" />
      </div>

      <div className="overflow-x-auto py-2">
        <div className="relative mx-auto w-fit px-0 sm:px-8">
          <div className={`${WING} left-0 [clip-path:polygon(100%_0,100%_100%,0_85%,0_35%)]`} />
          <div className={`${WING} right-0 [clip-path:polygon(0_0,0_100%,100%_85%,100%_35%)]`} />

          <div className="relative rounded-t-[4.5rem] rounded-b-3xl border-2 border-sand bg-white px-4 pb-6 pt-10 shadow-sm">
            <div className="mx-auto mb-5 flex h-6 w-24 items-center justify-center rounded-full bg-brand-50 text-[10px] font-medium uppercase tracking-widest text-brand-600">
              Front
            </div>

            <div className="mx-auto w-fit space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="w-6" />
                {letters.map((l, i) => (
                  <span key={l} className={`${size.split(" ")[1]} text-center ${i === aisleAfter ? "mr-6" : ""}`}>
                    {l}
                  </span>
                ))}
              </div>

              {rows.map(([n, cells]) => (
                <div key={n} className="flex items-center gap-1.5">
                  <span className="w-6 text-right text-xs text-slate-500">{n}</span>
                  {letters.map((l, i) => {
                    const seat = cells.get(l);
                    const gap = i === aisleAfter ? "mr-6" : "";
                    if (!seat) return <span key={l} className={`${size} ${gap}`} />;
                    const pick = selected[seat.seatNumber];
                    const isMine = mine.has(seat.seatNumber);
                    const taken = seat.status === "TAKEN" && !isMine;
                    const tone =
                      pick !== undefined
                        ? "border-brand-600 bg-brand-600 text-white"
                        : isMine
                          ? "border-accent-400 bg-accent-100 text-accent-700"
                          : taken
                            ? "cursor-not-allowed border-sand bg-sand text-slate-400"
                            : "border-brand-300 bg-white text-brand-700 hover:bg-brand-50";
                    return (
                      <button
                        key={l}
                        type="button"
                        disabled={disabled || taken}
                        aria-label={`Seat ${seat.seatNumber}${taken ? ", taken" : ""}`}
                        onClick={() => onPick(seat.seatNumber)}
                        className={`relative rounded-t-xl rounded-b-md border text-xs font-medium transition ${size} ${tone} ${gap}`}
                      >
                        {pick !== undefined ? `P${pick + 1}` : taken ? "×" : l}
                        <span className="absolute inset-x-1.5 bottom-0.5 h-1 rounded-full bg-current opacity-20" />
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mx-auto mt-5 h-2 w-16 rounded-full bg-sand" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-4 w-4 rounded-t-md rounded-b border ${className}`} />
      {label}
    </span>
  );
}