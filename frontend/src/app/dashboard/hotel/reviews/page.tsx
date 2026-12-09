"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  Pagination,
  Textarea,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { HotelReview, HotelReviewsResponse } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

const MAX_REPLY = 1000;

// The layout (layout.tsx) already provides the login check and the dashboard frame.
/** HTL-26 (bonus): the hotel moderator reads guest reviews and replies to them. */
export default function HotelReviewsPage() {
  const { user } = useAuth();
  const hotelId = user?.providerId;
  if (!hotelId) {
    return (
      <EmptyState
        title="No hotel assigned"
        description="Ask an administrator to link your account to a hotel."
      />
    );
  }
  return <Reviews hotelId={String(hotelId)} />;
}

function Reviews({ hotelId }: { hotelId: string }) {
  const [page, setPage] = useState(1);
  // HTL-24: GET /hotels/:id/reviews?page= (newest first, 10 per page)
  const { data, errors, loading, reload } = useApi<HotelReviewsResponse>(`/hotels/${hotelId}/reviews`, { page });

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Read what guests say about your hotel and reply to them. Each review has one reply; sending a new one replaces it."
      />
      {loading && !data && <LoadingState label="Loading reviews..." />}
      {errors && <FormErrors messages={errors} />}
      {data && data.items.length === 0 && (
        <EmptyState
          title="No reviews yet"
          description="Guests can review a stay once it is completed. Their reviews will appear here."
        />
      )}
      {data && data.items.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-slate-700">
            <Badge tone="brand">★ {data.ratingAverage.toFixed(1)}</Badge>
            <span>
              {data.ratingCount} review{data.ratingCount === 1 ? "" : "s"}
            </span>
          </div>
          {data.items.map((review) => (
            <ReviewCard key={review._id} review={review} onReplied={reload} />
          ))}
          <Pagination page={data.page} total={data.total} onPageChange={setPage} />
        </div>
      )}
    </>
  );
}

function ReviewCard({ review, onReplied }: { review: HotelReview; onReplied: () => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(review.reply?.text ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    const trimmed = text.trim();
    // The backend checks this too (GEN-13); this only saves a round trip
    if (!trimmed) return setErrors(["Write a reply first."]);
    if (trimmed.length > MAX_REPLY) return setErrors([`A reply can have at most ${MAX_REPLY} characters.`]);
    setBusy(true);
    try {
      await api.post(`/reviews/${review._id}/reply`, { text: trimmed });
      setSaved(true);
      setEditing(false);
      onReplied();
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          <span className="font-medium text-slate-900">{review.user?.name || "Guest"}</span>
          <span className="mx-2 text-slate-400">·</span>
          <span className="text-slate-500">{formatDate(review.createdAt)}</span>
        </div>
        <span className="text-sm font-semibold tracking-wider text-accent-700" aria-label={`${review.rating} out of 5`}>
          {"★".repeat(review.rating)}
        </span>
      </div>

      {review.comment ? (
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{review.comment}</p>
      ) : (
        <p className="text-sm italic text-slate-500">The guest left a rating without a comment.</p>
      )}

      {saved && <Alert tone="success">Reply saved. The guest was notified.</Alert>}

      {review.reply && !editing && (
        <div className="space-y-1.5 rounded-lg border border-stone-200 bg-stone-50/80 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="brand">Your reply</Badge>
            <span className="text-xs text-slate-400">{formatDate(review.reply.repliedAt)}</span>
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{review.reply.text}</p>
        </div>
      )}

      {editing ? (
        <form onSubmit={send} className="space-y-3">
          <FormErrors messages={errors} />
          <Textarea
            label={review.reply ? "Edit your reply" : "Your reply"}
            hint={`${text.trim().length}/${MAX_REPLY} characters`}
            value={text}
            maxLength={MAX_REPLY}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={busy}>
              {review.reply ? "Replace reply" : "Send reply"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditing(false);
                setText(review.reply?.text ?? "");
                setErrors([]);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setEditing(true);
            setSaved(false);
          }}
        >
          {review.reply ? "Edit reply" : "Reply"}
        </Button>
      )}
    </Card>
  );
}