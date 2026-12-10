/** GEN-01: one in-app notification, as GET /api/notifications returns it. */
export interface AppNotification {
  _id: string;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
  data?: Record<string, unknown>;
}

/**
 * Where a notification leads: its booking, hotel, post, itinerary, dashboard or profile.
 * The backend stores the ids in `data`; null when there is nothing to open.
 */
export function notificationLink(n: AppNotification): { href: string; label: string } | null {
  const d = n.data ?? {};
  const str = (key: string) => (typeof d[key] === "string" ? (d[key] as string) : undefined);

  switch (n.type) {
    case "REVIEW_REPLIED": {
      const hotelId = str("hotelId");
      return hotelId ? { href: `/hotels/${hotelId}`, label: "See reply" } : null;
    }
    case "CONTENT_MODERATED": {
      const id = str("targetId");
      if (!id) return null;
      if (str("targetType") === "post") return { href: `/blog/${id}`, label: "View post" };
      if (str("targetType") === "itinerary") return { href: `/itineraries/${id}`, label: "View itinerary" };
      return null;
    }
    case "ACCOUNT_SUSPENDED":
    case "ACCOUNT_REACTIVATED":
    case "PASSWORD_RESET":
      return { href: "/profile", label: "Open profile" };
    case "PROVIDER_STATUS_CHANGED":
      return str("providerType") === "airline"
        ? { href: "/dashboard/airline", label: "Open dashboard" }
        : { href: "/dashboard/hotel", label: "Open dashboard" };
  }

  const bookingId = str("bookingId");
  if (!bookingId) return null;
  const reference = str("reference") ?? "";
  // Flight references start with FB-, hotel ones with HB-; older messages only say "flight" or "hotel"
  if (reference.startsWith("HB-") || /hotel/i.test(n.message)) return { href: `/bookings/hotels/${bookingId}`, label: "View booking" };
  if (reference.startsWith("FB-") || n.type.startsWith("FLIGHT_") || /flight/i.test(n.message))
    return { href: `/bookings/flights/${bookingId}`, label: "View booking" };
  return { href: "/bookings", label: "View bookings" }; // e.g. a refund update, which doesn't say which kind
}

/** Sent on window when notifications were read, so the bell updates its count at once. */
export const NOTIFICATIONS_CHANGED = "notifications:changed";

export function notificationsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
}
