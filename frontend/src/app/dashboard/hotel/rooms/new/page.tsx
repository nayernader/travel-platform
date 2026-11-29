"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { Button, ButtonLink, Card, CardTitle, EmptyState, Input, PageHeader } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";

/** HTL-03: Dedicated "Add room" page at /dashboard/hotel/rooms/new. */
export default function NewRoomPage() {
  const { user } = useAuth();
  const router = useRouter();
  const hotelId = user?.providerId;

  const [roomNumber, setRoomNumber] = useState("");
  const [type, setType] = useState("");
  const [beds, setBeds] = useState("1");
  const [maxOccupancy, setMaxOccupancy] = useState("2");
  const [price, setPrice] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  if (!hotelId) {
    return (
      <EmptyState
        title="No hotel assigned"
        description="Ask an administrator to link your account to a hotel."
      />
    );
  }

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
        title="Add a room"
        description="Every room is an individually bookable unit with a unique room number"
        actions={
          <ButtonLink href="/dashboard/hotel/rooms" variant="outline">
            Back to rooms
          </ButtonLink>
        }
      />
      <Card>
        <CardTitle>Room details</CardTitle>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <FormErrors messages={errors} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Room number or name"
              required
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
            />
            <Input
              label="Type"
              placeholder="Double"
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
              Create room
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
