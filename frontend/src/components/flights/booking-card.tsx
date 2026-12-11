import Link from "next/link";
import { StatusBadge } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import type { FlightBooking } from "@/lib/types-flights";

function at(utc: string, timeZone?: string) {
  const d = new Date(utc);
  if (Number.isNaN(d.getTime())) return { time: "-", date: "" };
  return {
    time: d.toLocaleTimeString("en-GB", { timeZone: timeZone || "UTC", hour: "2-digit", minute: "2-digit" }),
    date: d.toLocaleDateString("en-GB", { timeZone: timeZone || "UTC", weekday: "short", day: "numeric", month: "short" }),
  };
}

/** One flight booking in a list, as a small boarding pass. The whole card opens the booking. */
export function BookingCard({ b, zoneOf }: { b: FlightBooking; zoneOf: (code: string) => string | undefined }) {
  const n = b.passengers.length;
  return (
    <Link href={`/bookings/flights/${b._id}`}
      className="cursor-flight group flex overflow-hidden rounded-2xl border border-accent-300 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="min-w-0 flex-1 space-y-3 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-600">
          {b.reference ?? "Reference pending"} · {b.segments.length > 1 ? "Round trip" : "One way"} · {n} passenger{n === 1 ? "" : "s"}
        </p>
        {b.segments.map((s, i) => {
          const dep = at(s.flight.departureTimeUtc, zoneOf(s.flight.departureAirport));
          const arr = at(s.flight.arrivalTimeUtc, zoneOf(s.flight.arrivalAirport));
          return (
            <div key={s.flight._id + i}>
              <div className="flex items-center gap-3">
                <span className="font-display text-3xl font-semibold leading-none text-brand-800">{s.flight.departureAirport}</span>
                <span className="h-px flex-1 border-t-2 border-dashed border-accent-300" />
                <span className="text-brand-600" aria-hidden="true">✈</span>
                <span className="h-px flex-1 border-t-2 border-dashed border-accent-300" />
                <span className="font-display text-3xl font-semibold leading-none text-brand-800">{s.flight.arrivalAirport}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {i === 0 ? "Outbound" : "Return"} · {s.flight.flightNumber} · {dep.date} · {dep.time} → {arr.time}
                {arr.date !== dep.date ? ` (${arr.date})` : ""} · {s.cabinClass}
              </p>
            </div>
          );
        })}
      </div>
      <div className="flex w-36 shrink-0 flex-col justify-between border-l-2 border-dashed border-accent-300 bg-brand-600 p-4 text-cream">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-300">Total</p>
          <p className="font-display text-xl">{formatMoney(b.totalPrice, b.currency)}</p>
        </div>
        <div className="mt-2 flex flex-col items-start gap-2">
          <StatusBadge status={b.status} />
          <span className="text-xs underline">Open →</span>
        </div>
      </div>
    </Link>
  );
}