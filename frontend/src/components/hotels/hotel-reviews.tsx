"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Card, CardTitle, EmptyState, Pagination } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { HotelReviewsResponse } from "@/lib/types-hotels";
import { ReportButton } from "@/components/report-button";

function initials(name?: string) {
  return (name || "Guest")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function HotelReviews({
  hotelId,
  ratingAverage,
  ratingCount,
}: {
  hotelId: string;
  ratingAverage: number;
  ratingCount: number;
}) {
  const [page, setPage] = useState(1);

  // HTL-24: GET /hotels/:id/reviews?page=
  const { data, errors, loading } = useApi<HotelReviewsResponse>(
    `/hotels/${hotelId}/reviews`,
    { page },
  );
  const average = data?.ratingAverage ?? ratingAverage;
  const count = data?.ratingCount ?? ratingCount;

  return (
    <Card className="space-y-6 !rounded-2xl !p-5 sm:!p-7">
      <div className="flex flex-wrap items-center justify-between gap-5 border-b border-slate-100 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Traveller feedback
          </p>
          <CardTitle>Guest reviews</CardTitle>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
            Real feedback from travellers who stayed at this hotel.
          </p>
        </div>

        <div className="flex min-w-36 items-center gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3">
          {count > 0 ? (
            <>
              <span className="text-2xl leading-none text-amber-500" aria-hidden="true">★</span>
              <div>
                <p className="text-lg font-semibold leading-tight text-night-900">
                  {average.toFixed(1)}<span className="ml-1 text-xs font-medium text-slate-500">/ 5</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {count} review{count === 1 ? "" : "s"}
                </p>
              </div>
            </>
          ) : (
            <span className="text-sm font-medium text-slate-600">No ratings yet</span>
          )}
        </div>
      </div>

      {loading && (
        <div className="space-y-3" aria-label="Loading reviews">
          {[0, 1].map((item) => (
            <div key={item} className="animate-pulse rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-slate-100" />
                <div className="space-y-2">
                  <div className="h-3 w-28 rounded bg-slate-100" />
                  <div className="h-2.5 w-20 rounded bg-slate-100" />
                </div>
              </div>
              <div className="mt-5 h-3 w-full rounded bg-slate-100" />
              <div className="mt-2 h-3 w-3/4 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}
      {errors && <FormErrors messages={errors} />}

      {data && data.items.length === 0 && (
        <EmptyState
          title="No reviews yet"
          description="Be the first guest to share your experience after completing a stay."
        />
      )}

      {data && data.items.length > 0 && (
        <div className="space-y-4">
          {data.items.map((rev) => (
            <article
              key={rev._id}
              className="space-y-4 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/60 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800 ring-4 ring-brand-50">
                    {initials(rev.user?.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-night-900">{rev.user?.name || "Guest"}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Stayed here <span aria-hidden="true">·</span> {formatDate(rev.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200/70"
                    aria-label={`${rev.rating} out of 5 stars`}
                  >
                    <span className="text-amber-500" aria-hidden="true">★</span>{rev.rating}.0
                  </span>
                  <ReportButton
                    type="review"
                    id={rev._id}
                    ownerId={rev.user._id}
                    className="rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                  />
                </div>
              </div>

              {rev.comment && (
                <p className="whitespace-pre-line text-sm leading-7 text-slate-700">
                  {rev.comment}
                </p>
              )}

              {rev.reply && (
                <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-bold text-brand-700 shadow-sm" aria-hidden="true">
                        H
                      </span>
                      <span className="text-sm font-semibold text-brand-900">Hotel response</span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatDate(rev.reply.repliedAt)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
                    {rev.reply.text}
                  </p>
                </div>
              )}
            </article>
          ))}

          {data.total > 0 && (
            <div className="pt-2">
              <Pagination page={data.page} total={data.total} onPageChange={setPage} />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
