"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const HOLD_MS = 10 * 60 * 1000; // the backend holds seats for 10 minutes (FLT-19)
const R = 15;
const CIRCLE = 2 * Math.PI * R;

/**
 * FLT-22, HTL-18: live countdown of the 10-minute hold. Green, then gold under 3 minutes, red under 1.
 * At 0 it says the hold expired and links back to the search.
 *   <HoldCountdown expiresAt={b.holdExpiresAt} />                                   (seat picking)
 *   <HoldCountdown expiresAt={b.holdExpiresAt} title="Your room is held for you" hint="Finish paying before the timer ends" searchHref="/hotels" />
 */
export function HoldCountdown({
  expiresAt,
  title = "Your seats are held for you",
  hint = "Pick seats and pay before the timer ends",
  searchHref = "/flights",
}: {
  expiresAt: string;
  title?: string;
  hint?: string;
  searchHref?: string;
}) {
  const end = new Date(expiresAt).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const left = Math.max(0, end - now);
  const secs = Math.ceil(left / 1000);
  const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const share = Math.min(1, left / HOLD_MS);

  if (left === 0) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        Your hold has expired and the seats were released.{" "}
        <Link href={searchHref} className="font-medium underline">Search again</Link>
      </div>
    );
  }

  const tone =
    secs < 60
      ? { box: "border-red-200 bg-red-50", ring: "#a32d2d", text: "text-red-800", sub: "text-red-700" }
      : secs < 180
        ? { box: "border-accent-300 bg-accent-50", ring: "#9c6f3a", text: "text-accent-700", sub: "text-accent-600" }
        : { box: "border-brand-200 bg-brand-50", ring: "#2f5540", text: "text-brand-800", sub: "text-brand-500" };

  return (
    <div className={`flex items-center gap-4 rounded-xl border px-4 py-3 ${tone.box}`}>
      <svg viewBox="0 0 36 36" width="46" height="46" aria-hidden="true" className="shrink-0">
        <circle cx="18" cy="18" r={R} fill="none" stroke="currentColor" strokeWidth="3" className="text-white" />
        <circle cx="18" cy="18" r={R} fill="none" stroke={tone.ring} strokeWidth="3" strokeLinecap="round"
          strokeDasharray={CIRCLE} strokeDashoffset={CIRCLE * (1 - share)} transform="rotate(-90 18 18)"
          style={{ transition: "stroke-dashoffset 1s linear" }} />
      </svg>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${tone.text}`}>{title}</p>
        <p className={`text-xs ${tone.sub}`}>{hint}</p>
      </div>
      <span className={`text-2xl font-medium tabular-nums ${tone.text}`} aria-live="off">{time}</span>
      <span className="sr-only">Hold expires at {new Date(end).toLocaleTimeString()}</span>
    </div>
  );
}