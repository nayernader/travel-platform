"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
  Select,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { DateRange, Room, RoomStatus } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

const isoDay = (offsetDays = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};
const dayOf = (iso: string) => iso.slice(0, 10);

export default function HotelCalendarPage() {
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
  return <CalendarLoader hotelId={String(hotelId)} />;
}

function CalendarLoader({ hotelId }: { hotelId: string }) {
  const { data, errors, loading } = useApi<Room[]>(`/hotels/${hotelId}/rooms`);
  if (loading) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  return (
    <>
      <PageHeader
        title="Room status and availability"
        description="See each room's status for a date range, set when rooms can be booked, and block dates"
      />
      <div className="space-y-6">
        <StatusView hotelId={hotelId} />
        {(data ?? []).length === 0 ? (
          <EmptyState title="No rooms yet" description="Add a room first, then set its availability here." />
        ) : (
          <RoomRanges hotelId={hotelId} initialRooms={data ?? []} />
        )}
      </div>
    </>
  );
}

/** HTL-08: status of every room for a chosen date range: Available, Booked (with reference) or Blocked. */
function StatusView({ hotelId }: { hotelId: string }) {
  const [from, setFrom] = useState(() => isoDay(0));
  const [to, setTo] = useState(() => isoDay(7));
  const [rows, setRows] = useState<RoomStatus[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function load(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      setRows(await api.get<RoomStatus[]>(`/hotels/${hotelId}/availability`, { from, to }));
    } catch (err) {
      setRows(null);
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle>Room status</CardTitle>
      <form onSubmit={load} className="mt-4 flex flex-wrap items-end gap-4">
        <Input label="From" type="date" required value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input
          label="To (check-out day)"
          type="date"
          required
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <Button type="submit" loading={busy}>
          Show status
        </Button>
      </form>
      <div className="mt-4 space-y-4">
        <FormErrors messages={errors} />
        <p className="flex flex-wrap gap-2 text-xs text-slate-600">
          <Badge tone="success">Available</Badge>
          <Badge tone="warning">Booked</Badge>
          <Badge tone="neutral">Blocked</Badge>
        </p>
        {rows && rows.length === 0 && (
          <EmptyState title="No rooms yet" description="Add a room to see its status here." />
        )}
        {rows && rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Room</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">Reservation reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((r) => (
                  <tr key={r.roomId}>
                    <td className="py-2 pr-4 font-medium text-slate-900">{r.roomNumber}</td>
                    <td className="py-2 pr-4">
                      <Badge tone={r.status === "AVAILABLE" ? "success" : r.status === "BOOKED" ? "warning" : "neutral"}>
                        {r.status === "AVAILABLE" ? "Available" : r.status === "BOOKED" ? "Booked" : "Blocked"}
                      </Badge>
                    </td>
                    <td className="py-2">
                      {r.reservations.length ? r.reservations.map((x) => x.reference).join(", ") : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!rows && errors.length === 0 && (
          <p className="text-sm text-slate-600">Choose dates and click Show status.</p>
        )}
      </div>
    </Card>
  );
}

/** HTL-04, HTL-05, HTL-06: bookable ranges (add, edit, remove) and blocked ranges of one room. */
function RoomRanges({ hotelId, initialRooms }: { hotelId: string; initialRooms: Room[] }) {
  const [rooms, setRooms] = useState(initialRooms);
  const [roomId, setRoomId] = useState(initialRooms[0]._id);
  const room = rooms.find((r) => r._id === roomId) ?? rooms[0];

  function replaceRoom(updated: Room) {
    setRooms((list) => list.map((r) => (r._id === updated._id ? updated : r)));
  }

  return (
    <Card>
      <CardTitle>Availability of a room</CardTitle>
      <div className="mt-4 space-y-6">
        <Select label="Room" value={room._id} onChange={(e) => setRoomId(e.target.value)}>
          {rooms.map((r) => (
            <option key={r._id} value={r._id}>
              Room {r.roomNumber} ({r.type}){r.isActive ? "" : " - inactive"}
            </option>
          ))}
        </Select>
        {/* key: switching room starts the forms fresh */}
        <AvailableRanges key={`a-${room._id}`} hotelId={hotelId} room={room} onSaved={replaceRoom} />
        <BlockedRanges key={`b-${room._id}`} hotelId={hotelId} room={room} onSaved={replaceRoom} />
      </div>
    </Card>
  );
}

function RangeAdder({
  kind,
  hotelId,
  room,
  onSaved,
  label,
}: {
  kind: "AVAILABLE" | "BLOCKED";
  hotelId: string;
  room: Room;
  onSaved: (r: Room) => void;
  label: string;
}) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      const updated = await api.post<Room>(`/hotels/${hotelId}/rooms/${room._id}/availability`, {
        start,
        end,
        kind,
      });
      onSaved(updated);
      setSaved(true);
      setStart("");
      setEnd("");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <FormErrors messages={errors} />
      {saved && <Alert tone="success">{kind === "AVAILABLE" ? "Bookable range added." : "Dates blocked."}</Alert>}
      <div className="flex flex-wrap items-end gap-4">
        <Input label="First night" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        <Input label="Check-out day" type="date" required value={end} onChange={(e) => setEnd(e.target.value)} />
        <Button type="submit" loading={busy} variant={kind === "BLOCKED" ? "outline" : "primary"}>
          {label}
        </Button>
      </div>
    </form>
  );
}

