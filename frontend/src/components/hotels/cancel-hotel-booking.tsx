"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type {
  HotelBookingDetail,
  HotelCancelPreview,
  HotelCancelResult,
} from "@/lib/types-hotels";

/** HTL-21: preview -> ConfirmDialog danger (GEN-03) -> cancel whole reservation before check-in. */
export function CancelHotelBooking({
  booking,
  now,
  onCancelled,
}: {
  booking: HotelBookingDetail;
  now: number;
  onCancelled: (result: HotelCancelResult) => void;
}) {
  const [preview, setPreview] = useState<HotelCancelPreview | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const beforeCheckIn = new Date(booking.checkIn).getTime() > now;
  if (booking.status !== "CONFIRMED" || !beforeCheckIn) return null;

  async function start() {
    setErrors([]);
    setBusy(true);
    try {
      const data = await api.get<HotelCancelPreview>(
        `/hotel-bookings/${booking._id}/cancel-preview`
      );
      setPreview(data);
      setOpen(true);
    } catch (e) {
      setErrors(errorMessages(e));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setErrors([]);
    try {
      const result = await api.post<HotelCancelResult>(
        `/hotel-bookings/${booking._id}/cancel`
      );
      setOpen(false);
      onCancelled(result);
    } catch (e) {
      setOpen(false);
      setErrors(errorMessages(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="danger"
        loading={busy && !open}
        onClick={start}
      >
        Cancel reservation
      </Button>

      {errors.length > 0 && <FormErrors messages={errors} />}

      <ConfirmDialog
        open={open}
        danger
        title="Cancel this hotel reservation?"
        confirmLabel="Confirm cancellation"
        loading={busy}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
        message={
          preview && (
            <div className="space-y-1.5 text-sm">
              <p>
                Reservation total:{" "}
                <span className="font-medium">
                  {formatMoney(booking.totalPrice, booking.currency)}
                </span>
              </p>
              <p>Days before check-in: {preview.daysBeforeCheckIn}</p>
              <p>Refund percentage: {preview.refundPercent}%</p>
              <p className="font-semibold text-brand-700">
                Refund amount:{" "}
                {formatMoney(preview.refundAmount, booking.currency)}
              </p>
              <p className="pt-1 text-xs text-slate-500">
                The entire reservation ({booking.rooms.length} room
                {booking.rooms.length === 1 ? "" : "s"}) will be cancelled and
                all rooms released. Partial cancellation is not supported.
              </p>
            </div>
          )
        }
      />
    </div>
  );
}
