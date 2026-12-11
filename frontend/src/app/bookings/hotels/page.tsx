"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { CardsSkeleton, EmptyState, LoadingState, Pagination, StatusBadge } from "@/components/ui";
import { CityPhoto } from "@/components/itineraries/city-photo";
import { findPlace } from "@/components/bookings/trip-hero";
import { buttonClasses } from "@/components/ui/button";
import { formatDate, formatMoney } from "@/lib/format";
import {
  HOTEL_BOOKING_GROUPS,
  type HotelBookingDetail,
  type HotelBookingGroup,
} from "@/lib/types-hotels";
import type { Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";

function parseGroup(raw: string | null): HotelBookingGroup {
  if (raw === "past" || raw === "cancelled") return raw;
  return "upcoming";
}

function MyHotelBookingsContent() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const group = parseGroup(params.get("group"));
  const page = Math.max(1, Number(params.get("page")) || 1);

  /** HTL-20: my reservations grouped as Upcoming, Past and Cancelled. */
  const { data, errors, loading } = useApi<Page<HotelBookingDetail>>(
    "/hotel-bookings",
    { group, page }
  );

  // GEN-14: keep group and page in the URL
  function update(nextGroup: HotelBookingGroup, nextPage: number) {
    const next = new URLSearchParams();
    next.set("group", nextGroup);
    if (nextPage > 1) next.set("page", String(nextPage));
    router.replace(`${pathname}?${next.toString()}`);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Reservation groups">
        {HOTEL_BOOKING_GROUPS.map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => update(g.key, 1)}
            className={buttonClasses(group === g.key ? "primary" : "outline", "sm")}
          >
            {g.label}
          </button>
        ))}
      </div>

      {loading && <CardsSkeleton count={3} label="Loading hotel reservations" />}
      {errors && <FormErrors messages={errors} />}

      {data && !loading && !errors && !data.items.length && (
        <EmptyState
          title={`No ${group} reservations`}
          description={
            group === "upcoming"
              ? "Find a hotel for your next trip and book your stay."
              : group === "past"
              ? "Completed hotel stays will appear here."
              : "Cancelled or expired reservations will appear here."
          }
          action={
            <Link href="/hotels" className={buttonClasses("primary")}>
              Find a hotel
            </Link>
          }
        />
      )}

      <div className="space-y-3">
        {data?.items.map((b) => {
          const guestCount = b.rooms.reduce(
            (sum, r) => sum + r.adults + (r.childAges?.length ?? 0),
            0
          );
          return (
            <Link key={b._id} href={`/bookings/hotels/${b._id}`}
              className="cursor-hotel group flex overflow-hidden rounded-2xl border border-accent-300 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="relative hidden w-36 shrink-0 sm:block">
                <CityPhoto cityId={findPlace(b.hotel?.city)?.cityId} className="transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="min-w-0 flex-1 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-600">
                  {b.reference ?? "No reference yet"}
                </p>
                <p className="mt-1 truncate font-display text-2xl font-semibold text-night-900">{b.hotel?.name ?? "Hotel"}</p>
                <p className="text-sm text-slate-600">
                  {findPlace(b.hotel?.city)?.city ?? b.hotel?.city ?? ""} · {formatDate(b.checkIn)} → {formatDate(b.checkOut)} ·{" "}
                  {b.rooms.length} room{b.rooms.length === 1 ? "" : "s"} · {guestCount} guest{guestCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex w-36 shrink-0 flex-col justify-between border-l-2 border-dashed border-accent-300 bg-brand-600 p-4 text-cream">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-300">Total</p>
                  <p className="font-display text-xl">{formatMoney(b.totalPrice, b.currency)}</p>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <StatusBadge status={b.status} />
                  <span className="text-xs underline">Open →</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {data && data.total > 0 && (
        <div className="mt-4">
          <Pagination
            page={data.page}
            total={data.total}
            onPageChange={(p) => update(group, p)}
          />
        </div>
      )}
    </>
  );
}

export default function MyHotelBookingsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <MyHotelBookingsContent />
    </Suspense>
  );
}