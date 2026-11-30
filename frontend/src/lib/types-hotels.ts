/** Types for the hotel module (Member 4 dashboard, shared with Member 5's guest pages).
 *  Field names come from Swagger (GET /api/reference/cities, /countries, and /hotels/:id). */

export interface Country {
  _id: string; // ISO code, e.g. "EG"
  name: string;
  currency: string; // e.g. "EGP"
}

export interface City {
  _id: string; // e.g. "cairo"
  name: string;
  countryCode: string; // e.g. "EG"
}

export interface HotelCancellationTier {
  daysBefore: number;
  refundPercent: number;
}

export interface Hotel {
  _id: string;
  name: string;
  address: string;
  city: string; // reference-data id, e.g. "cairo"
  country: string; // reference-data id, e.g. "EG"
  description?: string;
  photos: string[];
  starClass?: number;
  amenities: string[];
  checkInTime: string; // e.g. "14:00"
  checkOutTime: string; // e.g. "12:00"
  cancellationPolicy: HotelCancellationTier[];
  ratingAverage: number;
  ratingCount: number;
  isActive: boolean;
}

/** The reference endpoints return a plain array; accept a { items } page too, like AirportSelect does. */
export type ListOrPage<T> = T[] | { items: T[] };

export function listOf<T>(data: ListOrPage<T> | undefined): T[] {
  if (!data) return [];
  return Array.isArray(data) ? data : (data.items ?? []);
}

export interface DateRange {
  start: string; // ISO date, end is exclusive (the check-out day)
  end: string;
}

export interface Room {
  _id: string;
  hotel: string;
  roomNumber: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  isActive: boolean;
  availableRanges: DateRange[];
  blockedRanges: DateRange[];
}

/** HTL-08: GET /hotels/:hotelId/availability?from=&to= (one row per room). */
export interface RoomStatus {
  roomId: string;
  roomNumber: string;
  status: "AVAILABLE" | "BOOKED" | "BLOCKED";
  reservations: { reference: string; status: string }[];
}

/** HTL-22: one row of GET /hotels/:id/reservations. */
export interface HotelReservation {
  reference: string;
  guest?: { _id?: string; name: string; email?: string } | null;
  checkIn: string;
  checkOut: string;
  status: "PENDING_PAYMENT" | "CONFIRMED" | "COMPLETED" | "EXPIRED" | "CANCELLED";
  rooms: number; // number of rooms in the reservation
}
