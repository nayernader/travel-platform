"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { HotelCard } from "@/components/hotels/hotel-card";
import { HotelSearchForm } from "@/components/hotels/hotel-search-form";
import { PopularCities, SearchHero } from "@/components/search-hero";
import { CardsSkeleton, EmptyState, LoadingState, PageContainer, Pagination, Select } from "@/components/ui";
import { MEDIA } from "@/lib/media";
import { useApi } from "@/lib/use-api";
import {
  parseHotelQuery,
  toHotelApiParams,
  toHotelSearchString,
  type HotelQuery,
  type HotelSearchResponse,
} from "@/lib/types-hotels";

function HotelsContent() {
  const params = useSearchParams();
  const router = useRouter();
  const q = parseHotelQuery(params);

  const ready = !!((q.city || q.country) && q.checkIn && q.checkOut);
  const priceError =
    q.min && q.max && Number(q.min) > Number(q.max)
      ? "Minimum price cannot be greater than maximum price."
      : "";

  // HTL-11, HTL-12: call /hotels/search when destination and dates are provided
  const { data, errors, loading } = useApi<HotelSearchResponse>(
    ready && !priceError ? "/hotels/search" : null,
    ready ? toHotelApiParams(q) : {},
  );

  const go = (next: Partial<HotelQuery>) => {
    router.push(`/hotels?${toHotelSearchString({ ...q, ...next })}`);
  };

  const destinationDesc = q.city
    ? `in ${q.city.charAt(0).toUpperCase() + q.city.slice(1)}`
    : q.country
    ? `in ${q.country}`
    : "";

  return (
    <PageContainer>
      <SearchHero
        photo={MEDIA.tile("hotels")}
        eyebrow="Hotels in 8 cities"
        title={<>Where are you <em className="text-accent-300">staying</em>?</>}
        text="Choose a city or a country and your dates. See free rooms, prices per night and guest ratings, and hold your rooms for 10 minutes while you pay."
      >
        <HotelSearchForm key={params.toString()} initial={q} onSearch={(next) => go(next)} />
      </SearchHero>

      {!ready && (
        <PopularCities
          title="Popular places to stay"
          sub={(d) => d.country}
          onPick={(d) => go({ city: d.cityId, country: "", page: 1 })}
        />
      )}

      {ready && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Your search</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              Hotels {destinationDesc} · {q.checkIn} to {q.checkOut} · {q.guests} guest{q.guests === 1 ? "" : "s"} · {q.rooms} room{q.rooms === 1 ? "" : "s"}
            </h2>
          </div>
          <Select
            label="Sort by"
            value={q.sort}
            onChange={(e) => go({ sort: e.target.value as typeof q.sort, page: 1 })}
          >
            <option value="price">Price (lowest first)</option>
            <option value="rating">Rating (highest first)</option>
          </Select>
        </div>
      )}
      {priceError && <FormErrors messages={[priceError]} />}
      {loading && <CardsSkeleton count={4} label="Searching hotels" />}
      {errors && <FormErrors messages={errors} />}

      {data && (
        <div className="space-y-4">
          {!data.items.length ? (
            <EmptyState
              title="No hotels found"
              description="No hotels match your search criteria. Try different dates, destination, or price and rating filters."
            />
          ) : (
            data.items.map((item) => (
              <HotelCard key={item.hotel._id} item={item} query={q} />
            ))
          )}
        </div>
      )}

      {data && data.total > 0 && (
        <div className="mt-6">
          <Pagination
            page={data.page}
            total={data.total}
            onPageChange={(p) => go({ page: p })}
          />
        </div>
      )}
    </PageContainer>
  );
}

export default function HotelsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <HotelsContent />
    </Suspense>
  );
}