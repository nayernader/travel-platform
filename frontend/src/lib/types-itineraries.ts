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

export interface Day {
  _id: string;
  dayNumber: number;
  date: string; // YYYY-MM-DD, calculated by the backend
  city: string; // city id, e.g. "cairo"
  notes?: string;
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

/** GET /api/itineraries/:id */
export interface Itinerary {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  visibility: Visibility;
  days: Day[];
  groups: CityGroup[];
}