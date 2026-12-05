/** Types for the admin console (Member 8). Field names match the backend responses (Swagger). */

import type { BookingStatus, Role, UserStatus } from "./types";

/** One row of GET /admin/accounts (ACC-14). Never contains password data. */
export interface AdminAccount {
  _id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  providerId?: string;
  createdAt: string;
}

export const ROLE_LABELS: Record<Role, string> = {
  user: "Traveller",
  admin: "Admin",
  airline_moderator: "Airline moderator",
  hotel_moderator: "Hotel moderator",
};

export const STATUS_LABELS: Record<UserStatus, string> = {
  active: "Active",
  suspended: "Suspended",
  deactivated: "Deactivated",
};

/** PATCH /admin/accounts/:id/suspend and /reactivate (ACC-15, ACC-16). */
export interface AccountStatusResult {
  id: string;
  status: UserStatus;
}

export type ProviderType = "airline" | "hotel";

/** POST /admin/moderators (ACC-13). */
export interface CreatedModerator {
  id: string;
  name: string;
  email: string;
  role: "airline_moderator" | "hotel_moderator";
  providerId: string;
  providerName: string;
  mustChangePassword: boolean;
}

/** One row of GET /admin/providers (ACC-15). */
export interface AdminProvider {
  _id: string;
  name: string;
  code?: string;
  city?: string;
  country?: string;
  isActive: boolean;
  createdAt?: string;
}

/** PATCH /admin/providers/:type/:id/deactivate and /reactivate (ACC-15). */
export interface ProviderStatusResult {
  id: string;
  type: ProviderType;
  name: string;
  isActive: boolean;
  notifiedModerators: number;
  notifiedTravellers: number;
}

/** One row of GET /admin/bookings (ACC-17). */
export interface AdminBooking {
  type: "flight" | "hotel";
  id: string;
  reference?: string;
  user?: { _id: string; name: string; email: string } | null;
  provider?: string;
  route?: string;
  flights?: string[];
  rooms?: number;
  from?: string;
  to?: string;
  amount?: number;
  currency?: string;
  status: BookingStatus;
  createdAt: string;
}

export type ReportTargetType = "post" | "comment" | "review" | "itinerary";
export type ReportAction = "dismiss" | "hide" | "delete";

/** One row of GET /admin/reports: open reports, oldest first (GEN-10). */
export interface AdminReport {
  _id: string;
  reporter?: { _id: string; name: string; email: string } | null;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  status: "OPEN" | "DISMISSED" | "HIDDEN" | "DELETED";
  createdAt: string;
}

/** GET /admin/content/:type/:id: any content, hidden or not, with its open reports (GEN-10). */
export interface AdminContent {
  type: ReportTargetType;
  content: Record<string, unknown> & {
    _id: string;
    hidden?: boolean;
    author?: { name?: string; email?: string } | null;
    user?: { name?: string; email?: string } | null;
  };
  openReports: AdminReport[];
}
