"use client";

import { CityPhoto } from "@/components/itineraries/city-photo";
import { StatusBadge } from "@/components/ui";
import { DESTINATIONS } from "@/lib/destinations";

/** Finds one of our 8 cities by its id ("dubai"), name ("Dubai") or airport code ("DXB"). */
export function findPlace(value?: string) {
  const v = (value ?? "").trim().toLowerCase();
  if (!v) return undefined;
  return DESTINATIONS.find((d) => d.cityId === v || d.city.toLowerCase() === v || d.airport.toLowerCase() === v);
}

/**
 * Top of a booking page: city photo under a green overlay, a big title ("You're going to Dubai"),
 * the reference and the status. Used by the flight and the hotel booking pages.
 */
export function TripHero({ eyebrow, title, subtitle, reference, status, place }: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  reference?: string;
  status: string;
  /** City id, city name or airport code; used for the photo */
  place?: string;
}) {
  const city = findPlace(place);
  return (
    <header className="relative overflow-hidden rounded-3xl p-6 text-cream shadow-lg sm:p-9">
      <CityPhoto cityId={city?.cityId} priority />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-800/95 via-brand-700/85 to-brand-600/40" />
      <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border border-accent-300/25" />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-300">{eyebrow}</p>
          <h1 className="mt-2 break-words font-display text-3xl font-semibold leading-tight sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-cream/80 sm:text-base">{subtitle}</p>}
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {reference && (
            <span className="rounded-full border border-accent-300/50 bg-white/10 px-3 py-1.5 font-mono text-sm tracking-wider text-cream backdrop-blur">
              {reference}
            </span>
          )}
          <StatusBadge status={status} />
        </div>
      </div>
    </header>
  );
}