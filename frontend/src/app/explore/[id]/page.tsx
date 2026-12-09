"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { FavouriteButton } from "@/components/favourite-button";
import { FormErrors } from "@/components/form-errors";
import { useCityNames } from "@/components/itineraries/use-city-names";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { Button, ButtonLink, Card, EmptyState, LoadingState, PageContainer, PageHeader }
  from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import { loginUrl } from "@/lib/roles";
import type { Itinerary, PublicItinerary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";

/** ITN-21: read-only view of a public itinerary, with clone. */
export default function PublicItineraryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { data, errors, loading } = useApi<PublicItinerary>(`/itineraries/public/${id}`);
  const cityName = useCityNames();
  const { namesOf } = useCountryNames();
  const [busy, setBusy] = useState(false);
  const [cloneErrors, setCloneErrors] = useState<string[]>([]);

  if (loading)
    return (
      <PageContainer size="md">
        <LoadingState />
      </PageContainer>
    );

  if (errors || !data)
    return (
      <PageContainer size="md">
        <div className="space-y-4">
          <FormErrors messages={errors ?? []} />
          <ButtonLink href="/explore" variant="outline">Back to Explore</ButtonLink>
        </div>
      </PageContainer>
    );

  async function clone() {
    if (!user) return router.push(loginUrl(`/explore/${id}`)); // ACC-10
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

  const authorLink = (a: { _id: string; name: string }) => (
    <Link href={`/authors/${a._id}`} className="underline">{a.name}</Link>
  );

  return (
    <PageContainer size="md">
      <PageHeader
        title={data.title}
        description={`${namesOf(data.countries)} · starts ${formatDate(data.startDate)}`}
        actions={
          !authLoading && (!user || user.role === "user") ? (
            <Button loading={busy} onClick={clone}>Clone to my trips</Button>
          ) : undefined
        }
      />
      <div className="space-y-6">
        <div className="text-sm text-slate-600">
          <p>By {authorLink(data.author)}</p>
          {data.originalAuthor && <p>Originally by {authorLink(data.originalAuthor)}</p>}
        </div>
        {/* BON-02 (Member 1) */}
        <FavouriteButton type="itinerary" id={id} />
        {/* TODO: ReportButton from Member 8 (GEN-09) */}
        <FormErrors messages={cloneErrors} />
        {!data.days.length && <EmptyState title="No days in this trip yet" />}

        {data.groups.map((group) => (
          <section key={group.fromDay} className="space-y-2">
            <h2 className="text-xl">{cityName(group.city)}</h2>
            {data.days
              .filter((d) => d.dayNumber >= group.fromDay && d.dayNumber <= group.toDay)
              .map((day) => (
                <Card key={day._id}>
                  <p className="text-sm font-medium">
                    Day {day.dayNumber} <span className="font-normal text-slate-600">{formatDate(day.date)}</span>
                  </p>
                  {day.notes && (
                    <p className="mt-1 text-sm break-words whitespace-pre-line text-slate-600">{day.notes}</p>
                  )}

                  {day.activities.map((a) => (
                    <div key={a._id} className="mt-3 text-sm break-words">
                      <p>
                        <span className="font-medium">Activity: {a.name}</span>
                        {a.time && ` · ${a.time}`}
                        {a.cost != null && ` · ${formatMoney(a.cost, a.costCurrency)}`}
                      </p>
                      {a.description && <p className="text-slate-600">{a.description}</p>}
                      {a.images.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {a.images.map((image) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={image._id} src={image.url} alt={a.name}
                              className="h-16 w-24 rounded-lg object-cover" />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  {day.budgetEntries.map((b) => (
                    <p key={b._id} className="mt-2 text-sm break-words">
                      Budget: <span className="capitalize">{b.category}</span> ·{" "}
                      {formatMoney(b.amount, b.currency)}
                      {b.note && ` · ${b.note}`}
                    </p>
                  ))}

                  {day.transports.map((t) => (
                    <p key={t._id} className="mt-2 text-sm break-words">
                      Transport: {t.mode}, {cityName(t.fromCity)} to {cityName(t.toCity)} ·{" "}
                      {formatMoney(t.amount, t.currency)}
                    </p>
                  ))}
                </Card>
              ))}
          </section>
        ))}
      </div>
    </PageContainer>
  );
}