"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import {
  Alert,
  Button,
  Card,
  CardTitle,
  ConfirmDialog,
  LoadingState,
  Textarea,
} from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type {
  HotelBookingDetail,
  HotelReview,
  HotelReviewsResponse,
} from "@/lib/types-hotels";

/** HTL-23: Submit, edit, or delete one review (rating 1-5 + optional comment <= 1000 chars) for a Completed stay. */
export function BookingReviewBox({ booking }: { booking: HotelBookingDetail }) {
  const hotelId = booking.hotel?._id;
  const isCompleted = booking.status === "COMPLETED";

  const {
    data: reviewsData,
    loading,
    reload: reloadReviews,
  } = useApi<HotelReviewsResponse>(
    isCompleted && hotelId ? `/hotels/${hotelId}/reviews` : null,
    { page: 1 }
  );

  const [localReview, setLocalReview] = useState<HotelReview | null>(null);
  const [isDeleted, setIsDeleted] = useState(false);

  const serverReview =
    reviewsData?.items.find((r) => r.booking === booking._id) ?? null;
  const activeReview = isDeleted ? null : localReview ?? serverReview;

  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!isCompleted) return null;

  function startEdit() {
    if (!activeReview) return;
    setRating(activeReview.rating);
    setComment(activeReview.comment ?? "");
    setFieldError("");
    setErrors([]);
    setSuccessMsg("");
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setFieldError("");
    setErrors([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setErrors([]);
    setSuccessMsg("");

    if (rating < 1 || rating > 5) {
      setFieldError("Please select a rating between 1 and 5.");
      return;
    }
    if (comment.length > 1000) {
      setFieldError("Review comment cannot exceed 1000 characters.");
      return;
    }

    setBusy(true);
    try {
      if (editing && activeReview) {
        const updated = await api.patch<HotelReview>(
          `/reviews/${activeReview._id}`,
          {
            rating,
            comment: comment.trim(),
          }
        );
        setLocalReview(updated);
        setIsDeleted(false);
        setEditing(false);
        setSuccessMsg("Your review has been updated.");
      } else {
        const created = await api.post<HotelReview>(
          `/hotel-bookings/${booking._id}/review`,
          {
            rating,
            ...(comment.trim() ? { comment: comment.trim() } : {}),
          }
        );
        setLocalReview(created);
        setIsDeleted(false);
        setSuccessMsg("Thank you! Your review has been submitted.");
      }
      reloadReviews();
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!activeReview) return;
    setBusy(true);
    setErrors([]);
    setSuccessMsg("");
    try {
      await api.delete(`/reviews/${activeReview._id}`);
      setConfirmDeleteOpen(false);
      setLocalReview(null);
      setIsDeleted(true);
      setEditing(false);
      setRating(5);
      setComment("");
      setSuccessMsg("Your review has been deleted.");
      reloadReviews();
    } catch (err) {
      setConfirmDeleteOpen(false);
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4">
      <div>
        <CardTitle>Your stay review</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          Share a rating (1–5) and optional review for this completed reservation.
        </p>
      </div>

      {successMsg && <Alert tone="success">{successMsg}</Alert>}
      {errors.length > 0 && <FormErrors messages={errors} />}

      {loading && !activeReview && !isDeleted && (
        <LoadingState label="Checking your review..." />
      )}

      {activeReview && !editing && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-base font-semibold tracking-wider text-accent-700">
              {"★".repeat(activeReview.rating)}
              <span className="ml-2 text-xs font-normal text-slate-500">
                ({activeReview.rating} / 5)
              </span>
            </span>
            <span className="text-xs text-slate-500">
              {formatDate(activeReview.createdAt)}
            </span>
          </div>

          {activeReview.comment ? (
            <p className="text-sm text-slate-700 whitespace-pre-line">
              {activeReview.comment}
            </p>
          ) : (
            <p className="text-xs italic text-slate-500">No written comment.</p>
          )}

          {activeReview.reply && (
            <div className="rounded-md border border-stone-200 bg-white p-3 text-sm">
              <p className="text-xs font-medium text-brand-800">
                Hotel response · {formatDate(activeReview.reply.repliedAt)}
              </p>
              <p className="mt-1 text-slate-700">{activeReview.reply.text}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={startEdit}>
              Edit review
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Delete review
            </Button>
          </div>
        </div>
      )}

      {(!activeReview || editing) && !loading && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Rating (1 to 5)
            </label>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Button
                  key={star}
                  type="button"
                  size="sm"
                  variant={rating === star ? "primary" : "outline"}
                  onClick={() => setRating(star)}
                >
                  {star} ★
                </Button>
              ))}
            </div>
          </div>

          <div>
            <Textarea
              label="Review (optional, max 1000 characters)"
              maxLength={1000}
              value={comment}
              error={fieldError}
              placeholder="How was your stay?"
              onChange={(e) => setComment(e.target.value)}
            />
            <p className="mt-1 text-right text-xs text-slate-500">
              {comment.length} / 1000
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={busy}>
              {editing ? "Save changes" : "Submit review"}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" onClick={cancelEdit}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        danger
        title="Delete your review?"
        message="This will remove your rating and review from the hotel's page and recalculate its average rating."
        confirmLabel="Delete review"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </Card>
  );
}