function AvailableRanges({ hotelId, room, onSaved }: { hotelId: string; room: Room; onSaved: (r: Room) => void }) {
  const [rows, setRows] = useState<DateRange[]>(
    room.availableRanges.map((r) => ({ start: dayOf(r.start), end: dayOf(r.end) })),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function update(i: number, field: keyof DateRange, value: string) {
    setSaved(false);
    setRows(rows.map((r, j) => (j === i ? { ...r, [field]: value } : r)));
  }

  /** HTL-05: replaces the whole list; the backend refuses to remove dates that have reservations. */
  async function save() {
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      const updated = await api.patch<Room>(`/hotels/${hotelId}/rooms/${room._id}/availability`, {
        availableRanges: rows,
      });
      onSaved(updated);
      setSaved(true);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold text-slate-900">Bookable ranges</h3>
      <p className="text-sm text-slate-600">
        Guests can only book the room inside these ranges. Ranges must not overlap, and dates with reservations cannot be removed.
      </p>
      <FormErrors messages={errors} />
      {saved && <Alert tone="success">Availability saved.</Alert>}
      {rows.length === 0 && (
        <p className="text-sm text-slate-600">No bookable ranges yet: the room cannot be booked. Add one below.</p>
      )}
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Input label="First night" type="date" value={r.start} onChange={(e) => update(i, "start", e.target.value)} />
          <Input label="Check-out day" type="date" value={r.end} onChange={(e) => update(i, "end", e.target.value)} />
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSaved(false);
              setRows(rows.filter((_, j) => j !== i));
            }}
          >
            Remove
          </Button>
        </div>
      ))}
      <Button type="button" loading={busy} onClick={save}>
        Save ranges
      </Button>
      <div className="border-t border-slate-200 pt-4">
        <p className="mb-2 text-sm font-medium text-slate-700">Add a bookable range</p>
        <RangeAdder
          kind="AVAILABLE"
          hotelId={hotelId}
          room={room}
          label="Add range"
          onSaved={(updated) => {
            setRows(updated.availableRanges.map((r) => ({ start: dayOf(r.start), end: dayOf(r.end) })));
            onSaved(updated);
          }}
        />
      </div>
    </section>
  );
}

function BlockedRanges({ hotelId, room, onSaved }: { hotelId: string; room: Room; onSaved: (r: Room) => void }) {
  return (
    <section className="space-y-3 border-t border-slate-200 pt-6">
      <h3 className="text-base font-semibold text-slate-900">Blocked dates</h3>
      <p className="text-sm text-slate-600">
        Block dates for maintenance. Refused if they overlap a Confirmed or Pending Payment reservation.
      </p>
      {room.blockedRanges.length === 0 ? (
        <p className="text-sm text-slate-600">No blocked dates.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {room.blockedRanges.map((r, i) => (
            <li key={i}>
              <Badge tone="neutral">Blocked</Badge> {formatDate(r.start)} to {formatDate(r.end)}
            </li>
          ))}
        </ul>
      )}
      <RangeAdder kind="BLOCKED" hotelId={hotelId} room={room} label="Block dates" onSaved={onSaved} />
    </section>
  );
}
