"use client";

import { FormErrors } from "@/components/form-errors";
import { LoadingState } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { useApi } from "@/lib/use-api";

type Refund = {
  status: string;
  amount?: number;
  currency?: string;
  failureReason?: string;
};

const LABELS: Record<string, { tone: "warning" | "success" | "danger"; text: string }> = {
  PENDING: { tone: "warning", text: "Refund pending" },
  REFUNDED: { tone: "success", text: "Refunded" },
  FAILED: { tone: "danger", text: "Refund failed" },
};

function money(amount: number, currency?: string) {
  if (!currency) return String(amount);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

export function RefundStatus({ type, id }: { type: "flight" | "hotel"; id: string }) {
  const { data, errors, loading } = useApi<Refund>(`/bookings/${type}/${id}/refund`);

  if (loading) return <LoadingState label="Checking refund..." />;
  if (errors && errors.length > 0) return <FormErrors messages={errors} />;
  if (!data || data.status === "NONE") return null;

  const label = LABELS[data.status] ?? { tone: "warning" as const, text: data.status };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
      <span className="font-medium">Refund</span>
      {typeof data.amount === "number" && (
        <span>{money(data.amount, data.currency)}</span>
      )}
      <Badge tone={label.tone}>{label.text}</Badge>
      {data.status === "FAILED" && data.failureReason && (
        <span className="w-full">{data.failureReason}</span>
      )}
    </div>
  );
}

export default RefundStatus;

