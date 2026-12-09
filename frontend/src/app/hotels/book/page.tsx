"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { VerifyEmailBanner } from "@/components/account/verify-email-banner";
import { BookingRoomGuests, type RoomGuestConfig } from "@/components/hotels/booking-room-guests";
import { RequireAuth } from "@/components/require-auth";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardTitle,
  EmptyState,
  LoadingState,
  PageContainer,
  PageHeader,
} from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { AvailableRoom, Hotel, HotelBookingHoldResponse } from "@/lib/types-hotels";

function calculateNights(inStr: string, outStr: string): number {
  if (!inStr || !outStr) return 0;
  const d1 = new Date(`${inStr.slice(0, 10)}T00:00:00.000Z`);
  const d2 = new Date(`${outStr.slice(0, 10)}T00:00:00.000Z`);
  const diff = Math.round((d2.getTime() - d1.getTime()) / 86400000);
  return diff > 0 ? diff : 0;
}

function HotelBookContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const hotelId = searchParams.get("hotelId") ?? "";
  const checkIn = searchParams.get("checkIn") ?? "";
  const checkOut = searchParams.get("checkOut") ?? "";
  const roomsParam = searchParams.get("rooms") ?? "";
  const guestQuery = Math.max(1, Number(searchParams.get("guests")) || 2);

  const roomIds = roomsParam
    ? roomsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const nights = calculateNights(checkIn, checkOut);

  // HTL-02: hotel details
  const { data: hotel, loading: hotelLoading } = useApi<Hotel>(
    hotelId ? `/hotels/${hotelId}` : null
  );

  // HTL-15: available rooms
  const { data: availableRooms, loading: roomsLoading } = useApi<AvailableRoom[]>(
    hotelId && checkIn && checkOut ? `/hotels/${hotelId}/rooms/available` : null,
    { checkIn, checkOut }
  );

  const selectedRooms = (availableRooms ?? []).filter((r) => roomIds.includes(r.roomId));

  const [customConfigs, setCustomConfigs] = useState<Record<string, RoomGuestConfig>>({});
  const [backendErrors, setBackendErrors] = useState<string[]>([]);
  const [holdRefused, setHoldRefused] = useState(false);
  const [busy, setBusy] = useState(false);

  // Derived configurations with defaults (at least 1 adult in first room)
  const configs: RoomGuestConfig[] = selectedRooms.map((room, idx) => {
    return (
      customConfigs[room.roomId] ?? {
        roomId: room.roomId,
        adults: idx === 0 ? Math.min(room.maxOccupancy, Math.max(1, guestQuery)) : 1,
        childAges: [],
      }
    );
  });

  const hotelPageHref = `/hotels/${hotelId}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guestQuery}&rooms=${roomsParam}`;

  if (!hotelId || !checkIn || !checkOut || roomIds.length === 0) {
    return (
      <PageContainer>
        <EmptyState
          title="Booking information incomplete"
          description="Please choose a hotel, stay dates, and select at least one room."
          action={<ButtonLink href="/hotels">Search hotels</ButtonLink>}
        />
      </PageContainer>
    );
  }

  if (hotelLoading || roomsLoading) {
    return (
      <PageContainer>
        <LoadingState label="Loading booking details..." />
      </PageContainer>
    );
  }

  // HTL-18: Check if any selected room was already taken
  if (availableRooms && selectedRooms.length < roomIds.length) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert tone="warning">
            One or more of the selected rooms are no longer available for your dates.
          </Alert>
          <EmptyState
            title="Room unavailable"
            description="Another traveller may have booked or placed a hold on this room. Please select available rooms from the hotel page."
            action={<ButtonLink href={hotelPageHref}>Back to hotel page</ButtonLink>}
          />
        </div>
      </PageContainer>
    );
  }

  // Comfort validations (GEN-13)
  const roomErrors: Record<string, string> = {};
  let totalAdults = 0;

  configs.forEach((c) => {
    totalAdults += c.adults;
    const room = selectedRooms.find((r) => r.roomId === c.roomId);
    if (room) {
      const count = c.adults + c.childAges.length;
      if (count > room.maxOccupancy) {
        roomErrors[c.roomId] = `Room holds at most ${room.maxOccupancy} guests.`;
      } else if (count < 1) {
        roomErrors[c.roomId] = "Room needs at least 1 guest.";
      }
    }
  });

  const adultError = totalAdults < 1 ? "At least one adult is required for the reservation." : "";
  const hasErrors = Boolean(adultError || Object.keys(roomErrors).length > 0);

  // HTL-16: total price is the sum over rooms of nights x that room's price at booking time
  const totalPrice = selectedRooms.reduce((sum, r) => sum + r.pricePerNight * nights, 0);

  async function handleProceed(e: React.FormEvent) {
    e.preventDefault();
    if (hasErrors || busy) return;

    setBusy(true);
    setBackendErrors([]);
    setHoldRefused(false);

    try {
      // HTL-16, HTL-18: POST /api/hotel-bookings
      const res = await api.post<HotelBookingHoldResponse>("/hotel-bookings", {
        hotelId,
        checkIn,
        checkOut,
        rooms: configs.map((c) => ({
          roomId: c.roomId,
          adults: c.adults,
          childAges: c.childAges,
        })),
      });

      const bookingId = res._id ?? (res as unknown as { id?: string }).id;
      if (!bookingId) {
        throw new Error("Booking was created, but no booking ID was returned.");
      }

      // Navigate to shared checkout route (Member 6)
      router.push(`/checkout/hotel/${bookingId}`);
    } catch (err) {
      setHoldRefused(true);
      setBackendErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Complete your hotel reservation"
        description={`${hotel?.name ?? "Hotel"} · ${formatDate(checkIn)} to ${formatDate(checkOut)} (${nights} night${nights === 1 ? "" : "s"})`}
        actions={
          <ButtonLink href={hotelPageHref} variant="outline">
            Change rooms
          </ButtonLink>
        }
      />

      {/* ACC-02: booking requires a verified email */}
      <VerifyEmailBanner className="mb-6" />

      {backendErrors.length > 0 && (
        <div className="mb-6 space-y-3">
          <FormErrors messages={backendErrors} />
          {holdRefused && (
            <div className="flex items-center gap-3">
              <ButtonLink href={hotelPageHref} variant="secondary">
                Back to hotel page
              </ButtonLink>
            </div>
          )}
        </div>
      )}

      {adultError && (
        <div className="mb-6">
          <Alert tone="error">{adultError}</Alert>
        </div>
      )}

      <form onSubmit={handleProceed} className="grid gap-6 lg:grid-cols-3">
        {/* Left: Per selected room guest assignment (HTL-16) */}
        <div className="space-y-4 lg:col-span-2">
          <h2 className="font-display text-xl font-semibold text-night-900">
            Guest assignment ({selectedRooms.length} room{selectedRooms.length === 1 ? "" : "s"})
          </h2>
          <p className="text-sm text-slate-600">
            Assign adults and children (ages 0–17) to each room. At least one adult is required in total.
          </p>

          {selectedRooms.map((room, idx) => {
            const config = configs[idx];

            return (
              <BookingRoomGuests
                key={room.roomId}
                index={idx}
                room={room}
                config={config}
                error={roomErrors[room.roomId]}
                onChange={(updated) => {
                  setCustomConfigs((prev) => ({
                    ...prev,
                    [room.roomId]: updated,
                  }));
                }}
              />
            );
          })}
        </div>

        {/* Right: Stay & Price Summary (HTL-16, HTL-18) */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <CardTitle>Stay summary</CardTitle>

            <div className="border-b border-slate-100 pb-3 text-sm space-y-1">
              <p className="font-semibold text-night-900">{hotel?.name}</p>
              <p className="text-xs text-slate-500">
                {hotel?.address}, {hotel?.city}, {hotel?.country}
              </p>
            </div>

            <div className="space-y-2 text-sm border-b border-slate-100 pb-3">
              <div className="flex justify-between">
                <span className="text-slate-600">Check-in</span>
                <span className="font-medium text-slate-900">
                  {formatDate(checkIn)} ({hotel?.checkInTime ?? "14:00"})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Check-out</span>
                <span className="font-medium text-slate-900">
                  {formatDate(checkOut)} ({hotel?.checkOutTime ?? "12:00"})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Duration</span>
                <span className="font-medium text-slate-900">
                  {nights} night{nights === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-b border-slate-100 pb-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800 uppercase tracking-wider text-[11px]">
                Rooms selected
              </p>
              {selectedRooms.map((r) => (
                <div key={r.roomId} className="flex justify-between">
                  <span>Room {r.roomNumber} ({r.type})</span>
                  <span>{formatMoney(r.pricePerNight * nights)}</span>
                </div>
              ))}
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-base font-semibold text-night-900">Total</span>
              <span className="text-2xl font-bold text-brand-700">
                {formatMoney(totalPrice)}
              </span>
            </div>

            <div className="rounded-lg bg-amber-50/70 p-3 text-xs text-amber-900">
              <p className="font-semibold">10-minute hold (HTL-18)</p>
              <p className="mt-0.5 text-amber-800 leading-relaxed">
                Clicking proceed holds your rooms for 10 minutes while you complete payment on checkout.
              </p>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={busy}
              disabled={busy || hasErrors}
              className="w-full"
            >
              Proceed to payment
            </Button>
          </Card>
        </div>
      </form>
    </PageContainer>
  );
}

export default function HotelBookPage() {
  return (
    <RequireAuth roles={["user"]}>
      <Suspense fallback={<LoadingState />}>
        <HotelBookContent />
      </Suspense>
    </RequireAuth>
  );
}
