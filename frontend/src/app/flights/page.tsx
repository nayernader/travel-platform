"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { FlightRow } from "@/components/flights/flight-row";
import { FlightSearchForm } from "@/components/flights/flight-search-form";
import { PopularCities, SearchHero } from "@/components/search-hero";
import { Button, CardsSkeleton, EmptyState, LoadingState, PageContainer, Pagination, Select } from "@/components/ui";
import { MEDIA } from "@/lib/media";
import { useApi } from "@/lib/use-api";
import {
  isRoundTrip, parseQuery, toApiParams, toSearchString,
  type FlightList, type FlightSearchResponse,
} from "@/lib/types-flights";

/** What ↑ and ↓ mean for each sort */
const ORDER_LABEL: Record<"price" | "duration" | "departureTime", [string, string]> = {
  price: ["Lowest first", "Highest first"],
  duration: ["Shortest first", "Longest first"],
  departureTime: ["Earliest first", "Latest first"],
};

function FlightsContent() {
  const params = useSearchParams();
  const router = useRouter();
  const q = parseQuery(params);
  const [outId, setOutId] = useState("");
  const [retId, setRetId] = useState("");

  const ready = !!(q.from && q.to && q.date);
  const roundTrip = !!q.returnDate;
  const priceError = q.min && q.max && Number(q.min) > Number(q.max)
    ? "Minimum price cannot be greater than maximum price." : "";

  // FLT-15: no request when min > max
  const { data, errors, loading } = useApi<FlightSearchResponse>(
    ready && !priceError ? "/flights/search" : null,
    ready ? toApiParams(q) : {},
  );

  const go = (next: Partial<typeof q>) => router.push(`/flights?${toSearchString({ ...q, ...next })}`);

  const carry = toSearchString({ ...q, page: 1, sort: "price", order: "asc", min: "", max: "", from: "", to: "", date: "", returnDate: "" });
  const detailsHref = (id: string, ret?: string) =>
    `/flights/${id}?${carry}${ret ? `&return=${ret}` : ""}`;

  const round = data && isRoundTrip(data) ? data : null;
  const oneWay: FlightList | null = data && !isRoundTrip(data) ? data : null;
  const pager = round ? round.outbound : oneWay;

  function column(title: string, list: FlightList, sel: string, pick: (id: string) => void) {
    return (
      <div className="space-y-3">
        <h2 className="font-display text-xl">{title}</h2>
        {!list.items.length && <EmptyState title="No flights found" description="Try another date or airport." />}
        {list.items.map((f) => (
          <FlightRow key={f._id} f={f} action={
            <Button type="button" variant={sel === f._id ? undefined : "ghost"} onClick={() => pick(f._id)}>
              {sel === f._id ? "Selected" : "Select"}
            </Button>} />
        ))}
      </div>
    );
  }

  return (
    <PageContainer>
      <SearchHero
        photo={MEDIA.tile("flights")}
        eyebrow="Flights from 8 cities"
        title={<>Where are you <em className="text-accent-300">flying</em> next?</>}
        text="Search by airport or city, compare cabins and fares, and hold your seats for 10 minutes while you pay."
      >
        <FlightSearchForm key={params.toString()} initial={q} onSearch={(next) => go(next)} />
      </SearchHero>

      {!ready && (
        <PopularCities
          title={`Popular from ${q.from || "CAI"}`}
          exclude={q.from ? undefined : "cairo"}
          sub={(d) => `${q.from || "CAI"} → ${d.airport}`}
          onPick={(d) => go({ from: q.from && q.from !== d.airport ? q.from : "CAI", to: d.airport, page: 1 })}
        />
      )}

      {ready && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Your search</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {q.from} → {q.to} · {q.date}{roundTrip ? ` · back ${q.returnDate}` : ""}
            </h2>
          </div>
          <div className="flex items-end gap-2">
            <Select label="Sort by" value={q.sort} onChange={(e) => go({ sort: e.target.value as typeof q.sort, page: 1 })}>
              <option value="price">Price</option>
              <option value="duration">Duration</option>
              <option value="departureTime">Departure time</option>
            </Select>
            {/* Direction: click to flip between ↑ (lowest/shortest/earliest first) and ↓ */}
            <button type="button" onClick={() => go({ order: q.order === "desc" ? "asc" : "desc", page: 1 })}
              title="Change the sort direction"
              className="inline-flex h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-brand-400 hover:text-brand-700">
              <span aria-hidden="true" className="text-base text-brand-600">{q.order === "desc" ? "↓" : "↑"}</span>
              {ORDER_LABEL[q.sort][q.order === "desc" ? 1 : 0]}
            </button>
          </div>
        </div>
      )}
      {priceError && <FormErrors messages={[priceError]} />}
      {loading && <CardsSkeleton count={4} label="Searching flights" />}
      {errors && <FormErrors messages={errors} />}

      {oneWay && (
        <div className="space-y-3">
          {!oneWay.items.length && <EmptyState title="No flights found" description="Try another date, airport or price range." />}
          {oneWay.items.map((f) => (
            <FlightRow key={f._id} f={f} action={<Link href={detailsHref(f._id)}><Button type="button">View</Button></Link>} />
          ))}
        </div>
      )}

      {round && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {column("Outbound", round.outbound, outId, setOutId)}
            {column("Return", round.return, retId, setRetId)}
          </div>
          {outId && retId && (
            <div className="mt-4">
              <Link href={detailsHref(outId, retId)}><Button type="button">Continue with both flights</Button></Link>
            </div>
          )}
        </>
      )}

      {pager && <Pagination page={pager.page} total={pager.total} onPageChange={(p) => go({ page: p })} />}
    </PageContainer>
  );
}

export default function FlightsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <FlightsContent />
    </Suspense>
  );
}