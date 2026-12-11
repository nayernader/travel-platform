"use client";

import { useState } from "react";
import { api, errorMessages } from "@/lib/api";
import type { Itinerary } from "@/lib/types-itineraries";

interface Props {
  itinerary: Itinerary;
  onChanged: (message: string) => void;
  /** Shown when the change fails */
  onError: (messages: string[]) => void;
}

/** ITN-20: make my itinerary public or private. A small pill for the dark page header. */
export function VisibilityToggle({ itinerary, onChanged, onError }: Props) {
  const [busy, setBusy] = useState(false);
  const isPublic = itinerary.visibility === "PUBLIC";

  async function toggle() {
    setBusy(true);
    try {
      await api.patch(`/itineraries/${itinerary._id}`, { visibility: isPublic ? "PRIVATE" : "PUBLIC" });
      onChanged(isPublic ? "Your itinerary is now private." : "Your itinerary is now public.");
    } catch (err) {
      onError(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={toggle} disabled={busy}
      title={isPublic ? "Anyone can view it in Explore. Click to make it private." : "Only you can see it. Click to share it in Explore."}
      className="rounded-full border border-accent-300/60 px-4 py-2 text-xs font-semibold text-cream transition hover:bg-white/10 disabled:opacity-60">
      {busy ? "Saving..." : isPublic ? "Public · Make private" : "Private · Make public"}
    </button>
  );
}