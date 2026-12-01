"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Badge, Card, CardTitle, EmptyState, LoadingState, Pagination } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { HotelReviewsResponse } from "@/lib/types-hotels";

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

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <CardTitle>Guest reviews</CardTitle>
          <p className="mt-1 text-sm text-slate-600">
            Real feedback from travellers who stayed at this hotel.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {ratingCount > 0 ? (
            <>
              <Badge tone="brand">★ {(data?.ratingAverage ?? ratingAverage).toFixed(1)}</Badge>
              <span className="text-sm font-medium text-slate-700">
                {data?.ratingCount ?? ratingCount} review{(data?.ratingCount ?? ratingCount) === 1 ? "" : "s"}
              </span>
            </>
          ) : (
            <span className="text-sm italic text-slate-500">Unrated</span>
          )}
        </div>
      </div>

      {loading && <LoadingState label="Loading reviews..." />}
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
            <div
              key={rev._id}
              className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-night-900">
                    {rev.user?.name || "Guest"}
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs text-slate-500">
                    {formatDate(rev.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold tracking-wider text-accent-700">
                    {"★".repeat(rev.rating)}
                  </span>
                  {/* Report button placeholder: Member 8 GEN-09 */}
                  {/* TODO: ReportButton (GEN-09) from Member 8 */}
                </div>
              </div>

              {rev.comment && (
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {rev.comment}
                </p>
              )}

              {rev.reply && (
                <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50/80 p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">Hotel Response</Badge>
                      <span className="text-xs font-medium text-slate-700">
                        Response from the property
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatDate(rev.reply.repliedAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line pl-0.5 leading-relaxed">
                    {rev.reply.text}
                  </p>
                </div>
              )}
            </div>
          ))}

          {data.total > 0 && (
            <div className="pt-2">
              <Pagination
                page={data.page}
                total={data.total}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
