"use client";

import Link from "next/link";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { AirportSearch } from "./airport-search";
import { Button, Card, CardTitle, Input, LoadingState, Pagination, Select } from "@/components/ui";
import { formatDuration, formatLocalTime, formatMoney } from "@/lib/format";
import { CABINS, isRoundTrip, type FlightList, type FlightSearchResponse } from "@/lib/types-flights";
import type { Itinerary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";

interface FlightSuggestionsData {
  destinations: { airport: string; name: string; results: FlightSearchResponse }[];
}

/** ITN-26: one-way or round-trip flights to the city of the first day (reuses FLT-11, FLT-12). */
export function FlightSuggestions({ itinerary }: { itinerary: Itinerary }) {
  const first = itinerary.days[0];
  const last = itinerary.days[itinerary.days.length - 1];
  const [origin, setOrigin] = useState("");
  const [tripType, setTripType] = useState("one-way");
  const [date, setDate] = useState(first?.date ?? "");
  const [returnDate, setReturnDate] = useState(last?.date ?? "");
  const [passengers, setPassengers] = useState("1");
  const [cabinClass, setCabinClass] = useState("");
  const [sortBy, setSortBy] = useState("departureTime");
  const [fieldErrors, setFieldErrors] =
    useState<{ origin?: string; date?: string; returnDate?: string; passengers?: string }>({});
  const [search, setSearch] = useState<Record<string, string> | null>(null);
  const [page, setPage] = useState(1);
  const { data, errors, loading } = useApi<FlightSuggestionsData>(
    search ? `/itineraries/${itinerary._id}/flights` : null,
    search ? { ...search, page } : undefined,
  );
  const roundTrip = tripType === "round-trip";

  function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const n = Number(passengers);
    const found: typeof fieldErrors = {};
    if (!origin) found.origin = "Choose where you fly from";
    if (!date) found.date = "Choose a date";
    if (roundTrip && !returnDate) found.returnDate = "Choose a date";
    else if (roundTrip && returnDate < date) found.returnDate = "Return cannot be before outbound";
    if (!(Number.isInteger(n) && n >= 1 && n <= 9)) found.passengers = "From 1 to 9";
    setFieldErrors(found);
    if (Object.keys(found).length) return;
    setPage(1);
    setSearch({
      originAirport: origin, tripType, date, returnDate: roundTrip ? returnDate : "",
      passengers, cabinClass, sortBy,
    });
  }

  function list(title: string, flights: FlightList) {
    return (
      <div className="space-y-2">
        <p className="text-sm font-semibold">{title}</p>
        {!flights.items.length && <p className="text-sm text-slate-500">No flights found.</p>}
        {flights.items.map((f) => (
          <div key={f._id} className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-2 text-sm">
            <span>
              <Link className="underline" href={`/flights/${f._id}?passengers=${search?.passengers ?? 1}`}>
                {f.flightNumber}
              </Link>
              <span className="ml-2 text-slate-600">
                {f.departureAirport} to {f.arrivalAirport} ·{" "}
                {formatLocalTime(f.departureTimeUtc, f.departureTimeZone)} ·{" "}
                {formatDuration(f.durationMinutes)}
              </span>
            </span>
            <span className="text-slate-600">from {formatMoney(f.fromPrice)}</span>
          </div>
        ))}
      </div>
    );
  }

  const lists = data?.destinations.flatMap((d) =>
    isRoundTrip(d.results) ? [d.results.outbound, d.results.return] : [d.results]) ?? [];
  const mostResults = Math.max(0, ...lists.map((l) => l.total));

  return (
    <Card>
      <CardTitle>Find flights</CardTitle>
      {!first ? (
        <p className="mt-2 text-sm text-slate-600">Add at least one day to search for flights.</p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-3 space-y-3">
          <AirportSearch label="Origin airport" value={origin} error={fieldErrors.origin}
  onChange={setOrigin} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label="Trip" value={tripType} onChange={(e) => setTripType(e.target.value)}>
              <option value="one-way">One way</option>
              <option value="round-trip">Round trip</option>
            </Select>
            <Input label="Outbound" type="date" value={date} error={fieldErrors.date}
              onChange={(e) => setDate(e.target.value)} />
            {roundTrip && (
              <Input label="Return" type="date" value={returnDate} error={fieldErrors.returnDate}
                onChange={(e) => setReturnDate(e.target.value)} />
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Passengers" type="number" min="1" max="9" value={passengers}
              error={fieldErrors.passengers} onChange={(e) => setPassengers(e.target.value)} />
            <Select label="Cabin" value={cabinClass} onChange={(e) => setCabinClass(e.target.value)}>
              <option value="">Any</option>
              {CABINS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Select label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="departureTime">Departure time</option>
              <option value="price">Price</option>
              <option value="duration">Duration</option>
            </Select>
          </div>
          <Button type="submit">Search flights</Button>
        </form>
      )}

      {search && (
        <div className="mt-4 space-y-4">
          {loading ? (
            <LoadingState />
          ) : errors ? (
            <FormErrors messages={errors} />
          ) : (
            <>
              {data?.destinations.map((d) => (
                <div key={d.airport} className="space-y-3">
                  {isRoundTrip(d.results) ? (
                    <>
                      {list(`To ${d.airport}, outbound`, d.results.outbound)}
                      {list(`From ${d.airport}, return`, d.results.return)}
                    </>
                  ) : (
                    list(`To ${d.airport}, ${d.name}`, d.results)
                  )}
                </div>
              ))}
              <Pagination page={page} total={mostResults} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </Card>
  );
}