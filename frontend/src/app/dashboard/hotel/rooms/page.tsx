"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { Room } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

const PAGE_SIZE = 10;

export default function HotelRoomsPage() {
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
  return <RoomsLoader hotelId={String(hotelId)} />;
}

function RoomsLoader({ hotelId }: { hotelId: string }) {
  const { data, errors, loading } = useApi<Room[]>(`/hotels/${hotelId}/rooms`);
  if (loading) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  return <RoomsManager hotelId={hotelId} initialRooms={data ?? []} />;
}

type Dialog = { kind: "deactivate" | "delete"; room: Room } | null;

function RoomsManager({ hotelId, initialRooms }: { hotelId: string; initialRooms: Room[] }) {
  // The list is refreshed here (not with useApi.reload) so the page keeps its notices and does not flash a spinner.
  const [rooms, setRooms] = useState(initialRooms);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Room | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  async function reload() {
    try {
      setRooms(await api.get<Room[]>(`/hotels/${hotelId}/rooms`));
    } catch (err) {
      setActionErrors(errorMessages(err));
    }
  }

  const pageRooms = rooms.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /** HTL-06: deactivate (rejected by the backend with active reservations) or delete (never reserved only). */
  async function confirm() {
    if (!dialog) return;
    setBusy(true);
    setActionErrors([]);
    setNotice("");
    try {
      if (dialog.kind === "deactivate") {
        await api.patch(`/hotels/${hotelId}/rooms/${dialog.room._id}/deactivate`);
        setNotice(`Room ${dialog.room.roomNumber} deactivated.`);
      } else {
        await api.delete(`/hotels/${hotelId}/rooms/${dialog.room._id}`);
        setNotice(`Room ${dialog.room.roomNumber} deleted.`);
        if (pageRooms.length === 1 && page > 1) setPage(page - 1);
      }
      setDialog(null);
      await reload();
    } catch (err) {
      setActionErrors(errorMessages(err));
      setDialog(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Rooms" description="Add, edit, deactivate and delete the rooms of your hotel" />
      <div className="space-y-6">
        <AddRoomForm
          hotelId={hotelId}
          onAdded={(n) => {
            setNotice(`Room ${n} added.`);
            setActionErrors([]);
            reload();
          }}
        />

        <Card>
          <CardTitle>Your rooms ({rooms.length})</CardTitle>
          <div className="mt-4 space-y-4">
            <FormErrors messages={actionErrors} />
            {notice && <Alert tone="success">{notice}</Alert>}

            {rooms.length === 0 ? (
              <EmptyState title="No rooms yet" description="Add your first room above." />
            ) : (
              <ul className="divide-y divide-slate-200">
                {pageRooms.map((room) =>
                  editing?._id === room._id ? (
                    <li key={room._id} className="py-4">
                      <EditRoomForm
                        hotelId={hotelId}
                        room={room}
                        onCancel={() => setEditing(null)}
                        onSaved={() => {
                          setEditing(null);
                          setNotice(`Room ${room.roomNumber} updated.`);
                          setActionErrors([]);
                          reload();
                        }}
                      />
                    </li>
                  ) : (
                    <li key={room._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-medium text-slate-900">
                          Room {room.roomNumber} · {room.type}{" "}
                          <Badge tone={room.isActive ? "success" : "neutral"}>
                            {room.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </p>
                        <p className="text-sm text-slate-600">
                          {room.beds} {room.beds === 1 ? "bed" : "beds"} · up to {room.maxOccupancy} guests ·{" "}
                          {formatMoney(room.pricePerNight)} / night
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setEditing(room)}>
                          Edit
                        </Button>
                        {room.isActive && (
                          <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "deactivate", room })}>
                            Deactivate
                          </Button>
                        )}
                        <Button variant="danger" size="sm" onClick={() => setDialog({ kind: "delete", room })}>
                          Delete
                        </Button>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            )}
            <Pagination page={page} total={rooms.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={dialog?.kind === "deactivate"}
        title={`Deactivate room ${dialog?.room.roomNumber ?? ""}?`}
        message="Guests will no longer be able to book it. This is rejected if the room has Confirmed or Pending Payment reservations."
        confirmLabel="Deactivate"
        danger
        loading={busy}
        onConfirm={confirm}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog?.kind === "delete"}
        title={`Delete room ${dialog?.room.roomNumber ?? ""}?`}
        message="This cannot be undone. A room that was ever reserved cannot be deleted; deactivate it instead."
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={confirm}
        onCancel={() => setDialog(null)}
      />
    </>
  );
}

/** HTL-03: add a room. */
function AddRoomForm({ hotelId, onAdded }: { hotelId: string; onAdded: (roomNumber: string) => void }) {
  const [roomNumber, setRoomNumber] = useState("");
  const [type, setType] = useState("");
  const [beds, setBeds] = useState("1");
  const [maxOccupancy, setMaxOccupancy] = useState("2");
  const [price, setPrice] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      await api.post(`/hotels/${hotelId}/rooms`, {
        roomNumber: roomNumber.trim(),
        type: type.trim(),
        beds: Number(beds),
        maxOccupancy: Number(maxOccupancy),
        pricePerNight: Number(price),
      });
      onAdded(roomNumber.trim());
      setRoomNumber("");
      setType("");
      setBeds("1");
      setMaxOccupancy("2");
      setPrice("");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle>Add a room</CardTitle>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <FormErrors messages={errors} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Input label="Room number" required value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
          <Input label="Type" placeholder="Double" required value={type} onChange={(e) => setType(e.target.value)} />
          <Input label="Beds" type="number" min={1} step="1" required value={beds} onChange={(e) => setBeds(e.target.value)} />
          <Input
            label="Max guests"
            type="number"
            min={1}
            step="1"
            required
            value={maxOccupancy}
            onChange={(e) => setMaxOccupancy(e.target.value)}
          />
          <Input
            label="Price per night"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <Button type="submit" loading={busy}>
          Add room
        </Button>
      </form>
    </Card>
  );
}

/** HTL-05: edit type, beds, occupancy and price (the room number cannot change). */
function EditRoomForm({
  hotelId,
  room,
  onSaved,
  onCancel,
}: {
  hotelId: string;
  room: Room;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState(room.type);
  const [beds, setBeds] = useState(String(room.beds));
  const [maxOccupancy, setMaxOccupancy] = useState(String(room.maxOccupancy));
  const [price, setPrice] = useState(String(room.pricePerNight));
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      await api.patch(`/hotels/${hotelId}/rooms/${room._id}`, {
        type: type.trim(),
        beds: Number(beds),
        maxOccupancy: Number(maxOccupancy),
        pricePerNight: Number(price),
      });
      onSaved();
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="font-medium text-slate-900">Edit room {room.roomNumber}</p>
      <FormErrors messages={errors} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Type" required value={type} onChange={(e) => setType(e.target.value)} />
        <Input label="Beds" type="number" min={1} step="1" required value={beds} onChange={(e) => setBeds(e.target.value)} />
        <Input
          label="Max guests"
          type="number"
          min={1}
          step="1"
          required
          value={maxOccupancy}
          onChange={(e) => setMaxOccupancy(e.target.value)}
        />
        <Input
          label="Price per night"
          type="number"
          min={0.01}
          step="0.01"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>
      <div className="flex gap-3">
        <Button type="submit" loading={busy}>
          Save
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
