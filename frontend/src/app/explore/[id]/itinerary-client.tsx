"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { FavouriteButton } from "@/components/favourite-button";
import { ReportButton } from "@/components/report-button";
import { FormErrors } from "@/components/form-errors";
import { CityPhoto } from "@/components/itineraries/city-photo";
import { useCityNames } from "@/components/itineraries/use-city-names";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { Button, ButtonLink, Card, EmptyState, LoadingState, PageContainer } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import { loginUrl } from "@/lib/roles";
import type { Itinerary, PublicItinerary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";

/** ITN-21: read-only view of a public itinerary, with clone. */
/** Client part of the public itinerary page (clone, favourite, report); page.tsx renders it on the server first. */
export function ItineraryClient({ initial }: { initial: PublicItinerary | null }) {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const fetched = useApi<PublicItinerary>(`/itineraries/public/${id}`);
  // REN: the server already rendered the cached itinerary (initial); the browser refreshes it
  const data = fetched.data ?? (fetched.errors ? undefined : initial ?? undefined);
  const errors = fetched.errors;
  const loading = fetched.loading && !data;
  const cityName = useCityNames();
  const { namesOf } = useCountryNames();
  const [busy, setBusy] = useState(false);
  const [cloneErrors, setCloneErrors] = useState<string[]>([]);

  if (loading)
    return <PageContainer size="md"><LoadingState /></PageContainer>;

  if (errors || !data)
    return (
      <PageContainer size="md">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <FormErrors messages={errors ?? []} />
          <ButtonLink href="/explore" variant="outline">Back to Explore</ButtonLink>
        </div>
      </PageContainer>
    );

  async function clone() {
    if (!user) return router.push(loginUrl(`/explore/${id}`));
    setBusy(true);
    setCloneErrors([]);
    try {
      const copy = await api.post<Itinerary>(`/itineraries/${id}/clone`);
      router.push(`/itineraries/${copy._id}`);
    } catch (err) {
      setCloneErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  const authorLink = (author: { _id: string; name: string }, onDark = false) => (
    <Link href={`/authors/${author._id}`} className={`font-medium underline-offset-4 hover:underline ${onDark ? "text-white" : "text-brand-800"}`}>{author.name}</Link>
  );

  return (
    <PageContainer size="md">
      <div className="mb-5">
        <ButtonLink href="/explore" variant="ghost" size="sm">← Back to Explore</ButtonLink>
      </div>

      <header className="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg sm:p-9">
        <CityPhoto cityId={data.groups[0]?.city} priority />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-800/95 via-brand-700/85 to-brand-600/40" />
        <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border border-accent-300/25" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-300">Traveller itinerary</p>
          <h1 className="mt-3 max-w-3xl break-words font-display text-3xl font-semibold leading-tight sm:text-4xl">{data.title}</h1>
          <p className="mt-3 text-sm text-white/75">{namesOf(data.countries)} <span className="mx-1 text-white/40">·</span> Starts {formatDate(data.startDate)}</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full border border-accent-300/50 bg-white/10 font-semibold text-accent-300">
                {data.author.name.trim().charAt(0).toUpperCase() || "T"}
              </span>
              <div className="text-sm">
                <p className="text-white/65">Shared by</p>
                <p className="font-medium text-white">{authorLink(data.author, true)}</p>
              </div>
            </div>
            {!authLoading && (!user || user.role === "user") && (
              <Button loading={busy} onClick={clone} className="border border-accent-300 !bg-accent-300 !text-night-900 shadow-sm hover:!bg-accent-100">
                Make this trip yours <span aria-hidden="true">→</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="px-2">
          <p className="text-sm font-semibold text-slate-800">Enjoying this itinerary?</p>
          <p className="text-xs text-slate-500">Save it for later or report a concern.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-slate-50 px-2 py-1">
          <FavouriteButton type="itinerary" id={id} />
          <ReportButton type="itinerary" id={data._id} ownerId={data.author._id} />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {data.originalAuthor && (
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Originally planned by {authorLink(data.originalAuthor)}
          </p>
        )}
        <FormErrors messages={cloneErrors} />
      </div>

      {!data.days.length && <div className="mt-6"><EmptyState title="No days in this trip yet" /></div>}

      <div className="mt-8 space-y-8">
        {data.groups.map((group, groupIndex) => (
          <section key={group.fromDay} className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm">{String(groupIndex + 1).padStart(2, "0")}</span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Destination stop</p>
                <h2 className="font-display text-xl font-semibold text-night-900">{cityName(group.city)}</h2>
              </div>
              <span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Days {group.fromDay}–{group.toDay}</span>
            </div>

            {data.days
              .filter((day) => day.dayNumber >= group.fromDay && day.dayNumber <= group.toDay)
              .map((day) => (
                <Card key={day._id} className="!rounded-2xl !p-5 sm:!p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Day {String(day.dayNumber).padStart(2, "0")}</p>
                      <p className="mt-1 font-medium text-night-900">{formatDate(day.date)}</p>
                    </div>
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800">{cityName(group.city)}</span>
                  </div>

                  {day.notes && <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed break-words whitespace-pre-line text-slate-600">{day.notes}</p>}

                  {day.activities.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {day.activities.map((activity) => (
                        <div key={activity._id} className="rounded-xl border border-slate-100 bg-white p-4 text-sm break-words">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-night-900">{activity.name}</p>
                              {activity.time && <p className="mt-1 text-xs text-slate-500">{activity.time}</p>}
                            </div>
                            {activity.cost != null && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{formatMoney(activity.cost, activity.costCurrency)}</span>}
                          </div>
                          {activity.description && <p className="mt-2 text-slate-600">{activity.description}</p>}
                          {activity.images.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {activity.images.map((image) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img key={image._id} src={image.url} alt={activity.name} className="h-20 w-28 rounded-lg object-cover" />
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {day.budgetEntries.map((entry) => (
                    <div key={entry._id} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 px-4 py-3 text-sm break-words">
                      <span className="font-medium capitalize text-emerald-900">{entry.category}{entry.note ? ` · ${entry.note}` : ""}</span>
                      <span className="font-semibold text-emerald-800">{formatMoney(entry.amount, entry.currency)}</span>
                    </div>
                  ))}

                  {day.transports.map((transport) => (
                    <div key={transport._id} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50/70 px-4 py-3 text-sm break-words">
                      <span className="font-medium text-sky-900">{transport.mode} · {cityName(transport.fromCity)} to {cityName(transport.toCity)}</span>
                      <span className="font-semibold text-sky-800">{formatMoney(transport.amount, transport.currency)}</span>
                    </div>
                  ))}
                </Card>
              ))}
          </section>
        ))}
      </div>
    </PageContainer>
  );
}