"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { Alert, Button, LoadingState } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";

const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";
const stripePromise = key ? loadStripe(key) : null;

type Intent = {
  paymentId: string;
  clientSecret: string;
  amount: number;
  currency: string;
  status: string;
};

type Props = { type: "flight" | "hotel"; id: string };

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

function Inner({
  type,
  id,
  intent,
  onRetry,
}: Props & { intent: Intent; onRetry: () => Promise<void> }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const bookingPath = type === "flight" ? "flight-bookings" : "hotel-bookings";

  async function waitForConfirmed() {
    setWaiting(true);
    for (let i = 0; i < 30; i++) {
      try {
        const b = await api.get<{ status?: string }>(`/${bookingPath}/${id}`);
        if (String(b?.status ?? "").toUpperCase().includes("CONFIRMED")) {
          router.push(`/bookings/${type}s/${id}`);
          return;
        }
      } catch {
        /* keep trying */
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    setWaiting(false);
    setError(
      "Payment received, but the booking is not confirmed yet. Please refresh in a moment.",
    );
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    setError(null);
    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${window.location.origin}/bookings/${type}s/${id}`,
      },
    });
    setBusy(false);
    if (result.error) {
      setFailed(true);
      setError(result.error.message ?? "Your card was declined.");
      return;
    }
    await waitForConfirmed();
  }

  async function tryAgain() {
    setBusy(true);
    try {
      await onRetry();
      setFailed(false);
      setError(null);
    } catch (err) {
      setError(errorMessages(err).join(" "));
    }
    setBusy(false);
  }

  if (waiting) return <LoadingState label="Confirming your booking..." />;

  return (
    <form onSubmit={pay} className="space-y-4">
      <p className="font-medium">
        Total: {money(intent.amount, intent.currency)}
      </p>
      <PaymentElement />
      {error && <Alert tone="error">{error}</Alert>}
      {failed ? (
        <Button type="button" onClick={tryAgain} disabled={busy}>
          Try again
        </Button>
      ) : (
        <Button type="submit" disabled={busy || !stripe}>
          {busy ? "Processing..." : `Pay ${money(intent.amount, intent.currency)}`}
        </Button>
      )}
    </form>
  );
}

export default function PaymentForm({ type, id }: Props) {
  const [intent, setIntent] = useState<Intent | null>(null);
  const [error, setError] = useState<string | null>(null);

 
  async function retry() {
    if (!intent) return;
    const res = await api.post<Intent>(`/payments/${intent.paymentId}/retry`, {});
    setIntent(res);
  }

 useEffect(() => {
  let cancelled = false;
  api
    .post<Intent>("/payments", { bookingType: type, bookingId: id })
    .then((res) => {
      if (!cancelled) setIntent(res);
    })
    .catch((err) => {
      if (!cancelled) setError(errorMessages(err).join(" "));
    });
  return () => {
    cancelled = true;
  };
}, [type, id]);

  if (!stripePromise) {
    return (
      <Alert tone="error">
        Stripe key is missing. Set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY and restart.
      </Alert>
    );
  }
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!intent) return <LoadingState label="Preparing secure payment..." />;

  return (
    <Elements stripe={stripePromise} options={{ clientSecret: intent.clientSecret }}>
      <Inner type={type} id={id} intent={intent} onRetry={retry} />
    </Elements>
  );
}

