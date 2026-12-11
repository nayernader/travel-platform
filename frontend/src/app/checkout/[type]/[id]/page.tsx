"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { HoldCountdown } from "@/components/flights/hold-countdown";
import PaymentForm from "@/components/payments/payment-form";
import { RequireAuth } from "@/components/require-auth";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardTitle,
  Checkbox,
  LoadingState,
  PageContainer,
  PageHeader,
} from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { useApi } from "@/lib/use-api";

type Tier = Record<string, unknown>;

interface Policies {
  type: string;
  provider: string;
  accepted: boolean;
  cancellationPolicy?: Tier[];
  checkInTime?: string;
  checkOutTime?: string;
  baggagePolicy?: unknown;
  [key: string]: unknown;
}

interface Booking {
  holdExpiresAt?: string;
  status?: string;
  [key: string]: unknown;
}

function tierText(t: Tier): string {
  const days = t.daysBefore ?? t.daysBeforeCheckIn ?? t.daysBeforeDeparture ?? t.days;
  const pct = t.refundPercent ?? t.percent;
  if (days !== undefined && pct !== undefined) {
    return `${String(days)}+ days before: ${String(pct)}% refund`;
  }
  return JSON.stringify(t);
}

/** Minutes and seconds left on the 10-minute hold (FLT-22, HTL-18). */
function useCountdown(until?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = until ? Math.max(0, new Date(until).getTime() - now) : 0;
  const seconds = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  return {
    has: Boolean(until),
    left,
    label: `${Math.floor(left / 60000)}:${seconds}`,
  };
}

function Checkout() {
  const { type, id } = useParams<{ type: "flight" | "hotel"; id: string }>();
  
  const bookingPath = type === "flight" ? "flight-bookings" : "hotel-bookings";
  const policies = useApi<Policies>(`/bookings/${type}/${id}/policies`);
  const booking = useApi<Booking>(`/${bookingPath}/${id}`);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const { has, left } = useCountdown(booking.data?.holdExpiresAt);

  async function accept() {
    setBusy(true);
    setActionErrors([]);
    try {
      await api.post(`/bookings/${type}/${id}/accept-policies`); // PAY-02
      policies.reload();
    } catch (err) {
      setActionErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  if (policies.loading || booking.loading) return <LoadingState />;
  if (policies.errors) return <FormErrors messages={policies.errors} />;
  if (booking.errors) return <FormErrors messages={booking.errors} />;
  const data = policies.data;
  if (!data) return null;
  if (has && left === 0)
    return (
      <Alert tone="warning" title="Your hold has expired">
        The seats or rooms were released. Please search again.
      </Alert>
    );

  const tiers = data.cancellationPolicy ?? [];

  return (
    <div className="space-y-4">
      {has && booking.data?.holdExpiresAt && (
        <HoldCountdown
          expiresAt={booking.data.holdExpiresAt}
          title={type === "flight" ? "Your seats are held for you" : "Your room is held for you"}
          hint="Accept the policies and pay before the timer ends"
          searchHref={type === "flight" ? "/flights" : "/hotels"}
        />
      )}
            {/* The seat step of /flights/book lives only in that page's memory, so "Back" can't return to it.
          This opens the booking's own seat page, which comes back here afterwards. */}
      {type === "flight" && booking.data?.status === "PENDING_PAYMENT" && (
        <div className="flex justify-end">
          <ButtonLink href={`/bookings/flights/${id}/seats?next=checkout`} variant="outline" size="sm">
            ← Change seats
          </ButtonLink>
        </div>
      )}
      <Card>
        <CardTitle>Policies: {data.provider}</CardTitle>
        <h3 className="mt-3 text-sm font-semibold">Cancellation</h3>
        {tiers.length === 0 ? (
          <p className="mt-1 text-sm text-slate-700">
            This provider lists no cancellation refund tiers.
          </p>
        ) : (
          <ul className="mt-1 list-disc pl-5 text-sm text-slate-700">
            {tiers.map((t, i) => (
              <li key={i}>{tierText(t)}</li>
            ))}
          </ul>
        )}
        {data.checkInTime && data.checkOutTime && (
          <p className="mt-3 text-sm text-slate-700">
            Check-in from {data.checkInTime}, check-out by {data.checkOutTime}.
          </p>
        )}
        {data.baggagePolicy !== undefined && data.baggagePolicy !== null && (
          <p className="mt-3 text-sm text-slate-700">
            Baggage: {JSON.stringify(data.baggagePolicy)}
          </p>
        )}
        {!data.accepted && (
          <div className="mt-4 space-y-3">
            <Checkbox
              label="I accept these policies"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            <Button disabled={!accepted} loading={busy} onClick={accept}>
              Continue to payment
            </Button>
          </div>
        )}
      </Card>
      <FormErrors messages={actionErrors} />
      {data.accepted && (
        <Card>
          <CardTitle>Payment</CardTitle>
         
        <PaymentForm type={type} id={id} />
        </Card>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PageContainer size="md">
        <PageHeader
          title="Checkout"
          description="Review the policies, then pay securely with Stripe"
        />
        <Checkout />
      </PageContainer>
    </RequireAuth>
  );
}