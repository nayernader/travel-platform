"use client";

import { useState } from "react";
import { CitySelect } from "@/components/reference/city-select";
import { CountrySelect } from "@/components/reference/country-select";
import { Button, DateField, Input, Select, todayISO } from "@/components/ui";
import type { HotelQuery } from "@/lib/types-hotels";

/** HTL-11, HTL-12 hotel search form. Validates for comfort only (GEN-13). */
export function HotelSearchForm({
  initial,
  onSearch,
}: {
  initial: HotelQuery;
  onSearch: (q: HotelQuery) => void;
}) {
  const [q, setQ] = useState(initial);
  const [searchType, setSearchType] = useState<"city" | "country">(
    initial.country && !initial.city ? "country" : "city"
  );
  const [err, setErr] = useState<Record<string, string>>({});

  const set = <K extends keyof HotelQuery>(k: K, v: HotelQuery[K]) =>
    setQ((x) => ({ ...x, [k]: v }));
  const num = (v: string, def = 1) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const x: Record<string, string> = {};

    if (searchType === "city" && !q.city) {
      x.city = "Choose a destination city.";
    }
    if (searchType === "country" && !q.country) {
      x.country = "Choose a destination country.";
    }
    if (!q.checkIn) {
      x.checkIn = "Choose a check-in date.";
    }
    if (!q.checkOut) {
      x.checkOut = "Choose a check-out date.";
    }
    if (q.checkIn && q.checkOut && q.checkOut <= q.checkIn) {
      x.checkOut = "Check-out must be after check-in.";
    }
    if (q.checkIn) {
      const today = new Date().toISOString().slice(0, 10);
      if (q.checkIn < today) {
        x.checkIn = "Check-in cannot be in the past.";
      }
    }
    if (q.guests < 1) {
      x.guests = "At least one guest is required.";
    }
    if (q.guests > 20) {
      x.guests = "At most 20 guests per search.";
    }
    if (q.rooms < 1) {
      x.rooms = "At least one room is required.";
    }
    if (q.rooms > 5) {
      x.rooms = "At most 5 rooms per search.";
    }
    if (q.min && q.max && Number(q.min) > Number(q.max)) {
      x.max = "Minimum price cannot be greater than maximum price.";
    }

    setErr(x);
    if (Object.keys(x).length > 0) return;

    onSearch({
      ...q,
      city: searchType === "city" ? q.city : "",
      country: searchType === "country" ? q.country : "",
      page: 1,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex gap-2">
        <Button
          type="button"
          variant={searchType === "city" ? undefined : "ghost"}
          onClick={() => {
            setSearchType("city");
            set("country", "");
          }}
        >
          By city
        </Button>
        <Button
          type="button"
          variant={searchType === "country" ? undefined : "ghost"}
          onClick={() => {
            setSearchType("country");
            set("city", "");
          }}
        >
          By country
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {searchType === "city" ? (
          <CitySelect
            label="Destination city"
            value={q.city}
            error={err.city}
            onChange={(id) => set("city", id)}
          />
        ) : (
          <CountrySelect
            label="Destination country"
            value={q.country}
            error={err.country}
            onChange={(code) => set("country", code)}
          />
        )}

        <DateField
          label="Check-in date"
          value={q.checkIn}
          error={err.checkIn}
          min={todayISO()}
          onChange={(v) => set("checkIn", v)}
        />

        <DateField
          label="Check-out date"
          value={q.checkOut}
          error={err.checkOut}
          min={q.checkIn || todayISO()}
          onChange={(v) => set("checkOut", v)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Input
          label="Guests"
          type="number"
          min={1}
          max={20}
          value={q.guests}
          error={err.guests}
          onChange={(e) => set("guests", Math.max(1, num(e.target.value, 1)))}
        />

        <Input
          label="Rooms (default 1)"
          type="number"
          min={1}
          max={5}
          value={q.rooms}
          error={err.rooms}
          onChange={(e) => set("rooms", Math.max(1, num(e.target.value, 1)))}
        />

        <Input
          label="Min price / night"
          type="number"
          min={0}
          value={q.min}
          placeholder="e.g. 50"
          onChange={(e) => set("min", e.target.value)}
        />

        <Input
          label="Max price / night"
          type="number"
          min={0}
          value={q.max}
          error={err.max}
          placeholder="e.g. 500"
          onChange={(e) => set("max", e.target.value)}
        />

        <Select
          label="Min rating"
          value={q.minRating}
          onChange={(e) => set("minRating", e.target.value)}
        >
          <option value="">Any rating</option>
          <option value="1">★ 1+ stars</option>
          <option value="2">★ 2+ stars</option>
          <option value="3">★ 3+ stars</option>
          <option value="4">★ 4+ stars</option>
          <option value="5">★ 5 stars</option>
        </Select>
      </div>

      <div className="flex justify-end pt-1">
        <Button type="submit">Search hotels</Button>
      </div>
    </form>
  );
}