"use client";

import { Card, CardTitle } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { BudgetSummaryData } from "@/lib/types-itineraries";

const LABELS: Record<string, string> = {
  food: "Food",
  accommodation: "Accommodation",
  transport: "Transport in the city",
  activities: "Activities",
  intercityTransport: "Between cities",
};

/** ITN-14 and ITN-18: totals by category and by day, in my preferred currency. */
export function BudgetSummary({ summary, cityName }: {
  summary: BudgetSummaryData;
  cityName: (id: string) => string;
}) {
  const money = (amount: number) => formatMoney(amount, summary.currency);
  const row = (label: string, amount: number) => (
    <div key={label} className="flex justify-between gap-3 text-sm">
      <span>{label}</span>
      <span>{money(amount)}</span>
    </div>
  );

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <CardTitle>Budget</CardTitle>
        <span className="text-xl font-semibold">{money(summary.total)}</span>
      </div>
      <p className="text-xs text-slate-600">
        In your preferred currency, {summary.currency}
        {summary.rateDate && ` · rates of ${formatDate(summary.rateDate)}`}
      </p>
      <div className="mt-3 space-y-1 border-t border-slate-200 pt-3">
        {Object.entries(summary.byCategory).map(([key, amount]) => row(LABELS[key] ?? key, amount))}
      </div>
      {summary.byDay.length > 0 && (
        <div className="mt-3 space-y-1 border-t border-slate-200 pt-3">
          {summary.byDay.map((d) => row(`Day ${d.dayNumber} · ${cityName(d.city)}`, d.total))}
        </div>
      )}
    </Card>
  );
}