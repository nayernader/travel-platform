"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import {
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { formatDate } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { HotelReservation } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

// The layout (layout.tsx) already provides the login check and the dashboard frame.
/** HTL-22: reservations of my hotel (guest, dates, rooms, status), 10 per page. */
export default function HotelReservationsPage() {
  const { user } = useAuth();
  const hotelId = user?.providerId;
  if (!hotelId) {
    return (
      <EmptyState
        title="No hotel assigned"
        description="Ask an administrator to link your account to a hotel."
      />
    );
  }
  return <Reservations hotelId={String(hotelId)} />;
}

function Reservations({ hotelId }: { hotelId: string }) {
  const [page, setPage] = useState(1);
  const { data, errors, loading } = useApi<Page<HotelReservation>>(`/hotels/${hotelId}/reservations`, { page });

  return (
    <>
      <PageHeader title="Reservations" description="Guests who booked rooms in your hotel" />
      {loading && !data && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && data.items.length === 0 && (
        <EmptyState
          title="No reservations yet"
          description="When guests book your rooms, their reservations appear here. Make sure your rooms have bookable date ranges."
        />
      )}
      {data && data.items.length > 0 && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Reference</th>
                  <th className="py-2 pr-4 font-medium">Guest</th>
                  <th className="py-2 pr-4 font-medium">Check-in</th>
                  <th className="py-2 pr-4 font-medium">Check-out</th>
                  <th className="py-2 pr-4 font-medium">Rooms</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.items.map((r) => (
                  <tr key={r.reference}>
                    <td className="py-2 pr-4 font-medium text-slate-900">{r.reference}</td>
                    <td className="py-2 pr-4">
                      {r.guest?.name ?? "-"}
                      {r.guest?.email && <span className="block text-xs text-slate-500">{r.guest.email}</span>}
                    </td>
                    <td className="py-2 pr-4">{formatDate(r.checkIn)}</td>
                    <td className="py-2 pr-4">{formatDate(r.checkOut)}</td>
                    <td className="py-2 pr-4">{r.rooms}</td>
                    <td className="py-2">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} total={data.total} onPageChange={setPage} />
        </Card>
      )}
    </>
  );
}
