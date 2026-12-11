"use client";

import { Suspense, useState } from "react";
import { useParams } from "next/navigation";
import { TripHero, findPlace } from "@/components/bookings/trip-hero";
import { BoardingPass } from "@/components/flights/boarding-pass";
import { CancelBooking } from "@/components/flights/cancel-booking";
import { ChangeBooking, ChangeBookingButton } from "@/components/flights/change-booking";
import { TYPE_LABEL } from "@/components/flights/passenger-fields";
import { useZoneOf } from "@/components/flights/use-zone-of";
import { FormErrors } from "@/components/form-errors";
import { Alert, ButtonLink, Card, CardTitle, EmptyState, LoadingState } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";
import type { SeatsResponse } from "@/lib/types-flights";
import { formatDateTime, formatMoney } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { RefundStatus } from "@/components/payments/refund-status";
import {
  changePaymentHref, hasDeparted, canChange,
  type CancelResult, type ChangeResult, type FlightBooking,
} from "@/lib/types-flights";

function DetailsContent() {
  const { id } = useParams<{ id: string }>();
  const bookingId = String(id);
  const zoneOf = useZoneOf();
  const [now] = useState(() => Date.now());
  const [result, setResult] = useState<CancelResult | null>(null);
  const [changed, setChanged] = useState<ChangeResult | null>(null);

  const { data: b, errors, loading, reload } = useApi<FlightBooking>(`/flight-bookings/${bookingId}`);
  const seatsData = useApi<SeatsResponse>(`/flight-bookings/${bookingId}/seats`);

  if (loading && !b) return <LoadingState label="Loading booking..." />;
  if (errors) return <FormErrors messages={errors} />;
  if (!b) {
    return <EmptyState title="Booking not found" action={<ButtonLink href="/bookings/flights">Back to my bookings</ButtonLink>} />;
  }

  const holdActive = !!b.holdExpiresAt && new Date(b.holdExpiresAt).getTime() > now;
  const canDownload = b.status === "CONFIRMED" || b.status === "COMPLETED";
  const pc = b.status === "CONFIRMED" ? b.pendingChange : null;
  const pcActive = !!pc && pc.status === "PENDING_PAYMENT" && (!pc.expiresAt || new Date(pc.expiresAt).getTime() > now);
  const canCancel = b.status === "CONFIRMED" && !b.pendingChange && !hasDeparted(b, now);

  const canSeat =
  (b.status === "PENDING_PAYMENT" && holdActive) || (b.status === "CONFIRMED" && !b.pendingChange && !hasDeparted(b, now));

  const first = b.segments[0]?.flight;
  const destination = first?.arrivalAirport ?? "";
  const cityName = findPlace(destination)?.city ?? destination;
  const going = canDownload;
  const assignments = seatsData.data?.assignments ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div>
        <ButtonLink href="/bookings/flights" variant="ghost" size="sm">← Back to my bookings</ButtonLink>
      </div>

      <TripHero
        eyebrow={going ? "Booking confirmed" : "Flight booking"}
        title={going ? <>You&apos;re going to <em className="text-accent-300">{cityName}</em></> : <>Flight to {cityName}</>}
        subtitle={`${b.segments.length > 1 ? "Round trip" : "One way"} · ${b.passengers.length} passenger${b.passengers.length === 1 ? "" : "s"} · ${formatMoney(b.totalPrice, b.currency)}`}
        reference={b.reference}
        status={b.status}
        place={destination}
      />

      {(canDownload || canChange(b, now) || canSeat) && (
        <div className="flex flex-wrap items-center gap-3">
          {canDownload && (
            <a href={`/api/flight-bookings/${b._id}/e-ticket`} className={buttonClasses("primary", "md", "")}>
              Download e-ticket
            </a>
          )}
          {canSeat && (
            <ButtonLink href={`/bookings/flights/${b._id}/seats`} variant="outline">
              {assignments.length ? "Change seats" : "Choose seats"}
            </ButtonLink>
          )}
          <ChangeBookingButton booking={b} now={now} />
        </div>
      )}

      <ChangeBooking
        booking={b}
        now={now}
        zoneOf={zoneOf}
        onChanged={(r) => { setChanged(r); reload(); }}
      />

      {b.status === "PENDING_PAYMENT" && holdActive && (
        <Alert tone="info" title="Payment pending">
          <p>Seats are held until {formatDateTime(b.holdExpiresAt!)}.</p>
          <div className="mt-3">
            <ButtonLink href={`/checkout/flight/${b._id}`}>Continue to payment</ButtonLink>
          </div>
        </Alert>
      )}
      {(b.status === "EXPIRED" || (b.status === "PENDING_PAYMENT" && !holdActive)) && (
        <Alert tone="warning" title="Booking expired">
          <p>The seat hold ran out before payment was completed.</p>
          <div className="mt-3">
            <ButtonLink href="/flights" variant="outline">Search flights again</ButtonLink>
          </div>
        </Alert>
      )}
      {b.status === "CANCELLED" && (
        <Alert tone="warning" title="Booking cancelled">
          <p>
            Cancelled{b.cancelledBy === "AIRLINE" ? " by the airline" : ""}
            {b.cancelledAt ? ` on ${formatDateTime(b.cancelledAt)}` : ""}.
            {typeof b.refundPercent === "number" ? ` Refund: ${b.refundPercent}%.` : ""}
          </p>
        </Alert>
      )}
      {result && (
        <Alert tone="success" title="Booking cancelled">
          <p>Refund of {formatMoney(result.refundAmount, result.currency)} ({result.refundPercent}%) is on its way.</p>
        </Alert>
      )}

      {pc && pcActive && (
        <Alert tone="info" title="Flight change waiting for payment">
          <p>
            Pay the fare difference of {formatMoney(pc.fareDifference, b.currency)}
            {pc.expiresAt ? ` before ${formatDateTime(pc.expiresAt)}` : ""} to complete the change.
            Your original flights stay booked until then.
          </p>
          <div className="mt-3">
            <ButtonLink href={changePaymentHref(b._id, pc.changeId)}>Pay fare difference</ButtonLink>
          </div>
        </Alert>
      )}
      {pc && !pcActive && (
        <Alert tone="warning" title="Flight change expired">
          <p>The payment time ran out. The new seats are being released and your original flights are unchanged.</p>
        </Alert>
      )}
      {changed?.status === "COMPLETED" && (
        <Alert tone="success" title="Flights changed">
          <p>
            Your booking now has the new flights.
            {changed.refundDue > 0
              ? ` A refund of ${formatMoney(changed.refundDue, changed.currency)} is on its way.`
              : " No extra cost."}
          </p>
        </Alert>
      )}

      {((b.status === "CANCELLED" && (b.refundPercent ?? 0) > 0) || (result?.refundAmount ?? 0) > 0 || (changed?.refundDue ?? 0) > 0) && (
        <RefundStatus type="flight" id={bookingId} />
      )}

      <section className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Your itinerary</p>
          <h2 className="font-display text-2xl font-semibold text-night-900">
            {b.segments.length === 1 ? "Your flight" : "Your flights"}
          </h2>
        </div>
        {b.segments.map((s, i) => (
          <BoardingPass
            key={s.flight._id + i}
            label={i === 0 ? "Outbound" : "Return"}
            segment={s}
            seats={assignments.filter((a) => a.flightId === s.flight._id)}
            reference={b.reference}
            zoneOf={zoneOf}
            passengers={b.passengers.length}
          />
        ))}
      </section>

      <Card className="!rounded-2xl !p-5 sm:!p-6">
        <div className="mb-4 border-b border-slate-100 pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Travellers</p>
          <CardTitle>Passenger details</CardTitle>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {b.passengers.map((p, i) => (
            <div key={p.passportNumber + i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm">
              <p className="font-medium">{p.fullName} · {TYPE_LABEL[p.type]}</p>
              <p className="text-slate-600">
                Passport {p.passportNumber} · {p.extraBags ?? 0} extra bag{(p.extraBags ?? 0) === 1 ? "" : "s"}
                {p.extraBagWeightKg ? ` (${p.extraBagWeightKg} kg)` : ""}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="!rounded-2xl !border-brand-100 !bg-gradient-to-r !from-brand-50/80 !to-white !p-5 sm:!p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">{b.seats} seat{b.seats === 1 ? "" : "s"}</p>
          <p className="font-display text-2xl font-semibold text-brand-800">{formatMoney(b.totalPrice, b.currency)}</p>
        </div>
      </Card>

      {canCancel && (
        <div className="border-t border-sand pt-4">
          <CancelBooking
            booking={b}
            now={now}
            onCancelled={(r) => { setResult(r); reload(); }}
          />
        </div>
      )}
    </div>
  );
}

export default function FlightBookingDetailsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <DetailsContent />
    </Suspense>
  );
}