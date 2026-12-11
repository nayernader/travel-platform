"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { TripHero, findPlace } from "@/components/bookings/trip-hero";
import { FormErrors } from "@/components/form-errors";
import { BookingReviewBox } from "@/components/hotels/booking-review-box";
import { CancelHotelBooking } from "@/components/hotels/cancel-hotel-booking";
import {
  Alert,
  ButtonLink,
  Card,
  CardTitle,
  EmptyState,
  LoadingState,
} from "@/components/ui";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import type {
  HotelBookingDetail,
  HotelCancelResult,
} from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";
import { RefundStatus } from "@/components/payments/refund-status";

function HotelBookingDetailsContent() {
  const { id } = useParams<{ id: string }>();
  const bookingId = String(id);
  const [now] = useState(() => Date.now());
  const [cancelResult, setCancelResult] = useState<HotelCancelResult | null>(
    null
  );

  const {
    data: b,
    errors,
    loading,
    reload,
  } = useApi<HotelBookingDetail>(`/hotel-bookings/${bookingId}`);

  if (loading && !b) {
    return <LoadingState label="Loading reservation..." />;
  }
  if (errors) {
    return <FormErrors messages={errors} />;
  }
  if (!b) {
    return (
      <EmptyState
        title="Reservation not found"
        description="It may have been removed or you do not have access to it."
        action={
          <ButtonLink href="/bookings/hotels">Back to my reservations</ButtonLink>
        }
      />
    );
  }

  const holdActive =
    !!b.holdExpiresAt && new Date(b.holdExpiresAt).getTime() > now;

  const staying = b.status === "CONFIRMED" || b.status === "COMPLETED";
  const cityName = findPlace(b.hotel?.city)?.city ?? b.hotel?.city ?? "";

  const totalGuests = b.rooms.reduce(
    (sum, r) => sum + r.adults + (r.childAges?.length ?? 0),
    0
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div>
        <ButtonLink href="/bookings/hotels" variant="ghost" size="sm">
          ← Back to my reservations
        </ButtonLink>
      </div>

      <TripHero
        eyebrow={staying ? "Reservation confirmed" : "Hotel reservation"}
        title={
          staying ? (
            <>You&apos;re staying in <em className="text-accent-300">{cityName}</em></>
          ) : (
            b.hotel?.name ?? "Hotel reservation"
          )
        }
        subtitle={`${b.hotel?.name ?? "Hotel"} · ${formatDate(b.checkIn)} to ${formatDate(b.checkOut)} · ${b.nights} night${b.nights === 1 ? "" : "s"}`}
        reference={b.reference}
        status={b.status}
        place={b.hotel?.city}
      />

      {/* HTL-17: Confirmation banner after successful payment */}
      {b.status === "CONFIRMED" && (
        <Alert tone="success" title="Reservation confirmed">
          <p>
            Your stay at <strong>{b.hotel?.name}</strong> is confirmed. Booking
            reference: <strong>{b.reference}</strong>. Booked on {formatDateTime(b.createdAt)}.
          </p>
        </Alert>
      )}

      {b.status === "PENDING_PAYMENT" && holdActive && (
        <Alert tone="info" title="Payment pending">
          <p>
            Your selected rooms are held until{" "}
            {formatDateTime(b.holdExpiresAt!)}. Complete payment before the hold
            expires.
          </p>
          <div className="mt-3">
            <ButtonLink href={`/checkout/hotel/${b._id}`}>
              Continue to payment
            </ButtonLink>
          </div>
        </Alert>
      )}

      {(b.status === "EXPIRED" ||
        (b.status === "PENDING_PAYMENT" && !holdActive)) && (
        <Alert tone="warning" title="Reservation expired">
          <p>The 10-minute hold expired before payment was completed.</p>
          <div className="mt-3">
            <ButtonLink href="/hotels" variant="outline">
              Search hotels again
            </ButtonLink>
          </div>
        </Alert>
      )}

      {/* HTL-21: Cancellation & Refund Status */}
      {cancelResult && (
        <Alert tone="success" title="Reservation cancelled">
          <p>
            All rooms have been released. Refund of{" "}
            {formatMoney(cancelResult.refundAmount, b.currency)} (
            {cancelResult.refundPercent}%) has been initiated.
          </p>
        </Alert>
      )}

      {b.status === "CANCELLED" && !cancelResult && (
        <Alert tone="warning" title="Reservation cancelled">
          <p>
            Cancelled
            {b.cancelledBy === "HOTEL" ? " by the hotel" : ""}
            {b.cancelledAt ? ` on ${formatDateTime(b.cancelledAt)}` : ""}.
            {typeof b.refundPercent === "number"
              ? ` Refund: ${b.refundPercent}%.`
              : ""}
          </p>
        </Alert>
      )}

      {((b.status === "CANCELLED" && (b.refundPercent ?? 0) > 0) || (cancelResult?.refundAmount ?? 0) > 0) && (
        <RefundStatus type="hotel" id={bookingId} />
      )}

      {/* Hotel & Stay Summary */}
      <Card className="!rounded-2xl !p-5 sm:!p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <CardTitle>{b.hotel?.name ?? "Hotel"}</CardTitle>
            <p className="mt-1 text-sm text-slate-600">
              {[b.hotel?.address, b.hotel?.city, b.hotel?.country]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
          {b.hotel?._id && (
            <Link
              href={`/hotels/${b.hotel._id}`}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              View hotel
            </Link>
          )}
        </div>

        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Check-in
            </p>
            <p className="mt-0.5 font-semibold text-night-900">
              {formatDate(b.checkIn)}
            </p>
            {b.hotel?.checkInTime && (
              <p className="text-xs text-slate-500">
                From {b.hotel.checkInTime}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Check-out
            </p>
            <p className="mt-0.5 font-semibold text-night-900">
              {formatDate(b.checkOut)}
            </p>
            {b.hotel?.checkOutTime && (
              <p className="text-xs text-slate-500">
                Until {b.hotel.checkOutTime}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Stay & Guests
            </p>
            <p className="mt-0.5 font-semibold text-night-900">
              {b.nights} night{b.nights === 1 ? "" : "s"} · {b.rooms.length}{" "}
              room{b.rooms.length === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-slate-500">
              {totalGuests} guest{totalGuests === 1 ? "" : "s"} total
            </p>
          </div>
        </div>
      </Card>

      {/* Rooms & Price Breakdown */}
      <Card className="!rounded-2xl !p-5 sm:!p-6">
        <div className="mb-2 border-b border-slate-100 pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Your stay</p>
          <CardTitle>Rooms & price breakdown</CardTitle>
        </div>
        <div className="divide-y divide-slate-100">
          {b.rooms.map((r, idx) => (
            <div
              key={`${r.room}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
            >
              <div>
                <p className="font-medium text-night-900">Room {idx + 1}</p>
                <p className="text-xs text-slate-600">
                  {r.adults} adult{r.adults === 1 ? "" : "s"}
                  {r.childAges?.length > 0
                    ? `, ${r.childAges.length} child${r.childAges.length === 1 ? "" : "ren"} (ages: ${r.childAges.join(", ")})`
                    : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium text-night-900">
                  {formatMoney(r.pricePerNight * b.nights, b.currency)}
                </p>
                <p className="text-xs text-slate-500">
                  {formatMoney(r.pricePerNight, b.currency)} / night × {b.nights}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-baseline justify-between rounded-xl border border-brand-100 bg-brand-50/60 p-4">
          <span className="font-semibold text-night-900">Total paid</span>
          <span className="text-2xl font-bold text-brand-800">
            {formatMoney(b.totalPrice, b.currency)}
          </span>
        </div>
      </Card>

      {/* HTL-21: Cancel before check-in */}
      <CancelHotelBooking
        booking={b}
        now={now}
        onCancelled={(res) => {
          setCancelResult(res);
          reload();
        }}
      />

      {/* HTL-23: Review for Completed stays */}
      <BookingReviewBox booking={b} />
    </div>
  );
}

export default function HotelBookingDetailsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <HotelBookingDetailsContent />
    </Suspense>
  );
}