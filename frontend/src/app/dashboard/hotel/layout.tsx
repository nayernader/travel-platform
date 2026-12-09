"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { RequireAuth } from "@/components/require-auth";

const HOTEL_ITEMS = [
  { href: "/dashboard/hotel", label: "Reservations" }, // HTL-22
  { href: "/dashboard/hotel/rooms", label: "Rooms" }, // HTL-03, HTL-05, HTL-06
  { href: "/dashboard/hotel/calendar", label: "Room status" }, // HTL-04, HTL-06 blocks, HTL-08
  { href: "/dashboard/hotel/reviews", label: "Reviews" }, // HTL-24 list, HTL-26 reply (bonus)
  { href: "/dashboard/hotel/profile", label: "Hotel profile" }, // HTL-01 (+ photos)
  { href: "/dashboard/hotel/policies", label: "Policies" }, // HTL-09 times, HTL-10 tiers
];

export default function HotelLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth roles={["hotel_moderator"]}>
      <DashboardShell title="Hotel dashboard" items={HOTEL_ITEMS}>
        {children}
      </DashboardShell>
    </RequireAuth>
  );
}
