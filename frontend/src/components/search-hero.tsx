"use client";

import { Photo } from "@/components/photo";
import { DESTINATIONS, type Destination } from "@/lib/destinations";
import { MEDIA } from "@/lib/media";

/**
 * Green photo header with the search form on top of it, like the Explore page.
 * Used by the Flights and Hotels search pages.
 */
export function SearchHero({ photo, eyebrow, title, text, actions, children }: {
  /** A photo from public/images, e.g. MEDIA.tile("flights") */
  photo: string;
  eyebrow: string;
  title: React.ReactNode;
  text: string;
  /** Buttons at the top right of the header (e.g. "Write a post") */
  actions?: React.ReactNode;
  /** The search form, shown in a white card over the bottom of the header */
  children: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      <section className="relative overflow-hidden rounded-3xl px-6 pb-24 pt-10 text-cream shadow-lg sm:px-10 sm:pt-12">
        <Photo src={photo} alt="" gradient="from-brand-600 to-brand-800" priority />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-800/95 via-brand-700/80 to-brand-600/35" />
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-accent-300/25" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-300">{eyebrow}</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">{title}</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-cream/80 sm:text-base">{text}</p>
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </section>
      <div className="relative -mt-16 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:mx-6 sm:p-6">{children}</div>
    </div>
  );
}

/** City photo cards shown before a search: one click fills the form with that city. */
export function PopularCities({ title, exclude, onPick, sub }: {
  title: string;
  /** City id to leave out (e.g. Cairo when flying from Cairo) */
  exclude?: string;
  onPick: (d: Destination) => void;
  /** Small line under the city name, e.g. the airport code */
  sub: (d: Destination) => string;
}) {
  return (
    <section>
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Ideas to start with</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {DESTINATIONS.filter((d) => d.cityId !== exclude).map((d) => (
          <button key={d.cityId} type="button" onClick={() => onPick(d)}
            className="group relative h-36 overflow-hidden rounded-2xl text-left shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500">
            <Photo src={MEDIA.city(d.cityId)} alt={d.city} gradient={d.gradient}
              className="transition-transform duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-night-900/75 via-night-900/10 to-transparent" />
            <span className="absolute bottom-3 left-4 right-4">
              <span className="block font-display text-2xl leading-none text-white">{d.city}</span>
              <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-300">{sub(d)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}