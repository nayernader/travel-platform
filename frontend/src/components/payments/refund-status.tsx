"use client";

import { FormErrors } from "@/components/form-errors";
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

  if (loading) return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4">
      <div className="h-3 w-28 rounded bg-slate-100" />
      <div className="mt-3 h-5 w-40 rounded bg-slate-100" />
    </div>
  );
  if (errors && errors.length > 0) return <FormErrors messages={errors} />;
  if (!data || data.status === "NONE") return null;

  const label = LABELS[data.status] ?? { tone: "warning" as const, text: data.status };

  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 shadow-sm sm:p-5 ${data.status === "FAILED" ? "border-red-200 bg-red-50/70" : data.status === "REFUNDED" ? "border-emerald-200 bg-emerald-50/60" : "border-amber-200 bg-amber-50/60"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-lg shadow-sm ${data.status === "FAILED" ? "text-red-600" : data.status === "REFUNDED" ? "text-emerald-700" : "text-amber-600"}`} aria-hidden="true">
          {data.status === "FAILED" ? "!" : data.status === "REFUNDED" ? "✓" : "↻"}
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Payment update</p>
          <p className="mt-0.5 font-semibold text-night-900">Refund</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {typeof data.amount === "number" && (
          <span className="font-display text-xl font-semibold text-night-900">{money(data.amount, data.currency)}</span>
        )}
        <Badge tone={label.tone}>{label.text}</Badge>
      </div>
      {data.status === "FAILED" && data.failureReason && (
        <p className="w-full rounded-xl border border-red-200 bg-white/70 px-3 py-2 text-sm text-red-800">{data.failureReason}</p>
      )}
    </div>
  );
}

export default RefundStatus;

