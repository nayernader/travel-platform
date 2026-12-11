"use client";

import Link from "next/link";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { useCityNames } from "@/components/itineraries/use-city-names";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { CitySelect } from "@/components/reference/city-select";
import { CountrySelect } from "@/components/reference/country-select";
import { CityPhoto } from "@/components/itineraries/city-photo";
import { Photo } from "@/components/photo";
import { Button, Card, Input, PageContainer, Pagination } from "@/components/ui";
import type { Page } from "@/lib/types";
import type { PublicItinerarySummary } from "@/lib/types-itineraries";
import { MEDIA } from "@/lib/media";
import { useApi } from "@/lib/use-api";

const EMPTY = { q: "", country: "", city: "", minDays: "", maxDays: "" };

/** ITN-20 and ITN-21: anyone can search public itineraries. */
export default function ExplorePage() {
  const [draft, setDraft] = useState(EMPTY);
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [daysError, setDaysError] = useState("");
  const { data, errors, loading } =
    useApi<Page<PublicItinerarySummary>>("/itineraries/public/search", { ...filters, page });
  const cityName = useCityNames();
  const { namesOf } = useCountryNames();

  const set = (key: keyof typeof EMPTY, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  function search(e: React.SyntheticEvent) {
    e.preventDefault();
    const { minDays, maxDays } = draft;
    if ([minDays, maxDays].some((v) => v && !(Number.isInteger(Number(v)) && Number(v) >= 1)))
      return setDaysError("Use whole numbers from 1");
    if (minDays && maxDays && Number(minDays) > Number(maxDays))
      return setDaysError("Min days cannot be more than max days");
    setDaysError("");
    setPage(1);
    setFilters({ ...draft, q: draft.q.trim() });
  }

  function clear() {
    setDraft(EMPTY);
    setFilters(EMPTY);
    setPage(1);
    setDaysError("");
  }

  return (
    <PageContainer>
      <section className="relative mb-7 overflow-hidden rounded-3xl px-6 py-10 text-cream shadow-lg sm:px-10 sm:py-14">
        <Photo src={MEDIA.tile("explore")} alt="" gradient="from-brand-600 to-brand-800" priority />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-800/95 via-brand-700/80 to-brand-600/30" />
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-accent-300/25" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-300">Travel ideas, shared</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Find your next <em className="text-accent-300">story.</em>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-cream/80 sm:text-base">
            Explore real itineraries from fellow travellers, discover new places, and make a trip your own.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-cream/90">
            <span className="rounded-full border border-accent-300/40 bg-white/10 px-3 py-1.5 backdrop-blur">Made by travellers</span>
            <span className="rounded-full border border-accent-300/40 bg-white/10 px-3 py-1.5 backdrop-blur">Ready to customize</span>
          </div>
        </div>
      </section>

      <Card className="mb-8 !rounded-2xl !p-5 sm:!p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Narrow your search</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">What kind of trip are you looking for?</h2>
          </div>
          {(filters.q || filters.country || filters.city || filters.minDays || filters.maxDays) && (
            <button type="button" onClick={clear} className="text-sm font-medium text-slate-500 transition hover:text-brand-700">
              Reset filters
            </button>
          )}
        </div>
        <form onSubmit={search} noValidate className="space-y-5">
          <Input label="Keyword" placeholder="Try a title, country or city" maxLength={100} value={draft.q}
            onChange={(e) => set("q", e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CountrySelect value={draft.country}
              onChange={(code) => setDraft((d) => ({ ...d, country: code, city: "" }))} />
            <CitySelect value={draft.city} countryCode={draft.country || undefined}
              onChange={(id) => set("city", id)} />
            <Input label="Minimum days" type="number" min="1" placeholder="Any" value={draft.minDays} error={daysError}
              onChange={(e) => set("minDays", e.target.value)} />
            <Input label="Maximum days" type="number" min="1" placeholder="Any" value={draft.maxDays}
              onChange={(e) => set("maxDays", e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">Choose a destination or leave filters open to browse everything.</p>
            <Button type="submit" className="min-w-32">Explore trips <span aria-hidden="true">→</span></Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading itineraries">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="h-40 bg-gradient-to-br from-sand to-cream" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded bg-slate-100" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
                <div className="h-3 w-full rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : errors ? (
        <FormErrors messages={errors} />
      ) : !data?.items.length ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-2xl text-brand-700" aria-hidden="true">⌕</span>
          <h2 className="mt-4 text-xl font-semibold text-slate-900">No trips found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Try changing your destination or dates, or clear your filters to see every shared itinerary.
          </p>
          <Button variant="outline" className="mt-5" onClick={clear}>Clear filters</Button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">The community collection</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">Trips to inspire you</h2>
            </div>
            <p className="text-sm text-slate-500">{data.total} itinerary{data.total === 1 ? "" : "s"}</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((it) => (
              <Link key={it._id} href={`/explore/${it._id}`} className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500">
                <article className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 group-hover:-translate-y-1 group-hover:border-brand-200 group-hover:shadow-lg">
                  <div className="relative flex h-40 items-end overflow-hidden p-5">
                    <CityPhoto cityId={it.cities[0]} className="transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-night-900/70 via-night-900/10 to-transparent" />
                    <span className="relative rounded-full border border-accent-300/60 bg-cream/90 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm backdrop-blur">
                      {namesOf(it.countries)}
                    </span>
                    <span className="absolute right-4 top-4 rounded-full bg-brand-600/90 px-3 py-1.5 text-xs font-semibold text-cream shadow-sm backdrop-blur">
                      {it.days} {it.days === 1 ? "day" : "days"}
                    </span>
                  </div>
                  <div className="flex min-h-48 flex-col p-5">
                    <h3 className="line-clamp-2 break-words font-display text-xl font-semibold leading-snug text-night-900 transition-colors group-hover:text-brand-800">
                      {it.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-600">
                      {it.cities.map(cityName).join(" · ") || "A traveller-shared itinerary"}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-800 ring-1 ring-inset ring-brand-100">
                          {it.author.name.trim().charAt(0).toUpperCase() || "T"}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500">Shared by</p>
                          <p className="truncate text-sm font-medium text-slate-800">{it.author.name}</p>
                        </div>
                      </div>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-50 text-slate-500 transition group-hover:bg-brand-600 group-hover:text-white" aria-hidden="true">→</span>
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>
          <div className="mt-7">
            <Pagination page={data.page} total={data.total} onPageChange={setPage} />
          </div>
        </>
      )}
    </PageContainer>
  );
}