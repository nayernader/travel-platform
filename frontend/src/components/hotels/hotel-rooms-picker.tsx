"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { FormErrors } from "@/components/form-errors";
import { Badge, Button, Card, CardTitle, Checkbox, EmptyState, Input, LoadingState } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { loginUrl } from "@/lib/roles";
import { useApi } from "@/lib/use-api";
import type { AvailableRoom } from "@/lib/types-hotels";

function getDisplayRoomType(type: string, beds: number, maxOccupancy: number): string {
  if (!type || type.trim().toLowerCase() === "string") {
    if (beds >= 2 || maxOccupancy >= 2) return "Double";
    return "Single";
  }
  return type;
}

export function HotelRoomsPicker({
  hotelId,
  checkIn,
  checkOut,
  guests,
  roomsWanted,
  onDatesChange,
}: {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  roomsWanted: number;
  onDatesChange: (checkIn: string, checkOut: string, guests: number) => void;
}) {
  const router = useRouter();
  const { user } = useAuth();

  const [inDate, setInDate] = useState(checkIn);
  const [outDate, setOutDate] = useState(checkOut);
  const [guestCount, setGuestCount] = useState(guests || 2);
  const [dateErrors, setDateErrors] = useState<string[]>([]);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);

  const hasDates = !!(checkIn && checkOut);

  // HTL-15: GET /hotels/:id/rooms/available?checkIn=&checkOut=&guests=
  const { data: rooms, errors, loading, reload } = useApi<AvailableRoom[]>(
    hasDates ? `/hotels/${hotelId}/rooms/available` : null,
    hasDates ? { checkIn, checkOut, guests: guestCount } : {},
  );

  function applyDates(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];
    if (!inDate) errs.push("Check-in date is required.");
    if (!outDate) errs.push("Check-out date is required.");
    if (inDate && outDate && outDate <= inDate) {
      errs.push("Check-out must be after check-in.");
    }
    const today = new Date().toISOString().slice(0, 10);
    if (inDate && inDate < today) {
      errs.push("Check-in cannot be in the past.");
    }
    setDateErrors(errs);
    if (errs.length > 0) return;

    setSelectedRoomIds([]);
    onDatesChange(inDate, outDate, guestCount);
  }

  function toggleRoom(roomId: string) {
    setSelectedRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
  }

  const selectedRooms = (rooms ?? []).filter((r) => selectedRoomIds.includes(r.roomId));
  const totalStayPrice = selectedRooms.reduce((acc, r) => acc + r.totalStayPrice, 0);
  const totalOccupancy = selectedRooms.reduce((acc, r) => acc + r.maxOccupancy, 0);

  function handleProceedToBook() {
    if (selectedRoomIds.length === 0) return;

    // ACC-10: redirect guest to login and return to this booking
    const currentUrl = window.location.pathname + window.location.search;
    if (!user) {
      router.push(loginUrl(currentUrl));
      return;
    }

    const qs = new URLSearchParams({
      hotelId,
      checkIn,
      checkOut,
      guests: String(guestCount),
      rooms: selectedRoomIds.join(","),
    }).toString();

    router.push(`/hotels/book?${qs}`);
  }

  return (
    <Card className="space-y-6">
      <div>
        <CardTitle>Available rooms</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          Select check-in and check-out dates to view rooms free for your stay.
        </p>
      </div>

      <form onSubmit={applyDates} className="rounded-lg bg-stone-50 p-4 border border-stone-200">
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Check-in date"
            type="date"
            value={inDate}
            onChange={(e) => setInDate(e.target.value)}
          />
          <Input
            label="Check-out date"
            type="date"
            value={outDate}
            onChange={(e) => setOutDate(e.target.value)}
          />
          <Input
            label="Guests"
            type="number"
            min={1}
            max={20}
            value={guestCount}
            onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
          />
        </div>
        <div className="mt-3 flex justify-end">
          <Button type="submit" variant="secondary">
            Update dates
          </Button>
        </div>
      </form>

      {dateErrors.length > 0 && <FormErrors messages={dateErrors} />}
      {errors && <FormErrors messages={errors} />}

      {!hasDates && (
        <EmptyState
          title="Select dates to view available rooms"
          description="Enter your arrival and departure dates above to see available rooms and prices."
        />
      )}

      {loading && <LoadingState label="Checking available rooms..." />}

      {hasDates && !loading && rooms && rooms.length === 0 && (
        <EmptyState
          title="No rooms free for these dates"
          description="All rooms are booked or blocked for the selected stay. Try different dates."
          action={
            <Button type="button" variant="outline" onClick={() => reload()}>
              Refresh availability
            </Button>
          }
        />
      )}

      {hasDates && !loading && rooms && rooms.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            {rooms.length} room{rooms.length === 1 ? "" : "s"} free for{" "}
            {checkIn} to {checkOut}. Select one or more rooms to book.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {rooms.map((room) => {
              const isSelected = selectedRoomIds.includes(room.roomId);
              return (
                <div
                  key={room.roomId}
                  onClick={() => toggleRoom(room.roomId)}
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    isSelected
                      ? "border-brand-600 bg-brand-50/50 ring-2 ring-brand-400"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-night-900">
                        {getDisplayRoomType(room.type, room.beds, room.maxOccupancy)}
                      </h4>
                      <p className="text-xs text-slate-500">Room {room.roomNumber}</p>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onChange={() => toggleRoom(room.roomId)}
                        label=""
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <Badge tone="neutral">
                      {room.beds} bed{room.beds === 1 ? "" : "s"}
                    </Badge>
                    <Badge tone="neutral">
                      Up to {room.maxOccupancy} guest{room.maxOccupancy === 1 ? "" : "s"}
                    </Badge>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                    <div>
                      <span className="text-lg font-bold text-brand-700">
                        {formatMoney(room.pricePerNight)}
                      </span>
                      <span className="text-xs text-slate-500"> / night</span>
                    </div>
                    <span className="text-xs font-medium text-slate-600">
                      {formatMoney(room.totalStayPrice)} total ({room.nights} night{room.nights === 1 ? "" : "s"})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedRoomIds.length > 0 && (
            <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50/60 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-brand-950">
                    {selectedRoomIds.length} room{selectedRoomIds.length === 1 ? "" : "s"} selected
                  </p>
                  <p className="text-xs text-brand-800">
                    Capacity: {totalOccupancy} guest{totalOccupancy === 1 ? "" : "s"} · Total stay:{" "}
                    <span className="font-bold text-brand-900">{formatMoney(totalStayPrice)}</span>
                  </p>
                  {totalOccupancy < guestCount && (
                    <p className="mt-1 text-xs text-amber-800 font-medium">
                      Note: Selected rooms hold {totalOccupancy} guests, but you specified {guestCount} guests.
                    </p>
                  )}
                  {roomsWanted > 1 && selectedRoomIds.length < roomsWanted && (
                    <p className="mt-1 text-xs text-slate-600">
                      You searched for {roomsWanted} rooms. You have selected {selectedRoomIds.length}.
                    </p>
                  )}
                </div>

                <Button size="lg" onClick={handleProceedToBook}>
                  Book selected {selectedRoomIds.length > 1 ? `(${selectedRoomIds.length} rooms)` : "room"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
