"use client";

import { Button, Card, Input } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import type { AvailableRoom } from "@/lib/types-hotels";

export interface RoomGuestConfig {
  roomId: string;
  adults: number;
  childAges: number[];
}

export function BookingRoomGuests({
  index,
  room,
  config,
  onChange,
  error,
}: {
  index: number;
  room: AvailableRoom;
  config: RoomGuestConfig;
  onChange: (updated: RoomGuestConfig) => void;
  error?: string;
}) {
  const currentTotal = config.adults + config.childAges.length;
  const isOverCapacity = currentTotal > room.maxOccupancy;

  function updateAdults(count: number) {
    const val = Math.max(0, Math.min(10, count));
    onChange({ ...config, adults: val });
  }

  function addChild() {
    if (currentTotal >= room.maxOccupancy) return;
    onChange({ ...config, childAges: [...config.childAges, 5] });
  }

  function removeChild(idx: number) {
    onChange({
      ...config,
      childAges: config.childAges.filter((_, i) => i !== idx),
    });
  }

  function updateChildAge(idx: number, age: number) {
    const safeAge = Math.max(0, Math.min(17, age));
    const next = [...config.childAges];
    next[idx] = safeAge;
    onChange({ ...config, childAges: next });
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-700">
              Room {index + 1}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-sm font-semibold text-night-900">
              Room {room.roomNumber} ({room.type})
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {room.beds} bed{room.beds === 1 ? "" : "s"} · Max occupancy: {room.maxOccupancy} guest{room.maxOccupancy === 1 ? "" : "s"}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm font-bold text-brand-700">
            {formatMoney(room.pricePerNight)}
            <span className="text-xs font-normal text-slate-500"> / night</span>
          </p>
          <p className="text-xs text-slate-500">
            {formatMoney(room.totalStayPrice)} for {room.nights} nights
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Assign Guests
          </span>
          <span className={`text-xs font-medium ${isOverCapacity ? "text-red-600 font-bold" : "text-slate-500"}`}>
            {currentTotal} / {room.maxOccupancy} guests
          </span>
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600">{error}</p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Adults (18+)"
            type="number"
            min={0}
            max={10}
            value={config.adults}
            onChange={(e) => updateAdults(Number(e.target.value) || 0)}
          />

          <div className="flex flex-col justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={addChild}
              disabled={currentTotal >= room.maxOccupancy}
              className="w-full"
            >
              + Add child (0–17)
            </Button>
          </div>
        </div>

        {config.childAges.length > 0 && (
          <div className="rounded-lg bg-stone-50 p-3 space-y-3">
            <p className="text-xs font-medium text-slate-600">
              Children ages ({config.childAges.length})
            </p>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {config.childAges.map((age, i) => (
                <div key={i} className="flex items-end gap-2">
                  <Input
                    label={`Child ${i + 1} age`}
                    type="number"
                    min={0}
                    max={17}
                    value={age}
                    onChange={(e) => updateChildAge(i, Number(e.target.value) || 0)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => removeChild(i)}
                    className="text-red-600 hover:text-red-700"
                    title="Remove child"
                  >
                    ✕
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
