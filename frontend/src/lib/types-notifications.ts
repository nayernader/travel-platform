/** GEN-01: one in-app notification, as GET /api/notifications returns it. */
export interface AppNotification {
  _id: string;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
  data?: Record<string, unknown>;
}

/** Sent on window when notifications were read, so the bell updates its count at once. */
export const NOTIFICATIONS_CHANGED = "notifications:changed";

export function notificationsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
}
