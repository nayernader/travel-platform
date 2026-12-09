/** BON-02: what can be saved to favourites (same values as the backend's FavouriteType). */
export type FavouriteType = "hotel" | "itinerary";

/** One row of GET /api/favourites. `item` is null when the hotel or itinerary is no longer available. */
export interface FavouriteEntry {
  type: FavouriteType;
  id: string;
  savedAt: string;
  available: boolean;
  item:
    | { name: string; city: string; country: string; starClass?: number; ratingAverage?: number; photo?: string }
    | { title: string; countries: string[]; startDate: string; days: number; author?: string }
    | null;
}

/** BON-01: one row of GET /api/admin/analytics/bookings. */
export interface ProviderStats {
  type: "airline" | "hotel";
  providerId: string;
  name: string;
  bookings: number;
  paidBookings: number;
  cancelledBookings: number;
  revenue: number;
}

export interface AnalyticsResult {
  period: { from: string; to: string };
  currency: string;
  totals: { providers: number; bookings: number; paidBookings: number; cancelledBookings: number; revenue: number };
  items: ProviderStats[];
  total: number;
  page: number;
  limit: number;
}
