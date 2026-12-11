"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { ConfirmDialog, RowMenu } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { BudgetEntry, Day } from "@/lib/types-itineraries";
import { BudgetEntryForm, CATEGORY_LABELS, type BudgetValues } from "./budget-entry-form";

interface Props {
  itineraryId: string;
  day: Day;
  onChanged: (message: string) => void;
}

/** ITN-14: the budget entries of one day. */
export function DayBudgets({ itineraryId, day, onChanged }: Props) {
  const [open, setOpen] = useState<string | null>(null); // "new", an entry id, or null
  const [deleting, setDeleting] = useState<BudgetEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function add(values: BudgetValues) {
    await api.post(`/itineraries/${itineraryId}/days/${day._id}/budgets`, values);
    setOpen(null);
    onChanged("Budget entry added.");
  }

  async function update(id: string, values: BudgetValues) {
    await api.patch(`/budgets/${id}`, values);
    setOpen(null);
    onChanged("Budget entry updated.");
  }

  async function remove(entry: BudgetEntry) {
    setBusy(true);
    setErrors([]);
    try {
      await api.delete(`/budgets/${entry._id}`);
      onChanged("Budget entry deleted.");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <h3 className="font-semibold text-night-900">Spending</h3>
        {open !== "new" && (
          <button type="button" onClick={() => setOpen("new")} className="text-sm font-medium text-brand-700 hover:underline">+ Add</button>
        )}
      </div>
      <div className="space-y-2 px-5 py-3">
      <FormErrors messages={errors} />
      {!day.budgetEntries.length && open !== "new" && <p className="text-sm text-slate-500">Nothing spent yet.</p>}

      {day.budgetEntries.map((entry) =>
        open === entry._id ? (
          <BudgetEntryForm key={entry._id} initial={entry} submitLabel="Save entry"
            onSubmit={(values) => update(entry._id, values)} onCancel={() => setOpen(null)} />
        ) : (
          <div key={entry._id} className="flex items-center justify-between gap-2">
            <p className="min-w-0 flex-1 truncate text-sm text-slate-600">
              {CATEGORY_LABELS[entry.category]}
              {entry.note && <span className="text-slate-500"> · {entry.note}</span>}
            </p>
            <span className="shrink-0 text-sm font-medium text-night-900">{formatMoney(entry.amount, entry.currency)}</span>
            <RowMenu label="Spending actions" items={[
              { label: "Edit", onClick: () => setOpen(entry._id) },
              { label: "Delete", onClick: () => setDeleting(entry), danger: true },
            ]} />
          </div>
        ),
      )}

      {open === "new" && (
        <BudgetEntryForm submitLabel="Add entry" onSubmit={add} onCancel={() => setOpen(null)} />
      )}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this budget entry?"
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={() => {
          if (deleting) remove(deleting);
        }}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}