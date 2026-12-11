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
  /** "Economy", "Premium Economy", "Business" or "First": decides the seat letters, like the backend */
  cabinClass?: string;
}

/** Same letters as the backend (seat-layout.util.ts): 2-2 in First and Business, 3-3 in the others. */
function lettersFor(cabinClass: string | undefined, seats: SeatMapSeat[]) {
  const c = (cabinClass ?? "").toLowerCase();
  if (c === "first" || c === "business") return ["A", "C", "D", "F"];
  if (c) return ["A", "B", "C", "D", "E", "F"];
  // Unknown class: use the letters the seats themselves have
  const found = new Set(seats.map((s) => /^\d+([A-Z])$/.exec(s.seatNumber)?.[1]).filter(Boolean) as string[]);
  return found.size ? [...found].sort() : ["A", "B", "C", "D", "E", "F"];
}

/**
 * FLT-28: an upright airplane seen from above (nose at the top, wings, tail).
 * Only the seats the backend sells on this flight are buttons, with their real names.
 * The rest of the cabin is drawn faded so the plane looks real, but cannot be clicked.
 */
export function SeatMap({ seats, selected, own = [], onPick, disabled, cabinClass }: SeatMapProps) {
  const letters = useMemo(() => lettersFor(cabinClass, seats), [cabinClass, seats]);
  const real = useMemo(() => new Map(seats.map((s) => [s.seatNumber, s])), [seats]);
  const realRows = useMemo(
    () => Math.max(1, ...seats.map((s) => Number(/^(\d+)/.exec(s.seatNumber)?.[1] ?? 0))),
    [seats],
  );
  // Draw a few more rows than the flight sells, so it always looks like a full cabin
  const rowCount = Math.max(realRows + 3, 9);
  const exitRow = Math.ceil(rowCount / 2);
  const aisleAfter = letters.length / 2 - 1;
  const wide = letters.length <= 4;
  const seatSize = wide ? "h-12 w-11" : "h-11 w-9";
  const mine = new Set(own);

  return (
    <div className="cursor-flight space-y-4">
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
        <Legend className="border-brand-400 bg-white" label="Available" />
        <Legend className="border-brand-600 bg-brand-600" label="Selected" />
        <Legend className="border-accent-400 bg-accent-100" label="Your current seat" />
        <Legend className="border-stone-300 bg-stone-200" label="Taken" />
        <Legend className="border-dashed border-stone-200 bg-stone-50" label="Not sold on this flight" />
      </div>
      <p className="text-xs text-slate-500">
        This flight sells {seats.length} seat{seats.length === 1 ? "" : "s"} in this cabin ({seats.filter((s) => s.status === "AVAILABLE").length} free).
      </p>

      <div className="overflow-x-auto py-4">
        <div className="relative mx-auto w-fit px-14 sm:px-28">
          {/* Wings, behind the body */}
          <div
            className="absolute left-0 top-[38%] h-44 w-14 bg-gradient-to-l from-stone-300 to-stone-200 sm:w-28 [clip-path:polygon(100%_0,100%_70%,0_100%,0_78%)]"
            aria-hidden="true"
          />
          <div
            className="absolute right-0 top-[38%] h-44 w-14 bg-gradient-to-r from-stone-300 to-stone-200 sm:w-28 [clip-path:polygon(0_0,0_70%,100%_100%,100%_78%)]"
            aria-hidden="true"
          />
          {/* Engines under the wings */}
          <div className="absolute left-6 top-[44%] hidden h-12 w-5 rounded-full bg-stone-400 sm:left-12 sm:block" aria-hidden="true" />
          <div className="absolute right-6 top-[44%] hidden h-12 w-5 rounded-full bg-stone-400 sm:right-12 sm:block" aria-hidden="true" />
          {/* Tail wings */}
          <div
            className="absolute bottom-2 left-1/2 h-20 w-[calc(100%-4rem)] -translate-x-1/2 bg-gradient-to-b from-stone-200 to-stone-300 sm:w-[calc(100%-9rem)] [clip-path:polygon(50%_0,100%_75%,100%_100%,50%_82%,0_100%,0_75%)]"
            aria-hidden="true"
          />

          <div className="relative">
            {/* Nose with cockpit windows */}
            <div className="relative mx-auto h-28 rounded-t-[50%_100%] border-2 border-b-0 border-stone-200 bg-white" aria-hidden="true">
              <div className="absolute left-1/2 top-10 flex -translate-x-1/2 gap-1">
                <span className="h-3 w-5 -skew-x-12 rounded-sm bg-night-700/80" />
                <span className="h-3 w-5 rounded-sm bg-night-700/80" />
                <span className="h-3 w-5 skew-x-12 rounded-sm bg-night-700/80" />
              </div>
            </div>

            {/* Cabin */}
            <div className="relative border-x-2 border-stone-200 bg-white px-6 pb-4">
              <div className="mx-auto mb-4 flex w-fit gap-2 text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                <span className="rounded bg-stone-100 px-2 py-1">Galley</span>
                <span className="rounded bg-stone-100 px-2 py-1">WC</span>
              </div>

              <div className="mx-auto w-fit space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-400">
                  <span className="w-5" />
                  {letters.map((l, i) => (
                    <span key={l} className={`${seatSize.split(" ")[1]} text-center ${i === aisleAfter ? "mr-7" : ""}`}>
                      {l}
                    </span>
                  ))}
                </div>

                {Array.from({ length: rowCount }, (_, r) => r + 1).map((n) => (
                  <div key={n}>
                    {n === exitRow && (
                      <div className="mb-2 flex items-center justify-between text-[9px] font-bold uppercase tracking-widest text-red-400">
                        <span>◂ Exit</span>
                        <span>Exit ▸</span>
                      </div>
                    )}
                    <div className="relative flex items-center gap-1.5">
                      {/* Windows on both sides of the body */}
                      <span className="absolute -left-5 top-1/2 h-4 w-2 -translate-y-1/2 rounded-full bg-sky-100 ring-1 ring-sky-200" aria-hidden="true" />
                      <span className="absolute -right-5 top-1/2 h-4 w-2 -translate-y-1/2 rounded-full bg-sky-100 ring-1 ring-sky-200" aria-hidden="true" />

                      <span className="w-5 text-right text-[11px] font-semibold text-stone-400">{n}</span>
                      {letters.map((l, i) => {
                        const name = `${n}${l}`;
                        const seat = real.get(name);
                        const gap = i === aisleAfter ? "mr-7" : "";
                        if (!seat) {
                          return (
                            <span
                              key={l}
                              title="Not sold on this flight"
                              aria-hidden="true"
                              className={`${seatSize} ${gap} relative rounded-t-xl rounded-b-md border border-dashed border-stone-200 bg-stone-50`}
                            />
                          );
                        }
                        const pick = selected[name];
                        const isMine = mine.has(name);
                        const taken = seat.status === "TAKEN" && !isMine;
                        const tone =
                          pick !== undefined
                            ? "border-brand-600 bg-brand-600 text-cream shadow-md"
                            : isMine
                              ? "border-accent-400 bg-accent-100 text-accent-700"
                              : taken
                                ? "cursor-not-allowed border-stone-300 bg-stone-200 text-stone-400"
                                : "border-brand-400 bg-white text-brand-700 hover:-translate-y-0.5 hover:bg-brand-50 hover:shadow";
                        return (
                          <button
                            key={l}
                            type="button"
                            disabled={disabled || taken}
                            title={taken ? `Seat ${name} is taken` : `Seat ${name}`}
                            aria-label={`Seat ${name}${taken ? ", taken" : pick !== undefined ? `, passenger ${pick + 1}` : ""}`}
                            aria-pressed={pick !== undefined}
                            onClick={() => onPick(name)}
                            className={`relative flex flex-col items-center justify-end rounded-t-xl rounded-b-md border-2 pb-1 text-[11px] font-semibold transition ${seatSize} ${tone} ${gap}`}
                          >
                            {/* Headrest */}
                            <span className="absolute inset-x-1.5 top-1 h-1.5 rounded-full bg-current opacity-25" />
                            {pick !== undefined ? `P${pick + 1}` : taken ? "×" : name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tail */}
            <div className="relative mx-auto h-32 w-full bg-white [clip-path:polygon(0_0,100%_0,58%_100%,42%_100%)]" aria-hidden="true">
              <span className="absolute left-1/2 top-6 h-24 w-1.5 -translate-x-1/2 rounded-full bg-stone-300" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-4 w-4 rounded-t-md rounded-b border-2 ${className}`} />
      {label}
    </span>
  );
}