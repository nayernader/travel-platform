"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Alert, Badge, Button, LoadingState, Pagination } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { ItinerarySummary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";

/**
 * BLG-13: attach one of my PUBLIC itineraries to this post, or remove it.
 * It saves right away (PATCH /posts/:id/itinerary), separately from "Save changes".
 */
export function AttachItinerary({ postId, initialItineraryId }: { postId: string; initialItineraryId: string | null }) {
  const [attachedId, setAttachedId] = useState(initialItineraryId);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const mine = useApi<Page<ItinerarySummary>>("/itineraries", { page });
   const current = useApi<{ title: string; visibility?: string; hidden?: boolean }>(
    attachedId ? `/itineraries/${attachedId}` : null,
  );
  // Still attached, but readers can't see it until it is public (and not hidden by an admin) again
  const hiddenFromReaders = !!current.data && (current.data.visibility !== "PUBLIC" || !!current.data.hidden);

  async function save(itineraryId: string | null) {
    setErrors([]);
    setNotice(null);
    setBusy(itineraryId ?? "detach");
    try {
      await api.patch(`/posts/${postId}/itinerary`, { itineraryId });
      setAttachedId(itineraryId);
      setNotice(itineraryId ? "Itinerary attached to this post." : "Itinerary removed from this post.");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(null);
    }
  }

  const publicRows = mine.data?.items.filter((it) => it.visibility === "PUBLIC") ?? [];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="attach-itinerary">
      <h2 id="attach-itinerary" className="text-lg text-slate-900">Attach an itinerary</h2>
      <p className="mt-1 text-sm text-slate-500">
        Readers will see the days, cities and activities under your story. Only your public itineraries can be attached,
        and this saves right away.
      </p>

      <div className="mt-3 space-y-3">
        <FormErrors messages={errors} />
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>

      {attachedId && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3">
          <p className="text-sm text-slate-700">
            Attached: <span className="font-medium">{current.data?.title ?? "your itinerary"}</span>
          </p>
            {hiddenFromReaders && (
            <Badge tone="warning">
              {current.data?.hidden ? "Hidden by an admin" : "Private"} · not shown to readers
            </Badge>
          )}
          <Button type="button" variant="outline" size="sm" loading={busy === "detach"} disabled={!!busy}
            onClick={() => save(null)}>Remove</Button>
        </div>
      )}

      <div className="mt-4">
        {mine.loading ? (
          <LoadingState />
        ) : mine.errors ? (
          <FormErrors messages={mine.errors} />
        ) : publicRows.length === 0 ? (
          <p className="text-sm text-slate-500">
            {mine.data && mine.data.total > 0 && mine.data.items.length > 0
              ? "No public itineraries on this page."
              : "You have no itineraries yet."}{" "}
            Make an itinerary public from its page to attach it here.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {publicRows.map((it) => (
              <li key={it._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-800">{it.title}</p>
                  <p className="text-xs text-slate-500">{formatDate(it.startDate)} · {it.days} {it.days === 1 ? "day" : "days"}</p>
                </div>
                {attachedId === it._id ? (
                  <Badge tone="brand">Attached</Badge>
                ) : (
                  <Button type="button" variant="outline" size="sm" loading={busy === it._id} disabled={!!busy}
                    onClick={() => save(it._id)}>{attachedId ? "Use this one" : "Attach"}</Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {mine.data && <Pagination page={mine.data.page} total={mine.data.total} onPageChange={setPage} />}
      </div>
    </section>
  );
}