/** Types for the hotel module (Member 4 dashboard, shared with Member 5's guest pages).
 *  Field names come from Swagger (GET /api/reference/cities and /countries). */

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

/** The reference endpoints return a plain array; accept a { items } page too, like AirportSelect does. */
export type ListOrPage<T> = T[] | { items: T[] };

export function listOf<T>(data: ListOrPage<T> | undefined): T[] {
  if (!data) return [];
  return Array.isArray(data) ? data : (data.items ?? []);
}
