"use client";

import { useState } from "react";
import { FavouriteButton } from "@/components/favourite-button";
import { MEDIA } from "@/lib/media";

export function HotelPhotos({
  photos,
  hotelName,
  city,
  hotelId,
}: {
  photos: string[];
  hotelName: string;
  city: string;
  /** Shows the BON-02 heart on the photo when given */
  hotelId?: string;
}) {
  const citySlug = city?.toLowerCase().replace(/\s+/g, "_");
  const fallback = citySlug ? MEDIA.city(citySlug) : MEDIA.stay;

  // Filter out any empty photo strings
  const validPhotos = photos.filter((p) => typeof p === "string" && p.trim().length > 0);
  const initialPhotos = validPhotos.length > 0 ? validPhotos : [fallback];

  const [activePhoto, setActivePhoto] = useState(initialPhotos[0]);
  const [failedMap, setFailedMap] = useState<Record<string, boolean>>({});

  function handlePhotoError(failedSrc: string) {
    setFailedMap((prev) => ({ ...prev, [failedSrc]: true }));
    if (activePhoto === failedSrc) {
      if (failedSrc !== fallback) {
        setActivePhoto(fallback);
      } else if (fallback !== MEDIA.stay) {
        setActivePhoto(MEDIA.stay);
      }
    }
  }

  return (
    <div className="space-y-3">
      <div className="relative h-64 w-full overflow-hidden rounded-xl bg-stone-100 sm:h-96">
        {!failedMap[activePhoto] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activePhoto}
            alt=""
            onError={() => handlePhotoError(activePhoto)}
            className="h-full w-full object-cover transition duration-300"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-stone-100 text-stone-400">
            <span className="font-display text-5xl font-semibold text-stone-300">
              {hotelName.charAt(0)}
            </span>
            <span className="mt-2 text-xs uppercase tracking-widest text-stone-400">
              {city}
            </span>
          </div>
        )}

        {/* BON-02: save this hotel (Member 1) */}
        {hotelId && (
          <div className="absolute right-4 top-4">
            <FavouriteButton type="hotel" id={hotelId} variant="overlay" />
          </div>
        )}
      </div>

      {initialPhotos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {initialPhotos.map((photo, i) => (
            <button
              key={`${photo}-${i}`}
              type="button"
              onClick={() => setActivePhoto(photo)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 transition ${
                activePhoto === photo
                  ? "border-brand-600 ring-2 ring-brand-300 ring-offset-1"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              {!failedMap[photo] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo}
                  alt=""
                  onError={() => handlePhotoError(photo)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-stone-100 text-xs text-stone-400">
                  {i + 1}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
