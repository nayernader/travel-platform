/** Types for the itinerary module (Member 7). Field names match the backend. */

export type Visibility = "PRIVATE" | "PUBLIC";

/** One row of GET /api/itineraries. Here `days` is a count. */
export interface ItinerarySummary {
  _id: string;
  title: string;
  countries: string[]; // country codes, e.g. "EG"
  startDate: string;
  days: number;
  visibility: Visibility;
}

export interface ActivityImage {
  _id: string;
  url: string;
}

export interface Activity {
  _id: string;
  name: string;
  description?: string;
  time?: string | null; // HH:mm
  cost?: number | null;
  costCurrency: string;
  images: ActivityImage[];
}
export type BudgetCategory = "food" | "accommodation" | "transport" | "activities";

export interface BudgetEntry {
  _id: string;
  category: BudgetCategory;
  amount: number;
  currency: string;
  note?: string;
}

export interface TransportCost {
  _id: string;
  mode: string;
  fromCity: string;
  toCity: string;
  amount: number;
  currency: string;
}

/** GET /api/itineraries/:id/budget-summary (ITN-14, ITN-18) */
export interface BudgetSummaryData {
  currency: string;
  rateDate: string | null;
  total: number;
  byCategory: Record<string, number>;
  byDay: { dayId: string; dayNumber: number; city: string; total: number }[];
  byGroup: { fromDay: number; subtotal: number }[];
}

export interface Day {
  _id: string;
  dayNumber: number;
  date: string; // YYYY-MM-DD, calculated by the backend
  city: string; // city id, e.g. "cairo"
  notes?: string;
  activities: Activity[];
  budgetEntries: BudgetEntry[];
  transports: TransportCost[];
}

/** Consecutive days in the same city (ITN-09). */
export interface CityGroup {
  city: string;
  fromDay: number;
  toDay: number;
  dayCount: number;
  startDate: string;
  endDate: string;
}

export type BookingType = "flight" | "hotel";

/** ITN-27: a booking linked to the whole itinerary. booking is the booking id. */
export interface AttachedBooking {
  type: BookingType;
  booking: string;
}

/** GET /api/itineraries/:id */
export interface Itinerary {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  visibility: Visibility;
  originalAuthor?: string; // user id, set on clones (ITN-21)
  days: Day[];
  groups: CityGroup[];
  attachedBookings?: AttachedBooking[];
}

/** One row of GET /api/itineraries/public/search */
export interface PublicItinerarySummary {
  _id: string;
  title: string;
  countries: string[];
  cities: string[];
  days: number;
  author: { _id: string; name: string };
}
/** GET /api/itineraries/public/:id */
export interface PublicItinerary {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  days: Day[];
  groups: CityGroup[];
  author: { _id: string; name: string };
  originalAuthor: { _id: string; name: string } | null;
}