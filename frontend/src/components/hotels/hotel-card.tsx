"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, Card } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { MEDIA } from "@/lib/media";
import type { HotelQuery, HotelSearchResultItem } from "@/lib/types-hotels";

export function HotelCard({
  item,
  query,
}: {
  item: HotelSearchResultItem;
  query: HotelQuery;
}) {
  const { hotel, fromPrice, nights, freeRooms } = item;

  const rawPhoto = hotel.photos?.find(
    (p) => typeof p === "string" && p.trim().length > 0
  )?.trim();
  const normalizedPhoto = rawPhoto
    ? rawPhoto.startsWith("http") || rawPhoto.startsWith("/")
      ? rawPhoto
      : `/${rawPhoto}`
    : null;

  const citySlug = hotel.city?.toLowerCase().replace(/\s+/g, "_");
  const cityPhoto = citySlug ? MEDIA.city(citySlug) : MEDIA.stay;
  const initialSrc = normalizedPhoto || cityPhoto;

  const [currentSrc, setCurrentSrc] = useState<string>(initialSrc);
  const [hasError, setHasError] = useState(false);

  function handleImageError() {
    if (normalizedPhoto && currentSrc === normalizedPhoto) {
      // Hotel upload photo failed, fallback to city destination photo
      setCurrentSrc(cityPhoto);
    } else if (currentSrc === cityPhoto && cityPhoto !== MEDIA.stay) {
      // City photo failed, fallback to default stay photo
      setCurrentSrc(MEDIA.stay);
    } else {
      // All image sources failed, show styled placeholder
      setHasError(true);
    }
  }

  const cleanAddress =
    hotel.address && hotel.address.trim().toLowerCase() !== "string"
      ? hotel.address
      : "";
  const locationDesc = [cleanAddress, hotel.city, hotel.country].filter(Boolean).join(", ");

  const cleanAmenities = (hotel.amenities ?? []).filter(
    (a) => a && typeof a === "string" && a.trim().toLowerCase() !== "string"
  );

  const params = new URLSearchParams();
  if (query.checkIn) params.set("checkIn", query.checkIn);
  if (query.checkOut) params.set("checkOut", query.checkOut);
  if (query.guests) params.set("guests", String(query.guests));
  if (query.rooms) params.set("rooms", String(query.rooms));
  const qs = params.toString();
  const detailsHref = `/hotels/${hotel._id}${qs ? `?${qs}` : ""}`;

  return (
      <Card className="cursor-hotel p-0 overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div className="relative h-48 w-full shrink-0 overflow-hidden bg-stone-100 sm:h-auto sm:min-h-50 sm:w-56">
          {!hasError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentSrc}
              alt=""
              onError={handleImageError}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-stone-100 p-4 text-stone-400">
              <span className="font-display text-4xl font-semibold text-stone-300">
                {hotel.name.charAt(0)}
              </span>
              <span className="mt-1 text-[11px] font-medium uppercase tracking-wider text-stone-400">
                {hotel.city}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-5 gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="font-display text-xl font-semibold text-night-900">
                {hotel.name}
              </h3>
              {hotel.starClass && hotel.starClass > 0 && (
                <span className="text-xs font-semibold tracking-wider text-accent-700">
                  {"★".repeat(hotel.starClass)}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-600">
              {locationDesc}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {hotel.ratingCount > 0 ? (
                <>
                  <Badge tone="brand">★ {hotel.ratingAverage.toFixed(1)}</Badge>
                  <span className="text-xs text-slate-500">
                    ({hotel.ratingCount} {hotel.ratingCount === 1 ? "review" : "reviews"})
                  </span>
                </>
              ) : (
                <span className="text-xs italic text-slate-500">Unrated</span>
              )}
              <span className="text-slate-300">·</span>
              <span className="text-xs font-medium text-slate-700">
                {freeRooms} {freeRooms === 1 ? "room" : "rooms"} free
              </span>
            </div>

            {cleanAmenities.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {cleanAmenities.slice(0, 4).map((a) => (
                  <Badge key={a} tone="neutral">
                    {a}
                  </Badge>
                ))}
                {cleanAmenities.length > 4 && (
                  <span className="self-center text-xs text-slate-500">
                    +{cleanAmenities.length - 4} more
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
            <div>
              <p className="text-xs text-slate-500">Cheapest qualifying price</p>
              <p className="text-2xl font-bold text-brand-700">
                {formatMoney(fromPrice)}
                <span className="text-xs font-normal text-slate-500"> / night</span>
              </p>
              {nights > 1 && (
                <p className="text-xs text-slate-500">
                  {formatMoney(fromPrice * nights)} total for {nights} nights
                </p>
              )}
            </div>

            <Link href={detailsHref}>
              <Button type="button">View rooms</Button>
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
