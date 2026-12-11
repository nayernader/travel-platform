/** Types for the hotel module (Member 4 dashboard, shared with Member 5's guest pages).
 *  Field names come from Swagger (GET /api/reference/cities, /countries, and /hotels/:id). */

import type { BookingStatus } from "./types";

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

/* ---------- Hotel search (HTL-11, HTL-12) ---------- */

export interface HotelSearchResultItem {
  hotel: Hotel;
  fromPrice: number;
  nights: number;
  freeRooms: number;
}

export interface HotelSearchResponse {
  items: HotelSearchResultItem[];
  total: number;
  page: number;
  pageSize: number;
  message?: string;
}

/** The URL is the single source of truth (GEN-14). */
export interface HotelQuery {
  city: string;
  country: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  min: string;
  max: string;
  minRating: string;
  sort: "price" | "rating";
  page: number;
}

export function parseHotelQuery(p: URLSearchParams): HotelQuery {
  const n = (k: string, d: number) => {
    const v = Number(p.get(k));
    return Number.isFinite(v) && p.get(k) !== null ? v : d;
  };
  return {
    city: p.get("city") ?? "",
    country: p.get("country") ?? "",
    checkIn: p.get("checkIn") ?? "",
    checkOut: p.get("checkOut") ?? "",
    // the home booking bar sends ?guests=2
    guests: n("guests", 2),
    // HTL-11 default 1 room
    rooms: n("rooms", 1),
    min: p.get("min") ?? p.get("minPrice") ?? "",
    max: p.get("max") ?? p.get("maxPrice") ?? "",
    minRating: p.get("minRating") ?? "",
    sort: (p.get("sort") ?? p.get("sortBy")) === "rating" ? "rating" : "price",
    page: n("page", 1),
  };
}

export function toHotelSearchString(q: Partial<HotelQuery>): string {
  const s = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => {
    if (v !== "" && v !== undefined && v !== null && !(k === "page" && v === 1)) {
      s.set(k, String(v));
    }
  });
  return s.toString();
}

/** Maps the URL query to backend SearchHotelsDto. */
export function toHotelApiParams(q: HotelQuery): Record<string, string | number> {
  const p: Record<string, string | number> = {
    checkIn: q.checkIn,
    checkOut: q.checkOut,
    guests: q.guests,
    rooms: q.rooms,
    sortBy: q.sort,
    page: q.page,
  };
  if (q.city) {
    p.city = q.city;
  } else if (q.country) {
    p.country = q.country;
  }
  if (q.min) p.minPrice = Number(q.min);
  if (q.max) p.maxPrice = Number(q.max);
  if (q.minRating) p.minRating = Number(q.minRating);
  return p;
}

/* ---------- Hotel details, rooms and reviews (HTL-02, HTL-15, HTL-24) ---------- */

/** HTL-15: GET /hotels/:id/rooms/available */
export interface AvailableRoom {
  roomId: string;
  roomNumber: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  nights: number;
  totalStayPrice: number;
}

/** HTL-24 / HTL-26: review reply from the hotel moderator */
export interface HotelReviewReply {
  text: string;
  by?: string;
  repliedAt: string;
}

/** HTL-24: review item */
export interface HotelReview {
  _id: string;
  user: { _id: string; name: string };
  hotel: string;
  booking: string;
  rating: number;
  comment?: string;
  reply?: HotelReviewReply;
  createdAt: string;
}

/** HTL-24: GET /hotels/:id/reviews response */
export interface HotelReviewsResponse {
  ratingAverage: number;
  ratingCount: number;
  items: HotelReview[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/* ---------- Hotel booking & hold (HTL-16, HTL-18) ---------- */

export interface RoomGuestsPayload {
  roomId: string;
  adults: number;
  childAges: number[];
}

export interface CreateHotelBookingPayload {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  rooms: RoomGuestsPayload[];
}

export interface HotelBookingRoomLine {
  room: string;
  pricePerNight: number;
  adults: number;
  childAges: number[];
}

export interface HotelBookingHoldResponse {
  _id: string;
  user: string;
  hotel: string;
  rooms: HotelBookingRoomLine[];
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  status: BookingStatus;
  holdExpiresAt: string;
}

/* ---------- My hotel reservations, cancel, review (HTL-17, HTL-20, HTL-21, HTL-23) ---------- */

export type HotelBookingGroup = "upcoming" | "past" | "cancelled";

export const HOTEL_BOOKING_GROUPS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export interface HotelBookingSummaryHotel {
  _id: string;
  name: string;
  city: string;
  country: string;
  address?: string;
  checkInTime?: string;
  checkOutTime?: string;
}

export interface HotelBookingDetail {
  _id: string;
  user: string;
  hotel: HotelBookingSummaryHotel;
  rooms: HotelBookingRoomLine[];
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  currency?: string;
  status: BookingStatus;
  reference?: string;
  holdExpiresAt?: string;
  cancelledBy?: string;
  refundPercent?: number;
  cancelledAt?: string;
  createdAt: string;
}

export interface HotelCancelPreview {
  booking: HotelBookingDetail;
  daysBeforeCheckIn: number;
  refundPercent: number;
  refundAmount: number;
}

export interface HotelCancelResult {
  id: string;
  status: BookingStatus;
  refundPercent: number;
  refundAmount: number;
}




