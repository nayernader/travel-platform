"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ButtonLink, Card, CardTitle, ConfirmDialog, EmptyState, LoadingState, Pagination, StatusBadge }
  from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { FlightBooking } from "@/lib/types-flights";
import type { HotelBookingDetail } from "@/lib/types-hotels";
import type { AttachedBooking, BookingType, Itinerary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";
import { useCityNames } from "./use-city-names";

type AnyBooking = FlightBooking | HotelBookingDetail;

/** The two lines shown for a booking, flight or hotel. */
function describe(b: AnyBooking, cityName: (id: string) => string) {
  const reference = b.reference ? `Ref ${b.reference}` : "No reference";
  const price = formatMoney(b.totalPrice, b.currency);
  if ("segments" in b) {
    return {
      title: b.segments.map((s) => `${s.flight.departureAirport} → ${s.flight.arrivalAirport}`).join(", "),
      details: `${reference} · ${formatDate(b.segments[0]?.flight.departureTimeUtc)} · ${price}`,
    };
  }
  return {
    title: `${b.hotel?.name ?? "Hotel"}, ${cityName(b.hotel?.city ?? "")}`,
    details: `${reference} · ${formatDate(b.checkIn)} to ${formatDate(b.checkOut)} · ${price}`,
  };
}

function BookingLine({ booking, children }: { booking: AnyBooking; children: React.ReactNode }) {
  const cityName = useCityNames();
  const { title, details } = describe(booking, cityName);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="font-medium text-night-900">{title}</p>
        <p className="text-sm text-slate-600">{details}</p>
        {booking.status !== "CONFIRMED" && <StatusBadge status={booking.status} />}
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

function LinkedRow({ entry, onRemove }: { entry: AttachedBooking; onRemove: () => void }) {
  const { data, errors, loading } = useApi<AnyBooking>(`/${entry.type}-bookings/${entry.booking}`);
  const remove = <Button variant="outline" size="sm" onClick={onRemove}>Remove</Button>;

  if (loading) return <LoadingState />;
  if (errors || !data)
    return (
      <div className="space-y-2 py-3">
        <FormErrors messages={errors ?? []} />
        {remove}
      </div>
    );
  return (
    <BookingLine booking={data}>
      <ButtonLink href={`/bookings/${entry.type}s/${entry.booking}`} variant="outline" size="sm">View</ButtonLink>
      {remove}
    </BookingLine>
  );
}

function BookingPicker({ itinerary, onChanged, onClose }: {
  itinerary: Itinerary;
  onChanged: (message: string) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<BookingType>("flight");
  const [page, setPage] = useState(1);
  const [linking, setLinking] = useState("");
  const [linkErrors, setLinkErrors] = useState<string[]>([]);
  const { data, errors, loading } = useApi<Page<AnyBooking> & { pageSize?: number }>(`/${type}-bookings`, { group: "upcoming", page });

  const linked = new Set((itinerary.attachedBookings ?? []).map((a) => a.booking));
  // the hotel list also returns reservations waiting for payment, which cannot be linked
  const items = (data?.items ?? []).filter((b) => b.status === "CONFIRMED");

  function show(next: BookingType) {
    setType(next);
    setPage(1);
    setLinkErrors([]);
  }

  async function link(bookingId: string) {
    setLinking(bookingId);
    setLinkErrors([]);
    try {
      await api.post(`/itineraries/${itinerary._id}/bookings`, { type, bookingId });
      onChanged("Booking linked.");
    } catch (err) {
      setLinkErrors(errorMessages(err));
      setLinking("");
    }
  }

  return (
    <div className="mt-4 rounded-lg border border-slate-200 p-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Booking type">
        <Button size="sm" variant={type === "flight" ? "primary" : "outline"} onClick={() => show("flight")}>Flights</Button>
        <Button size="sm" variant={type === "hotel" ? "primary" : "outline"} onClick={() => show("hotel")}>Hotels</Button>
        <Button size="sm" variant="ghost" className="ml-auto" onClick={onClose}>Close</Button>
      </div>
      <div className="mt-3 space-y-2">
        <FormErrors messages={linkErrors} />
        {loading ? (
          <LoadingState />
        ) : errors ? (
          <FormErrors messages={errors} />
        ) : (
          <>
            {!items.length ? (
              <EmptyState
                title={`No confirmed upcoming ${type} bookings`}
                description="Only confirmed bookings can be linked to a trip."
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {items.map((b) => (
                  <BookingLine key={b._id} booking={b}>
                    {linked.has(b._id) ? (
                      <span className="text-sm text-slate-600">Linked</span>
                    ) : (
                      <Button size="sm" loading={linking === b._id} disabled={linking !== ""} onClick={() => link(b._id)}>
                        Link
                      </Button>
                    )}
                  </BookingLine>
                ))}
              </div>
            )}
            {data && (
              <Pagination page={data.page} total={data.total} pageSize={data.pageSize} onPageChange={setPage} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** ITN-27: my confirmed flight and hotel bookings, linked to this trip. */
export function LinkedBookings({ itinerary, onChanged }: {
  itinerary: Itinerary;
  onChanged: (message: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const [removing, setRemoving] = useState<AttachedBooking | null>(null);
  const [busy, setBusy] = useState(false);
  const [removeErrors, setRemoveErrors] = useState<string[]>([]);
  const attached = itinerary.attachedBookings ?? [];

  async function remove() {
    if (!removing) return;
    setBusy(true);
    setRemoveErrors([]);
    try {
      await api.delete(`/itineraries/${itinerary._id}/bookings/${removing.booking}`);
      onChanged("Booking removed from this trip.");
    } catch (err) {
      setRemoveErrors(errorMessages(err));
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>My bookings</CardTitle>
        {!picking && <Button size="sm" onClick={() => setPicking(true)}>Link a booking</Button>}
      </div>
      <FormErrors messages={removeErrors} />
      {!attached.length ? (
        <p className="mt-2 text-sm text-slate-600">No bookings linked to this trip yet.</p>
      ) : (
        <div className="mt-2 divide-y divide-slate-200">
          {attached.map((a) => (
            <LinkedRow key={a.booking} entry={a} onRemove={() => setRemoving(a)} />
          ))}
        </div>
      )}
      {picking && <BookingPicker itinerary={itinerary} onChanged={onChanged} onClose={() => setPicking(false)} />}
      <ConfirmDialog
        open={removing !== null}
        title="Remove this booking from the trip?"
        message="The booking itself is not cancelled."
        confirmLabel="Remove"
        danger
        loading={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </Card>
  );
}