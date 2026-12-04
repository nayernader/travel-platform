"use client";

import Link from "next/link";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { useCityNames } from "@/components/itineraries/use-city-names";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { CitySelect } from "@/components/reference/city-select";
import { CountrySelect } from "@/components/reference/country-select";
import { Button, Card, EmptyState, Input, LoadingState, PageContainer, PageHeader, Pagination }
  from "@/components/ui";
import type { Page } from "@/lib/types";
import type { PublicItinerarySummary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";

const EMPTY = { q: "", country: "", city: "", minDays: "", maxDays: "" };

/** ITN-20 and ITN-21: anyone can search public itineraries. */
export default function ExplorePage() {
  const [draft, setDraft] = useState(EMPTY); // what is typed
  const [filters, setFilters] = useState(EMPTY); // what was searched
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
      <PageHeader title="Explore trips" description="Itineraries shared by travellers" />

      <Card className="mb-6">
        <form onSubmit={search} noValidate className="space-y-3">
          <Input label="Keyword" placeholder="Title, country or city" maxLength={100} value={draft.q}
            onChange={(e) => set("q", e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <CountrySelect value={draft.country}
              onChange={(code) => setDraft((d) => ({ ...d, country: code, city: "" }))} />
            <CitySelect value={draft.city} countryCode={draft.country || undefined}
              onChange={(id) => set("city", id)} />
            <Input label="Min days" type="number" min="1" value={draft.minDays} error={daysError}
              onChange={(e) => set("minDays", e.target.value)} />
            <Input label="Max days" type="number" min="1" value={draft.maxDays}
              onChange={(e) => set("maxDays", e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button type="submit">Search</Button>
            <Button type="button" variant="outline" onClick={clear}>Clear</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <LoadingState />
      ) : errors ? (
        <FormErrors messages={errors} />
      ) : !data?.items.length ? (
        <EmptyState title="No trips found" description="Try another keyword or clear the filters."
          action={<Button variant="outline" onClick={clear}>Clear filters</Button>} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.items.map((it) => (
              <Link key={it._id} href={`/explore/${it._id}`}>
                <Card className="h-full hover:border-brand-300">
                  <h2 className="text-2xl break-words">{it.title}</h2>
                  <p className="mt-2 text-sm text-slate-600">{namesOf(it.countries)}</p>
                  <p className="text-sm text-slate-600">
                    {it.cities.map(cityName).join(", ")}
                    {it.cities.length > 0 && " · "}
                    {it.days} {it.days === 1 ? "day" : "days"}
                  </p>
                  <p className="text-sm text-slate-600">By {it.author.name}</p>
                </Card>
              </Link>
            ))}
          </div>
          <Pagination page={data.page} total={data.total} onPageChange={setPage} />
        </>
      )}
    </PageContainer>
  );
}