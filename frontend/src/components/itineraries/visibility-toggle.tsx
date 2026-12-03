"use client";

import Link from "next/link";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Badge, Button, Card } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import type { Itinerary } from "@/lib/types-itineraries";

interface Props {
  itinerary: Itinerary;
  onChanged: (message: string) => void;
}

/** ITN-20: make my itinerary public or private. */
export function VisibilityToggle({ itinerary, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const isPublic = itinerary.visibility === "PUBLIC";

  async function toggle() {
    setBusy(true);
    setErrors([]);
    try {
      await api.patch(`/itineraries/${itinerary._id}`, { visibility: isPublic ? "PRIVATE" : "PUBLIC" });
      onChanged(isPublic ? "Your itinerary is now private." : "Your itinerary is now public.");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <FormErrors messages={errors} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge tone={isPublic ? "brand" : "neutral"}>{isPublic ? "Public" : "Private"}</Badge>
          <span className="text-sm text-slate-600">
            {isPublic ? "Anyone can view it in Explore" : "Only you can see it"}
          </span>
        </div>
        <Button variant="outline" size="sm" loading={busy} onClick={toggle}>
          {isPublic ? "Make private" : "Make public"}
        </Button>
      </div>
      {itinerary.originalAuthor && (
        <p className="mt-2 text-sm text-slate-600">
          Cloned from a trip by{" "}
          <Link href={`/authors/${itinerary.originalAuthor}`} className="underline">its original author</Link>
        </p>
      )}
    </Card>
  );
}