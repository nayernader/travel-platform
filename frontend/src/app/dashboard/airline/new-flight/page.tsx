"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormErrors } from "@/components/form-errors";
import { AirportSelect } from "@/components/reference/airport-select";
import { Button, Card, CardTitle, Input, PageHeader } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { CABIN_CLASSES } from "@/lib/types-airlines";

interface CabinRow {
  cabinClass: string;
  enabled: boolean;
  totalSeats: string;
  price: string;
  freeBags: string;
  maxBagWeightKg: string;
}

const emptyCabins = (): CabinRow[] =>
  CABIN_CLASSES.map((c) => ({
    cabinClass: c,
    enabled: c === "Economy",
    totalSeats: "",
    price: "",
    freeBags: "1",
    maxBagWeightKg: "23",
  }));

export default function NewFlightPage() {
  const router = useRouter();
  const [flightNumber, setFlightNumber] = useState("");
  const [dep, setDep] = useState("");
  const [arr, setArr] = useState("");
  const [depLocal, setDepLocal] = useState("");
  const [arrLocal, setArrLocal] = useState("");
  const [cabins, setCabins] = useState<CabinRow[]>(emptyCabins());
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  function updateCabin(i: number, patch: Partial<CabinRow>) {
    setCabins(cabins.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    const local: string[] = [];
    if (!dep) local.push("Choose a departure airport.");
    if (!arr) local.push("Choose an arrival airport.");
    if (dep && dep === arr) local.push("Departure and arrival airports must differ.");
    if (!cabins.some((c) => c.enabled)) local.push("Add at least one cabin category.");
    if (local.length) {
      setErrors(local);
      return;
    }

    setBusy(true);
    let flightId = "";
    try {
      // FLT-03: times are LOCAL at each airport; the backend stores UTC.
      const res = (await api.post("/flights", {
        flightNumber,
        departureAirport: dep,
        arrivalAirport: arr,
        departureLocal: depLocal,
        arrivalLocal: arrLocal,
      })) as { _id?: string; data?: { _id?: string } };
      flightId = res?._id ?? res?.data?._id ?? "";
      if (!flightId) throw new Error("The flight was created but no id was returned.");

      // FLT-04: one request per enabled cabin
      for (const c of cabins.filter((x) => x.enabled)) {
        await api.post(`/flights/${flightId}/cabins`, {
          cabinClass: c.cabinClass,
          totalSeats: Number(c.totalSeats),
          price: Number(c.price),
          freeBags: Number(c.freeBags),
          maxBagWeightKg: Number(c.maxBagWeightKg),
        });
      }
      router.push(`/dashboard/airline/flights/${flightId}`);
    } catch (err) {
      const msgs = errorMessages(err);
      setErrors(
        flightId
          ? [...msgs, "The flight was created, but a cabin failed. Open the flight to fix its cabins."]
          : msgs,
      );
      if (flightId) setTimeout(() => router.push(`/dashboard/airline/flights/${flightId}`), 3000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="New flight" description="Times are entered in each airport's local time" />
      <form onSubmit={submit} className="mx-auto max-w-5xl space-y-6 pb-8">
        <FormErrors messages={errors} />
        <div className="rounded-2xl bg-gradient-to-r from-brand-800 via-brand-700 to-brand-600 p-5 text-cream shadow-lg sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-300">Flight setup</p>
              <p className="mt-1 text-lg font-semibold">Build a new route</p>
              <p className="mt-1 text-sm text-white/70">Add a schedule, then configure the cabins you want to sell.</p>
            </div>
            <ol className="flex items-center gap-2 text-xs font-medium">
              {[["01", "Route"], ["02", "Schedule"], ["03", "Cabins"]].map(([number, label], index) => (
                <li key={number} className="flex items-center gap-2">
                  {index > 0 && <span className="h-px w-4 bg-white/25 sm:w-7" aria-hidden="true" />}
                  <span className="flex items-center gap-2 rounded-full border border-accent-300/40 bg-white/10 px-3 py-2">
                    <span className="text-accent-300">{number}</span>{label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <Card className="!rounded-2xl !p-5 sm:!p-7">
          <div className="flex items-start gap-4 border-b border-slate-100 pb-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">01</span>
            <div>
              <CardTitle>Route and schedule</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Set the flight number, airports, and local departure and arrival times.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-x-6 gap-y-5 md:grid-cols-2">
            <Input
              label="Flight number (e.g. MS777)"
              required
              value={flightNumber}
              onChange={(e) => setFlightNumber(e.target.value)}
            />
            <div className="hidden md:block" />
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <AirportSelect label="Departure airport" value={dep} onChange={(c) => setDep(c)} excludeCode={arr} />
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <AirportSelect label="Arrival airport" value={arr} onChange={(c) => setArr(c)} excludeCode={dep} />
            </div>
            <Input
              label="Departure (local time at departure airport)"
              type="datetime-local"
              required
              value={depLocal}
              onChange={(e) => setDepLocal(e.target.value)}
              className="rounded-xl border border-slate-100 bg-white p-4"
            />
            <Input
              label="Arrival (local time at arrival airport)"
              type="datetime-local"
              required
              value={arrLocal}
              onChange={(e) => setArrLocal(e.target.value)}
              className="rounded-xl border border-slate-100 bg-white p-4"
            />
          </div>
        </Card>

        <Card className="!rounded-2xl !p-5 sm:!p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-start gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">02</span>
              <div>
                <CardTitle>Cabin inventory</CardTitle>
                <p className="mt-1 text-sm text-slate-500">Choose which cabin categories to offer and set their capacity and fare.</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
              {cabins.filter((c) => c.enabled).length} selected
            </span>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {cabins.map((c, i) => (
              <div
                key={c.cabinClass}
                className={`rounded-2xl border p-4 transition-colors sm:p-5 ${c.enabled ? "border-brand-200 bg-brand-50/30 shadow-sm" : "border-slate-200 bg-white"}`}
              >
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span>
                    <span className="block font-semibold text-slate-900">{c.cabinClass}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{c.enabled ? "Included in this flight" : "Not offered"}</span>
                  </span>
                  <input
                    type="checkbox"
                    aria-label={`Offer ${c.cabinClass} cabin`}
                    checked={c.enabled}
                    onChange={(e) => updateCabin(i, { enabled: e.target.checked })}
                    className="h-5 w-5 rounded border-slate-300 accent-brand-600 focus:ring-brand-500"
                  />
                </label>
                {c.enabled && (
                  <div className="mt-5 grid gap-4 border-t border-brand-100 pt-4 sm:grid-cols-2">
                    <Input
                      label="Seats"
                      hint="Available seats in this cabin"
                      type="number"
                      min={1}
                      step="1"
                      required
                      value={c.totalSeats}
                      onChange={(e) => updateCabin(i, { totalSeats: e.target.value })}
                    />
                    <Input
                      label="Price"
                      hint="Fare per passenger"
                      type="number"
                      min={0.01}
                      step="0.01"
                      required
                      value={c.price}
                      onChange={(e) => updateCabin(i, { price: e.target.value })}
                    />
                    <Input
                      label="Free bags"
                      hint="Included checked bags"
                      type="number"
                      min={0}
                      step="1"
                      required
                      value={c.freeBags}
                      onChange={(e) => updateCabin(i, { freeBags: e.target.value })}
                    />
                    <Input
                      label="Max weight per bag (kg)"
                      hint="Limit for each checked bag"
                      type="number"
                      min={0.1}
                      step="0.1"
                      required
                      value={c.maxBagWeightKg}
                      onChange={(e) => updateCabin(i, { maxBagWeightKg: e.target.value })}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:px-6">
          <p className="text-sm text-slate-500">You can update flight details and cabin inventory later.</p>
          <Button type="submit" loading={busy} className="min-w-44 shadow-sm">
            Create flight
          </Button>
        </div>
      </form>
    </>
  );
}