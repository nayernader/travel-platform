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

/** GET /api/itineraries/:id. Days are typed in the next branch. */
export interface Itinerary {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  visibility: Visibility;
}