"use client";

import { Suspense, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import type { Room } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

export default function EditRoomPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <EditRoomInner />
    </Suspense>
  );
}

function EditRoomInner() {
  const { user } = useAuth();
  const params = useParams<{ id: string }>();
  const roomId = params?.id;
  const hotelId = user?.providerId;

  if (!hotelId) {
    return (
      <EmptyState
        title="No hotel assigned"
        description="Ask an administrator to link your account to a hotel."
      />
    );
  }
  return <EditRoomLoader hotelId={String(hotelId)} roomId={String(roomId)} />;
}

function EditRoomLoader({ hotelId, roomId }: { hotelId: string; roomId: string }) {
  const { data, errors, loading } = useApi<Room[]>(`/hotels/${hotelId}/rooms`);
  if (loading && !data) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  const room = (data ?? []).find((r) => r._id === roomId);
  if (!room) {
    return (
      <EmptyState
        title="Room not found"
        description="This room does not exist in your hotel."
        action={<ButtonLink href="/dashboard/hotel/rooms">Back to rooms</ButtonLink>}
      />
    );
  }
  return <EditRoomFormPage hotelId={hotelId} room={room} />;
}

/** HTL-05: Edit room beds, occupancy, price and type at /dashboard/hotel/rooms/[id]. */
function EditRoomFormPage({ hotelId, room }: { hotelId: string; room: Room }) {
  const router = useRouter();
  const [type, setType] = useState(room.type);
  const [beds, setBeds] = useState(String(room.beds));
  const [maxOccupancy, setMaxOccupancy] = useState(String(room.maxOccupancy));
  const [price, setPrice] = useState(String(room.pricePerNight));
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      await api.patch(`/hotels/${hotelId}/rooms/${room._id}`, {
        type: type.trim(),
        beds: Number(beds),
        maxOccupancy: Number(maxOccupancy),
        pricePerNight: Number(price),
      });
      setSaved(true);
      router.push("/dashboard/hotel/rooms");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={`Edit room ${room.roomNumber}`}
        description="Price changes do not affect existing reservations"
        actions={
          <ButtonLink href="/dashboard/hotel/rooms" variant="outline">
            Back to rooms
          </ButtonLink>
        }
      />
      <Card>
        <CardTitle>Room {room.roomNumber}</CardTitle>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <FormErrors messages={errors} />
          {saved && <Alert tone="success">Room updated.</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Type"
              required
              value={type}
              onChange={(e) => setType(e.target.value)}
            />
            <Input
              label="Number of beds"
              type="number"
              min={1}
              step="1"
              required
              value={beds}
              onChange={(e) => setBeds(e.target.value)}
            />
            <Input
              label="Maximum occupancy"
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
              Save changes
            </Button>
            <ButtonLink href="/dashboard/hotel/rooms" variant="outline">
              Cancel
            </ButtonLink>
          </div>
        </form>
      </Card>
    </>
  );
}
