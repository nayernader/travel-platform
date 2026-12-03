"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { ItineraryForm, type ItineraryValues } from "@/components/itineraries/itinerary-form";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { RequireAuth } from "@/components/require-auth";
import { Alert, Button, ButtonLink, buttonClasses, Card, ConfirmDialog, LoadingState, PageContainer, PageHeader }
  from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Itinerary } from "@/lib/types-itineraries";
import { useApi } from "@/lib/use-api";
import { DaysSection } from "@/components/itineraries/days-section";
import { VisibilityToggle } from "@/components/itineraries/visibility-toggle";
import { HotelSuggestions } from "@/components/itineraries/hotel-suggestions";
import { FlightSuggestions } from "@/components/itineraries/flight-suggestions";
import { LinkedBookings } from "@/components/itineraries/linked-bookings";

/** ITN-01 and ITN-03: open one itinerary, edit it or delete it. ITN-28: download it as PDF. */
function ItineraryDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, errors, loading, reload } = useApi<Itinerary>(`/itineraries/${id}`);
  const { namesOf } = useCountryNames();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteErrors, setDeleteErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  if (loading) return <LoadingState />;
  if (errors || !data)
    return (
      <div className="space-y-4">
        <FormErrors messages={errors ?? []} />
        <ButtonLink href="/itineraries" variant="outline">Back to my itineraries</ButtonLink>
      </div>
    );

  async function save(values: ItineraryValues) {
    await api.patch(`/itineraries/${id}`, values);
    setEditing(false);
    setSaved(true);
    reload();
  }

  async function remove() {
    setDeleting(true);
    setDeleteErrors([]);
    try {
      await api.delete(`/itineraries/${id}`);
      router.push("/itineraries");
    } catch (err) {
      setDeleteErrors(errorMessages(err));
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (editing)
    return (
      <>
        <PageHeader title="Edit itinerary" />
        <Card>
          <ItineraryForm
            initial={{ title: data.title, countries: data.countries, startDate: data.startDate.slice(0, 10) }}
            submitLabel="Save changes"
            onSubmit={save}
            onCancel={() => setEditing(false)}
          />
        </Card>
      </>
    );

  return (
    <>
      <PageHeader
        title={data.title}
        description={`${namesOf(data.countries)} · starts ${formatDate(data.startDate)}`}
        actions={
          <>
            <a href={`/api/itineraries/${id}/pdf`} className={buttonClasses("outline")}>Download PDF</a>
            <Button variant="outline" onClick={() => { setSaved(false); setEditing(true); }}>Edit</Button>
            <Button variant="danger" onClick={() => setConfirming(true)}>Delete</Button>
          </>
        }
      />
      <div className="space-y-4">
        <VisibilityToggle
          itinerary={data}
          onChanged={(message) => { setSaved(false); setNotice(message); reload(); }}
        />
        {saved && <Alert tone="success">Itinerary updated.</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
        <FormErrors messages={deleteErrors} />
        <DaysSection
          itinerary={data}
          onChanged={(message) => { setSaved(false); setNotice(message); reload(); }}
        />
         <LinkedBookings
          itinerary={data}
          onChanged={(message) => { setSaved(false); setNotice(message); reload(); }}
        />

        <HotelSuggestions itinerary={data} />
        <FlightSuggestions itinerary={data} />
      </div>
      <ConfirmDialog
        open={confirming}
        title="Delete this itinerary?"
        message="Its days, activities and budgets are removed."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}

export default function ItineraryPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PageContainer size="md">
        <ItineraryDetails />
      </PageContainer>
    </RequireAuth>
  );
}