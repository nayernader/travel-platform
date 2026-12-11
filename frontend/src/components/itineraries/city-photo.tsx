"use client";

import { Photo } from "@/components/photo";
import { findDestination } from "@/lib/destinations";
import { MEDIA } from "@/lib/media";

/**
 * Photo of a city for itinerary cards and headers. Fills its parent (the parent needs `relative`).
 * Cities without a photo get a soft green and gold gradient instead.
 */
export function CityPhoto({ cityId, priority, className }: { cityId?: string; priority?: boolean; className?: string }) {
  const place = cityId ? findDestination(cityId) : undefined;
  if (!place) return <div className="absolute inset-0 bg-gradient-to-br from-brand-300 via-accent-100 to-accent-300" />;
  return <Photo src={MEDIA.city(place.cityId)} alt={place.city} gradient={place.gradient} priority={priority} className={className} />;
}