"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { ItineraryForm, type ItineraryValues } from "@/components/itineraries/itinerary-form";
import { useCityNames } from "@/components/itineraries/use-city-names";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { CityPhoto } from "@/components/itineraries/city-photo";
import { RequireAuth } from "@/components/require-auth";
import { Alert, ButtonLink, Card, ConfirmDialog, LoadingState, PageContainer, PageHeader, RowMenu }
  from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { BudgetSummaryData, Itinerary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";
import { DaysSection } from "@/components/itineraries/days-section";
import { VisibilityToggle } from "@/components/itineraries/visibility-toggle";
import { HotelSuggestions } from "@/components/itineraries/hotel-suggestions";
import { FlightSuggestions } from "@/components/itineraries/flight-suggestions";
import { LinkedBookings } from "@/components/itineraries/linked-bookings";
import { BudgetSummary } from "@/components/itineraries/budget-summary";

type Tab = "plan" | "budget" | "bookings" | "find";

/** ITN-14, ITN-18: the budget tab. It loads when opened, so it always shows the latest numbers. */
function BudgetTab({ itineraryId }: { itineraryId: string }) {
  const cityName = useCityNames();
  const { data, errors, loading } = useApi<BudgetSummaryData>(`/itineraries/${itineraryId}/budget-summary`);
  if (loading && !data) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  return data ? <BudgetSummary summary={data} cityName={cityName} /> : null;
}

/** ITN-01 and ITN-03: open one itinerary, edit it or delete it. ITN-28: download it as PDF. */
function ItineraryDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, errors, loading, reload } = useApi<Itinerary>(`/itineraries/${id}`);
  const { namesOf } = useCountryNames();
  const [tab, setTab] = useState<Tab>("plan");
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pageErrors, setPageErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const { data: budget, reload: reloadBudget } = useApi<BudgetSummaryData>(`/itineraries/${id}/budget-summary`);

  if (loading && !data) return <LoadingState />;
  if (errors || !data)
    return (
      <div className="space-y-4">
        <FormErrors messages={errors ?? []} />
        <ButtonLink href="/itineraries" variant="outline">Back to my itineraries</ButtonLink>
      </div>
    );

  const changed = (message: string) => {
    setPageErrors([]);
    setNotice(message);
    reload();
    reloadBudget(); // the total in the Budget tab
  };

  async function save(values: ItineraryValues) {
    await api.patch(`/itineraries/${id}`, values);
    setEditing(false);
    changed("Itinerary updated.");
  }

  async function remove() {
    setDeleting(true);
    setPageErrors([]);
    try {
      await api.delete(`/itineraries/${id}`);
      router.push("/itineraries");
    } catch (err) {
      setPageErrors(errorMessages(err));
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (editing)
    return (
      <>
        <PageHeader title="Edit itinerary" />
        <Card>
          <ItineraryForm
            initial={{ title: data.title, countries: data.countries, startDate: data.startDate.slice(0, 10) }}
            submitLabel="Save changes"
            onSubmit={save}
            onCancel={() => setEditing(false)}
          />
        </Card>
      </>
    );

  const lastDay = data.days[data.days.length - 1];
  const dates = lastDay
    ? `${formatDate(data.startDate)} → ${formatDate(lastDay.date)} · ${data.days.length} day${data.days.length === 1 ? "" : "s"}`
    : `Starts ${formatDate(data.startDate)}`;
  const bookings = data.attachedBookings?.length ?? 0;
  const tabs: { key: Tab; label: string }[] = [
    { key: "plan", label: "Plan" },
    { key: "budget", label: budget ? `Budget · ${formatMoney(budget.total, budget.currency)}` : "Budget" },
    { key: "bookings", label: `Bookings (${bookings})` },
    { key: "find", label: "Find flights & hotels" },
  ];

  return (
    <>
      <div className="mb-4">
        <ButtonLink href="/itineraries" variant="ghost" size="sm">← My itineraries</ButtonLink>
      </div>

      {/* The photo is clipped in its own layer, so the ⋯ menu can open outside the header */}
      <header className="relative z-10 rounded-3xl p-6 text-cream shadow-lg sm:p-8">
        <div className="absolute inset-0 overflow-hidden rounded-3xl">
          <CityPhoto cityId={data.days[0]?.city} priority />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-800/95 via-brand-700/85 to-brand-600/45" />
        </div>
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-300">
              Your itinerary · {data.visibility === "PUBLIC" ? "Public" : "Private"}
            </p>
            <h1 className="mt-2 break-words font-display text-3xl font-semibold leading-tight sm:text-4xl">{data.title}</h1>
            <p className="mt-1 text-sm text-cream/80">{namesOf(data.countries)} · {dates}</p>
            {data.originalAuthor && (
              <p className="mt-1 text-xs text-cream/70">
                Copied from a trip by <Link href={`/authors/${data.originalAuthor}`} className="underline">its original author</Link>
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VisibilityToggle itinerary={data} onChanged={changed} onError={setPageErrors} />
            <a href={`/api/itineraries/${id}/pdf`}
              className="rounded-full bg-accent-300 px-4 py-2 text-xs font-semibold text-night-900 transition hover:bg-accent-100">
              Download PDF
            </a>
            <RowMenu light label="Itinerary actions" items={[
              { label: "Edit name, countries and start date", onClick: () => { setNotice(""); setEditing(true); } },
              { label: "Delete itinerary", onClick: () => setConfirming(true), danger: true },
            ]} />
          </div>
        </div>
      </header>

      <nav className="mt-4 flex w-full gap-1 overflow-x-auto rounded-full border border-slate-200 bg-white p-1 text-sm sm:w-fit" aria-label="Itinerary sections">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)} aria-current={tab === t.key ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-1.5 font-medium transition ${
              tab === t.key ? "bg-brand-600 text-cream" : "text-slate-600 hover:text-brand-700"
            }`}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="mt-4 space-y-4">
        {notice && <Alert tone="success">{notice}</Alert>}
        <FormErrors messages={pageErrors} />

        {tab === "plan" && <DaysSection itinerary={data} onChanged={changed} />}
        {tab === "budget" && <BudgetTab itineraryId={data._id} />}
        {tab === "bookings" && <LinkedBookings itinerary={data} onChanged={changed} />}
        {tab === "find" && (
          <div className="space-y-4">
            <HotelSuggestions itinerary={data} />
            <FlightSuggestions itinerary={data} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        title="Delete this itinerary?"
        message="Its days, activities and budgets are removed."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}

export default function ItineraryPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PageContainer>
        <ItineraryDetails />
      </PageContainer>
    </RequireAuth>
  );
}