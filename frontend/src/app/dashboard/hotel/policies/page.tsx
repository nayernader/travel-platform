"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import {
  Alert,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import type { Hotel } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

interface TierRow {
  daysBefore: string;
  refundPercent: string;
}

export default function HotelPoliciesPage() {
  const { user } = useAuth();
  const hotelId = user?.providerId;
  if (!hotelId) {
    return (
      <EmptyState
        title="No hotel assigned"
        description="Ask an administrator to link your account to a hotel."
      />
    );
  }
  return <PoliciesLoader id={String(hotelId)} />;
}

function PoliciesLoader({ id }: { id: string }) {
  const { data, errors, loading } = useApi<Hotel>(`/hotels/${id}`);
  if (loading && !data) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  if (!data) return null;
  return (
    <>
      <PageHeader
        title="Policies"
        description="Standard check-in and check-out times and cancellation tiers for your hotel"
      />
      <div className="space-y-6">
        <TimesForm hotel={data} />
        <TiersForm hotel={data} />
      </div>
    </>
  );
}

/** HTL-09: Standard check-in and check-out times (HH:mm). */
function TimesForm({ hotel }: { hotel: Hotel }) {
  const [checkInTime, setCheckInTime] = useState(hotel.checkInTime ?? "14:00");
  const [checkOutTime, setCheckOutTime] = useState(hotel.checkOutTime ?? "12:00");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      await api.put(`/hotels/${hotel._id}/policies`, {
        checkInTime,
        checkOutTime,
      });
      setSaved(true);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle>Check-in and check-out times</CardTitle>
      <p className="mt-1 text-sm text-slate-600">
        Shown on your hotel page and on the traveller&apos;s booking summary (24-hour format, HH:mm).
      </p>
      <form onSubmit={save} className="mt-4 space-y-4">
        <FormErrors messages={errors} />
        {saved && <Alert tone="success">Check-in and check-out times saved.</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Standard check-in time (HH:mm)"
            placeholder="14:00"
            hint="24-hour time, e.g. 14:00"
            required
            value={checkInTime}
            onChange={(e) => setCheckInTime(e.target.value)}
          />
          <Input
            label="Standard check-out time (HH:mm)"
            placeholder="12:00"
            hint="24-hour time, e.g. 12:00"
            required
            value={checkOutTime}
            onChange={(e) => setCheckOutTime(e.target.value)}
          />
        </div>
        <Button type="submit" loading={busy}>
          Save times
        </Button>
      </form>
    </Card>
  );
}

/** HTL-10: Cancellation tiers (unique daysBefore >= 0, refundPercent 0-100). */
function TiersForm({ hotel }: { hotel: Hotel }) {
  const initial: TierRow[] = (hotel.cancellationPolicy ?? []).map((t) => ({
    daysBefore: String(t.daysBefore),
    refundPercent: String(t.refundPercent),
  }));
  const [tiers, setTiers] = useState<TierRow[]>(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function update(i: number, field: keyof TierRow, value: string) {
    setTiers(tiers.map((t, j) => (j === i ? { ...t, [field]: value } : t)));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      await api.put(`/hotels/${hotel._id}/policies`, {
        cancellationTiers: tiers.map((t) => ({
          daysBefore: Number(t.daysBefore),
          refundPercent: Number(t.refundPercent),
        })),
      });
      setSaved(true);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle>Cancellation tiers</CardTitle>
      <p className="mt-1 text-sm text-slate-600">
        The tier with the highest days-before-check-in threshold that the cancellation satisfies is applied.
      </p>
      <form onSubmit={save} className="mt-4 space-y-4">
        <FormErrors messages={errors} />
        {saved && <Alert tone="success">Cancellation policy saved.</Alert>}
        {tiers.length === 0 && (
          <p className="text-sm text-slate-600">
            No tiers yet: every cancellation refunds 0%. Add a tier below.
          </p>
        )}
        {tiers.map((t, i) => (
          <div key={i} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <Input
              label="Days before check-in"
              type="number"
              min={0}
              step="1"
              required
              value={t.daysBefore}
              onChange={(e) => update(i, "daysBefore", e.target.value)}
            />
            <Input
              label="Refund %"
              type="number"
              min={0}
              max={100}
              required
              value={t.refundPercent}
              onChange={(e) => update(i, "refundPercent", e.target.value)}
            />
            <Button
              type="button"
              variant="ghost"
              onClick={() => setTiers(tiers.filter((_, j) => j !== i))}
            >
              Remove
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setTiers([...tiers, { daysBefore: "", refundPercent: "" }])}
          >
            Add tier
          </Button>
          <Button type="submit" loading={busy}>
            Save tiers
          </Button>
        </div>
      </form>
    </Card>
  );
}
