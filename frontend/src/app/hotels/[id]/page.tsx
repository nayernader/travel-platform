"use client";

import { Suspense, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { HotelPhotos } from "@/components/hotels/hotel-photos";
import { HotelReviews } from "@/components/hotels/hotel-reviews";
import { HotelRoomsPicker } from "@/components/hotels/hotel-rooms-picker";
import {
  Badge,
  ButtonLink,
  Card,
  CardTitle,
  EmptyState,
  LoadingState,
  PageContainer,
  PageHeader,
} from "@/components/ui";
import { useApi } from "@/lib/use-api";
import type { Hotel } from "@/lib/types-hotels";

function HotelDetailsContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const id = typeof params?.id === "string" ? params.id : "";

  // Query parameters passed from search
  const initialCheckIn = searchParams.get("checkIn") ?? "";
  const initialCheckOut = searchParams.get("checkOut") ?? "";
  const guests = Math.max(1, Number(searchParams.get("guests")) || 2);
  const roomsWanted = Math.max(1, Number(searchParams.get("rooms")) || 1);

  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);

  // HTL-02: GET /hotels/:id
  const { data: hotel, errors, loading } = useApi<Hotel>(id ? `/hotels/${id}` : null);

  function handleDatesChange(newIn: string, newOut: string, newGuests: number) {
    setCheckIn(newIn);
    setCheckOut(newOut);
    const qs = new URLSearchParams({
      checkIn: newIn,
      checkOut: newOut,
      guests: String(newGuests),
      rooms: String(roomsWanted),
    }).toString();
    router.replace(`/hotels/${id}?${qs}`, { scroll: false });
  }

  if (loading && !hotel) {
    return (
      <PageContainer>
        <LoadingState label="Loading hotel details..." />
      </PageContainer>
    );
  }

  if (errors || !hotel) {
    return (
      <PageContainer>
        <div className="space-y-4">
          {errors && <FormErrors messages={errors} />}
          <EmptyState
            title="Hotel not found"
            description="The hotel details could not be loaded or the hotel no longer exists."
            action={<ButtonLink href="/hotels">Back to search</ButtonLink>}
          />
        </div>
      </PageContainer>
    );
  }

  const sortedPolicy = [...(hotel.cancellationPolicy ?? [])].sort(
    (a, b) => b.daysBefore - a.daysBefore
  );

  const cleanAddress =
    hotel.address && hotel.address.trim().toLowerCase() !== "string"
      ? hotel.address
      : "";
  const locationDesc = [cleanAddress, hotel.city, hotel.country].filter(Boolean).join(", ");

  const cleanDescription =
    hotel.description && hotel.description.trim().toLowerCase() !== "string"
      ? hotel.description
      : `Welcome to ${hotel.name}. Enjoy comfortable stays, modern amenities, and warm hospitality.`;

  const cleanAmenities = (hotel.amenities ?? []).filter(
    (a) => a && typeof a === "string" && a.trim().toLowerCase() !== "string"
  );

  return (
    <PageContainer>
      <PageHeader
        title={hotel.name}
        description={locationDesc}
        actions={
          <ButtonLink href="/hotels" variant="outline">
            Back to search
          </ButtonLink>
        }
      />

      <div className="space-y-6">
        {/* HTL-02: Photos gallery */}
        <HotelPhotos
          photos={hotel.photos ?? []}
          hotelName={hotel.name}
          city={hotel.city}
          hotelId={hotel._id}
        />

        {/* Hotel info & Overview */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-baseline gap-2">
                <CardTitle>About {hotel.name}</CardTitle>
                {hotel.starClass && hotel.starClass > 0 && (
                  <span className="text-sm font-semibold tracking-wider text-accent-700">
                    {"★".repeat(hotel.starClass)}
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {cleanDescription}
              </p>

              {cleanAmenities.length > 0 && (
                <div className="border-t border-slate-100 pt-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Amenities & Facilities
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {cleanAmenities.map((amenity) => (
                      <Badge key={amenity} tone="neutral">
                        {amenity}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            {/* HTL-02: Times & Cancellation Policy */}
            <Card className="space-y-4">
              <CardTitle>Hotel policies</CardTitle>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-600">Check-in</span>
                  <span className="font-medium text-slate-900">From {hotel.checkInTime}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-600">Check-out</span>
                  <span className="font-medium text-slate-900">Until {hotel.checkOutTime}</span>
                </div>
              </div>

              <div className="pt-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Cancellation Policy
                </h4>
                {sortedPolicy.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {sortedPolicy.map((tier, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="text-brand-600 font-bold">•</span>
                        <span>
                          {tier.daysBefore > 0
                            ? `Cancel up to ${tier.daysBefore} day${tier.daysBefore === 1 ? "" : "s"} before check-in:`
                            : "Same-day cancellation:"}{" "}
                          <strong className="text-brand-800">{tier.refundPercent}% refund</strong>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-600">
                    Free cancellation before check-in date.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* HTL-15: Available rooms with selection */}
        <HotelRoomsPicker
          hotelId={hotel._id}
          checkIn={checkIn}
          checkOut={checkOut}
          guests={guests}
          roomsWanted={roomsWanted}
          onDatesChange={handleDatesChange}
        />

        {/* HTL-24: Guest reviews */}
        <HotelReviews
          hotelId={hotel._id}
          ratingAverage={hotel.ratingAverage}
          ratingCount={hotel.ratingCount}
        />
      </div>
    </PageContainer>
  );
}

export default function HotelDetailsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <HotelDetailsContent />
    </Suspense>
  );
}
