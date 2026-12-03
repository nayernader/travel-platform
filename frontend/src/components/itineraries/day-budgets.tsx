"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Button, ConfirmDialog } from "@/components/ui";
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
    <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
      <p className="text-sm font-semibold">Budget entries</p>
      <FormErrors messages={errors} />
      {!day.budgetEntries.length && <p className="text-sm text-slate-500">No budget entries yet.</p>}

      {day.budgetEntries.map((entry) =>
        open === entry._id ? (
          <BudgetEntryForm key={entry._id} initial={entry} submitLabel="Save entry"
            onSubmit={(values) => update(entry._id, values)} onCancel={() => setOpen(null)} />
        ) : (
          <div key={entry._id} className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 text-sm break-words">
              {CATEGORY_LABELS[entry.category]} · {formatMoney(entry.amount, entry.currency)}
              {entry.note && <span className="ml-2 text-slate-600">{entry.note}</span>}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setOpen(entry._id)}>Edit</Button>
              <Button variant="danger" size="sm" onClick={() => setDeleting(entry)}>Delete</Button>
            </div>
          </div>
        ),
      )}

      {open === "new" ? (
        <BudgetEntryForm submitLabel="Add entry" onSubmit={add} onCancel={() => setOpen(null)} />
      ) : (
        <Button variant="outline" size="sm" onClick={() => setOpen("new")}>Add budget entry</Button>
      )}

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
    </div>
  );
}