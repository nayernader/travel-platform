"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ItineraryForm, type ItineraryValues } from "@/components/itineraries/itinerary-form";
import { RequireAuth } from "@/components/require-auth";
import { Card, PageContainer, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { Itinerary } from "@/lib/types-itineraries";

export default function NewItineraryPage() {
  const router = useRouter();
  const [formKey, setFormKey] = useState(0); // a new key gives an empty form next time

  async function create(values: ItineraryValues) {
    const created = await api.post<Itinerary>("/itineraries", values);
    setFormKey((k) => k + 1);
    router.push(`/itineraries/${created._id}`);
  }

  return (
    <RequireAuth roles={["user"]}>
      <PageContainer size="sm">
        <PageHeader title="New itinerary" />
        <Card>
          <ItineraryForm key={formKey} submitLabel="Create itinerary"
            onSubmit={create} onCancel={() => router.push("/itineraries")} />
        </Card>
      </PageContainer>
    </RequireAuth>
  );
}