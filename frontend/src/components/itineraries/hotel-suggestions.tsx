"use client";

import Link from "next/link";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, Card, CardTitle, EmptyState, Input, LoadingState, Pagination, Select }
  from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { HotelSearchResultItem } from "@/lib/types-hotels";
import type { Itinerary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";
import { useCityNames } from "./use-city-names";

interface HotelSuggestionsData extends Page<HotelSearchResultItem> {
  group: { number: number; checkIn: string; checkOut: string };
}

/** ITN-25: hotels for one city group's dates. */
export function HotelSuggestions({ itinerary }: { itinerary: Itinerary }) {
  const cityName = useCityNames();
  const [group, setGroup] = useState(1);
  const [guests, setGuests] = useState("2");
  const [rooms, setRooms] = useState("1");
  const [fieldErrors, setFieldErrors] = useState<{ guests?: string; rooms?: string }>({});
  const [search, setSearch] = useState<{ group: number; guests: number; rooms: number } | null>(null);
  const [page, setPage] = useState(1);
  const { data, errors, loading } = useApi<HotelSuggestionsData>(
    search ? `/itineraries/${itinerary._id}/hotels` : null,
    search ? { ...search, page } : undefined,
  );

  function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const g = Number(guests);
    const r = Number(rooms);
    const found: typeof fieldErrors = {};
    if (!(Number.isInteger(g) && g >= 1 && g <= 20)) found.guests = "From 1 to 20";
    if (!(Number.isInteger(r) && r >= 1 && r <= 5)) found.rooms = "From 1 to 5";
    setFieldErrors(found);
    if (Object.keys(found).length) return;
    setPage(1);
    setSearch({ group, guests: g, rooms: r });
  }

  return (
    <Card>
      <CardTitle>Find hotels</CardTitle>
      {!itinerary.groups.length ? (
        <p className="mt-2 text-sm text-slate-600">Add at least one day to search for hotels.</p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label="City group" value={group} onChange={(e) => setGroup(Number(e.target.value))}>
              {itinerary.groups.map((g, i) => (
                <option key={g.fromDay} value={i + 1}>
                  {cityName(g.city)}, {formatDate(g.startDate)}
                </option>
              ))}
            </Select>
            <Input label="Guests" type="number" min="1" max="20" value={guests}
              error={fieldErrors.guests} onChange={(e) => setGuests(e.target.value)} />
            <Input label="Rooms" type="number" min="1" max="5" value={rooms}
              error={fieldErrors.rooms} onChange={(e) => setRooms(e.target.value)} />
          </div>
          <Button type="submit">Search hotels</Button>
        </form>
      )}

      {search && (
        <div className="mt-4 space-y-2">
          {loading ? (
            <LoadingState />
          ) : errors ? (
            <FormErrors messages={errors} />
          ) : !data?.items.length ? (
            <EmptyState title="No hotels found" description="Try fewer guests or rooms, or another city group." />
          ) : (
            <>
              <p className="text-xs text-slate-600">
                Check-in {formatDate(data.group.checkIn)}, check-out {formatDate(data.group.checkOut)}
              </p>
              {data.items.map(({ hotel, fromPrice }) => (
                <div key={hotel._id}
                  className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-2 text-sm">
                  <Link className="underline break-words"
                    href={`/hotels/${hotel._id}?checkIn=${data.group.checkIn}&checkOut=${data.group.checkOut}&guests=${search.guests}&rooms=${search.rooms}`}>
                    {hotel.name}
                  </Link>
                  <span className="text-slate-600">
                    {hotel.ratingCount > 0 && `${hotel.ratingAverage.toFixed(1)} rating · `}
                    from {formatMoney(fromPrice)} a night
                  </span>
                </div>
              ))}
              <Pagination page={data.page} total={data.total} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </Card>
  );
}