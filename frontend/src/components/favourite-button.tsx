"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { api, ApiError, errorMessages } from "@/lib/api";
import { loginUrl } from "@/lib/roles";
import type { Page } from "@/lib/types";
import type { FavouriteEntry, FavouriteType } from "@/lib/types-favourites";

const MAX_PAGES_TO_CHECK = 10; // 100 favourites of one type is plenty for a student project

/** Is this item already in my favourites? (The backend has no single-item check, so we read my list.) */
async function isSaved(type: FavouriteType, id: string): Promise<boolean> {
  for (let page = 1; page <= MAX_PAGES_TO_CHECK; page++) {
    const res = await api.get<Page<FavouriteEntry>>("/favourites", { type, page });
    if (res.items.some((f) => f.id === id)) return true;
    if (page * 10 >= res.total) return false; // the backend returns 10 per page (GEN-05)
  }
  return false;
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden
      fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
      <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.4 1.1 4.2 2.4C11.8 6.1 13.2 5 15.2 5c3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

/**
 * BON-02: save or remove a hotel or a public itinerary.
 * Guests go to login and come back (ACC-10). Moderators and admins do not see it (travellers only).
 * variant "overlay": round white button on a photo; "button": normal outline button.
 */
export function FavouriteButton({ type, id, variant = "button" }: {
  type: FavouriteType;
  id: string;
  variant?: "overlay" | "button";
}) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [saved, setSaved] = useState<boolean | null>(null); // null = still checking
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isTraveller = user?.role === "user";

  useEffect(() => {
    if (!isTraveller) return;
    let active = true;
    isSaved(type, id)
      .then((s) => active && setSaved(s))
      .catch(() => active && setSaved(false));
    return () => {
      active = false;
    };
  }, [isTraveller, type, id]);

  if (authLoading || (user && !isTraveller)) return null;

  async function toggle() {
    if (!user) return router.push(loginUrl(pathname));
    setBusy(true);
    setError(null);
    try {
      if (saved) {
        await api.delete(`/favourites/${type}/${id}`);
        setSaved(false);
      } else {
        await api.post("/favourites", { type, id });
        setSaved(true);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "ALREADY_FAVOURITE") setSaved(true);
      else if (err instanceof ApiError && err.status === 404 && saved) setSaved(false);
      else setError(errorMessages(err)[0]);
    } finally {
      setBusy(false);
    }
  }

  const label = saved ? "Saved to favourites" : "Save to favourites";
  const checking = !!user && saved === null;

  if (variant === "overlay") {
    return (
      <div className="flex flex-col items-end gap-1">
        <button type="button" onClick={toggle} disabled={busy || checking} aria-pressed={!!saved} aria-label={label} title={label}
          className={`flex h-11 w-11 items-center justify-center rounded-full bg-white/95 shadow-md transition hover:scale-105 disabled:opacity-60 ${
            saved ? "text-accent-600" : "text-stone-700"}`}>
          <Heart filled={!!saved} />
        </button>
        {error && <span className="max-w-56 rounded-md bg-white/95 px-2 py-1 text-xs text-red-700 shadow">{error}</span>}
      </div>
    );
  }

  return (
    <div>
      <button type="button" onClick={toggle} disabled={busy || checking} aria-pressed={!!saved}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:opacity-60 ${
          saved ? "border-accent-300 bg-accent-50 text-accent-700" : "border-slate-300 bg-white text-slate-700 hover:bg-stone-50"}`}>
        <Heart filled={!!saved} />
        {saved ? "Saved" : "Save to favourites"}
      </button>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
