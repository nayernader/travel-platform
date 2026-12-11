"use client";

import { findPlace } from "@/components/bookings/trip-hero";
import type { BookingSegment, SeatAssignment } from "@/lib/types-flights";

function timeAt(utc: string, timeZone?: string) {
  const d = new Date(utc);
  if (Number.isNaN(d.getTime())) return { time: "-", date: "" };
  return {
    time: d.toLocaleTimeString("en-GB", { timeZone: timeZone || "UTC", hour: "2-digit", minute: "2-digit" }),
    date: d.toLocaleDateString("en-GB", { timeZone: timeZone || "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }),
  };
}

function hours(fromUtc: string, toUtc: string) {
  const min = Math.round((new Date(toUtc).getTime() - new Date(fromUtc).getTime()) / 60000);
  if (!Number.isFinite(min) || min < 0) return "";
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
}

/**
 * One flight of a booking drawn as a boarding pass: route and times on the left,
 * a green stub with the seats, cabin and reference on the right.
 */
export function BoardingPass({ label, segment, seats, reference, zoneOf, passengers }: {
  label: string;
  segment: BookingSegment;
  seats: SeatAssignment[];
  reference?: string;
  zoneOf: (code: string) => string | undefined;
  passengers: number;
}) {
  const f = segment.flight;
  const dep = timeAt(f.departureTimeUtc, zoneOf(f.departureAirport));
  const arr = timeAt(f.arrivalTimeUtc, zoneOf(f.arrivalAirport));
  const from = findPlace(f.departureAirport);
  const to = findPlace(f.arrivalAirport);
  const duration = hours(f.departureTimeUtc, f.arrivalTimeUtc);

  return (
    <article className="cursor-flight flex flex-col overflow-hidden rounded-2xl border border-accent-300 bg-white shadow-sm sm:flex-row">
      <div className="flex-1 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]">
          <span className="text-accent-600">{label}</span>
          <span className="text-stone-300">·</span>
          <span className="text-night-900">{f.flightNumber}</span>
          <span className="text-stone-300">·</span>
          <span className="text-stone-500">{segment.cabinClass}</span>
        </div>

        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            <p className="font-display text-4xl font-semibold leading-none text-brand-800 sm:text-5xl">{f.departureAirport}</p>
            <p className="mt-1 text-sm text-stone-500">{from?.city ?? ""}</p>
          </div>
          <div className="flex min-w-20 flex-col items-center gap-1 text-brand-600 sm:min-w-32">
            <div className="flex w-full items-center gap-1">
              <span className="h-px flex-1 border-t-2 border-dashed border-accent-300" />
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="rotate-90">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
              </svg>
              <span className="h-px flex-1 border-t-2 border-dashed border-accent-300" />
            </div>
            {duration && <span className="text-[11px] font-medium text-stone-500">{duration}</span>}
          </div>
          <div className="text-right">
            <p className="font-display text-4xl font-semibold leading-none text-brand-800 sm:text-5xl">{f.arrivalAirport}</p>
            <p className="mt-1 text-sm text-stone-500">{to?.city ?? ""}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-sand pt-4 text-sm">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">Departs (local)</p>
            <p className="mt-0.5 text-xl font-semibold text-night-900">{dep.time}</p>
            <p className="text-xs text-stone-500">{dep.date}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">Arrives (local)</p>
            <p className="mt-0.5 text-xl font-semibold text-night-900">{arr.time}</p>
            <p className="text-xs text-stone-500">{arr.date}</p>
          </div>
        </div>
      </div>

      {/* Tear line with two notches, like a real ticket */}
      <div className="relative border-t-2 border-dashed border-accent-300 sm:border-l-2 sm:border-t-0">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-cream sm:-left-3 sm:-top-3" aria-hidden="true" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-cream sm:-bottom-3 sm:-left-3 sm:right-auto sm:top-auto" aria-hidden="true" />
      </div>

      <div className="bg-brand-600 p-5 text-cream sm:w-52 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-300">Seat{seats.length === 1 ? "" : "s"}</p>
        {seats.length ? (
          <ul className="mt-1 space-y-1">
            {seats.map((a) => (
              <li key={a.passengerIndex} className="flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl font-semibold">{a.seatNumber}</span>
                <span className="truncate text-xs text-cream/75">{a.passengerName ?? `Passenger ${a.passengerIndex + 1}`}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-cream/80">Not chosen yet</p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-cream/20 pt-3 text-xs">
          <div>
            <p className="text-cream/60">Passengers</p>
            <p className="font-semibold">{passengers}</p>
          </div>
          <div>
            <p className="text-cream/60">Reference</p>
            <p className="truncate font-mono font-semibold">{reference ?? "-"}</p>
          </div>
        </div>
      </div>
    </article>
  );
}