"use client";

import Link from "next/link";
import { useState } from "react";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { FormErrors } from "@/components/form-errors";
import { RequireAuth } from "@/components/require-auth";
import { Badge, ButtonLink, Card, EmptyState, LoadingState, PageContainer, PageHeader, Pagination } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { ItinerarySummary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";

/** ITN-03: my itineraries, most recently updated first. */
function MyItineraries() {
  const [page, setPage] = useState(1);
  const { data, errors, loading } = useApi<Page<ItinerarySummary>>("/itineraries", { page });
  const { namesOf } = useCountryNames();

  if (loading) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  if (!data?.items.length)
    return (
      <EmptyState
        title="No itineraries yet"
        description="Plan your first trip day by day."
        action={<ButtonLink href="/itineraries/new">New itinerary</ButtonLink>}
      />
    );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {data.items.map((it) => (
          <Link key={it._id} href={`/itineraries/${it._id}`}>
            <Card className="h-full hover:border-brand-300">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-2xl break-words">{it.title}</h2>
                <Badge tone={it.visibility === "PUBLIC" ? "brand" : "neutral"}>
                  {it.visibility === "PUBLIC" ? "Public" : "Private"}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">{namesOf(it.countries)}</p>
              <p className="text-sm text-slate-600">
                From {formatDate(it.startDate)} · {it.days} {it.days === 1 ? "day" : "days"}
              </p>
            </Card>
          </Link>
        ))}
      </div>
      <Pagination page={data.page} total={data.total} onPageChange={setPage} />
    </>
  );
}

export default function ItinerariesPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PageContainer>
        <PageHeader
          title="My itineraries"
          description="Days, activities and budgets for every trip"
          actions={<ButtonLink href="/itineraries/new">New itinerary</ButtonLink>}
        />
        <MyItineraries />
      </PageContainer>
    </RequireAuth>
  );
}