"use client";

import Link from "next/link";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { RequireAuth } from "@/components/require-auth";
import { Badge, Button, ButtonLink, Card, ConfirmDialog, EmptyState, LoadingState, PageContainer, PageHeader, Pagination } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { MEDIA } from "@/lib/media";
import type { Page } from "@/lib/types";
import type { FavouriteEntry, FavouriteType } from "@/lib/types-favourites";
import { useApi } from "@/lib/use-api";

const FILTERS: { value: FavouriteType | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "hotel", label: "Hotels" },
  { value: "itinerary", label: "Itineraries" },
];

function linkOf(f: FavouriteEntry) {
  return f.type === "hotel" ? `/hotels/${f.id}` : `/explore/${f.id}`;
}

function FavouriteCard({ f, onRemove }: { f: FavouriteEntry; onRemove: () => void }) {
  const hotel = f.type === "hotel" && f.item && "name" in f.item ? f.item : null;
  const trip = f.type === "itinerary" && f.item && "title" in f.item ? f.item : null;
  const photo = hotel?.photo || (hotel ? MEDIA.city(hotel.city) : MEDIA.tile("explore"));

  return (
    <Card className="flex flex-col overflow-hidden p-0">
      <div className="relative h-40 bg-stone-200">
        {f.available && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-full w-full object-cover"
                        onError={(e) => {
              const img = e.currentTarget;
              // A broken hotel photo falls back to the city picture (like the hotel page), then to nothing
              if (hotel && !img.dataset.fallback) {
                img.dataset.fallback = "1";
                img.src = MEDIA.city(hotel.city);
              } else {
                img.style.visibility = "hidden";
              }
            }} />
        )}
        <div className="absolute left-3 top-3">
          <Badge tone={f.type === "hotel" ? "brand" : "info"}>{f.type === "hotel" ? "Hotel" : "Itinerary"}</Badge>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {!f.available ? (
          <>
            <h2 className="text-xl text-slate-500">No longer available</h2>
            <p className="mt-1 text-sm text-slate-500">
              {f.type === "hotel" ? "This hotel was deactivated." : "This itinerary is now private, hidden or removed."}
            </p>
          </>
        ) : hotel ? (
          <>
            <Link href={linkOf(f)}><h2 className="text-xl hover:text-brand-700">{hotel.name}</h2></Link>
            <p className="mt-1 text-sm capitalize text-slate-600">
              {hotel.city.replace(/_/g, " ")}
              {hotel.starClass ? ` · ${"★".repeat(hotel.starClass)}` : ""}
              {hotel.ratingAverage ? ` · ${hotel.ratingAverage.toFixed(1)} / 5` : ""}
            </p>
          </>
        ) : trip ? (
          <>
            <Link href={linkOf(f)}><h2 className="text-xl hover:text-brand-700">{trip.title}</h2></Link>
            <p className="mt-1 text-sm text-slate-600">
              {trip.days} day(s) · from {formatDate(trip.startDate)}{trip.author ? ` · by ${trip.author}` : ""}
            </p>
          </>
        ) : null}
        <p className="mt-2 text-xs text-slate-500">Saved {formatDate(f.savedAt)}</p>
        <div className="mt-auto flex gap-2 pt-4">
          {f.available && <ButtonLink href={linkOf(f)} size="sm" variant="outline">Open</ButtonLink>}
          <Button size="sm" variant="ghost" onClick={onRemove}>Remove</Button>
        </div>
      </div>
    </Card>
  );
}

/** BON-02: my saved hotels and public itineraries, newest first, 10 per page. */
function FavouritesList() {
  const [type, setType] = useState<FavouriteType | "">("");
  const [page, setPage] = useState(1);
  const { data, errors, loading, reload } = useApi<Page<FavouriteEntry>>("/favourites", { type: type || undefined, page });
  const [removing, setRemoving] = useState<FavouriteEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionErrors, setActionErrors] = useState<string[]>([]);

  async function remove() {
    if (!removing) return;
    setBusy(true);
    setActionErrors([]);
    try {
      await api.delete(`/favourites/${removing.type}/${removing.id}`);
      setRemoving(null);
      // Removing the last item of a page goes back one page
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      setRemoving(null);
      setActionErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button key={f.label} size="sm" variant={type === f.value ? "primary" : "outline"}
            onClick={() => { setType(f.value); setPage(1); }}>
            {f.label}
          </Button>
        ))}
      </div>
      <FormErrors messages={actionErrors} />
      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && !data.items.length && (
        <EmptyState
          title={type === "hotel" ? "No saved hotels" : type === "itinerary" ? "No saved itineraries" : "No favourites yet"}
          description="Tap the heart on a hotel or a public itinerary to save it here."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink href="/hotels">Find a hotel</ButtonLink>
              <ButtonLink href="/explore" variant="outline">Explore trips</ButtonLink>
            </div>
          }
        />
      )}
      {data && data.items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((f) => <FavouriteCard key={`${f.type}-${f.id}`} f={f} onRemove={() => setRemoving(f)} />)}
        </div>
      )}
      {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}
      <ConfirmDialog open={!!removing} danger loading={busy} confirmLabel="Remove"
        title="Remove from favourites?" message="You can save it again at any time."
        onConfirm={remove} onCancel={() => setRemoving(null)} />
    </>
  );
}

export default function FavouritesPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PageContainer>
        <PageHeader title="Favourites" description="Hotels and public itineraries you saved" />
        <FavouritesList />
      </PageContainer>
    </RequireAuth>
  );
}
