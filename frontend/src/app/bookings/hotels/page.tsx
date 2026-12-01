"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { Card, EmptyState, LoadingState, Pagination, StatusBadge } from "@/components/ui";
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

      {loading && <LoadingState label="Loading hotel reservations..." />}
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
            <Link key={b._id} href={`/bookings/hotels/${b._id}`} className="block">
              <Card className="flex flex-wrap items-center justify-between gap-4 hover:border-brand-300 transition">
                <div className="space-y-1">
                  <p className="font-medium text-night-900">
                    {b.hotel?.name ?? "Hotel"}, {b.hotel?.city ?? ""}
                  </p>
                  <p className="text-sm text-slate-600">
                    {b.reference ?? "No reference yet"} · {formatDate(b.checkIn)} to{" "}
                    {formatDate(b.checkOut)} · {b.rooms.length} room{b.rooms.length === 1 ? "" : "s"} ·{" "}
                    {guestCount} guest{guestCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="text-right">
                  <StatusBadge status={b.status} />
                  <p className="mt-1 font-semibold text-night-900">
                    {formatMoney(b.totalPrice, b.currency)}
                  </p>
                </div>
              </Card>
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
