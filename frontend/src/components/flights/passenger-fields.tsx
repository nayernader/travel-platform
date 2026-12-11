"use client";

import { Card, Input } from "@/components/ui";
import type { PassengerKind } from "@/lib/types-flights";

export interface PassengerForm {
  type: PassengerKind;
  fullName: string;
  dateOfBirth: string;
  passportNumber: string;
  extraBags: string;
  extraBagWeightKg: string;
}

export type PassengerErrors = Partial<
  Record<"fullName" | "dateOfBirth" | "passportNumber" | "extraBags" | "extraBagWeightKg", string>
>;

export const TYPE_LABEL: Record<PassengerKind, string> = {
  ADULT: "Adult (12+)",
  CHILD: "Child (2-11)",
  INFANT: "Infant (under 2)",
};

const MAX_EXTRA_BAGS = 10; // backend PassengerDto limit

export function emptyPassenger(type: PassengerKind): PassengerForm {
  return { type, fullName: "", dateOfBirth: "", passportNumber: "", extraBags: "", extraBagWeightKg: "" };
}

/** Age in whole years on the flight's UTC date, or an error text (same rule as the backend). */
function ageOn(dob: string, departureIso: string): { age?: number; error?: string } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return { error: "Enter the date of birth" };
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    return { error: "This date does not exist" };
  }
  const dep = new Date(departureIso);
  const depDay = Date.UTC(dep.getUTCFullYear(), dep.getUTCMonth(), dep.getUTCDate());
  if (check.getTime() > depDay) return { error: "Date of birth cannot be after the flight date" };
  let age = dep.getUTCFullYear() - y;
  if (dep.getUTCMonth() + 1 < mo || (dep.getUTCMonth() + 1 === mo && dep.getUTCDate() < d)) age--;
  return { age };
}

function typeForAge(age: number): PassengerKind {
  if (age < 2) return "INFANT";
  if (age < 12) return "CHILD";
  return "ADULT";
}

/** YYYY-MM-DD of the departure day shifted by whole years and days (UTC). */
function shift(departureIso: string, years: number, days = 0): string {
  const d = new Date(departureIso);
  return new Date(Date.UTC(d.getUTCFullYear() - years, d.getUTCMonth(), d.getUTCDate() + days))
    .toISOString()
    .slice(0, 10);
}

/** Allowed date-of-birth range for a passenger type on the outbound departure date. */
function dobRange(type: PassengerKind, departureIso: string): { min?: string; max: string } {
  if (type === "ADULT") return { max: shift(departureIso, 12) };
  if (type === "CHILD") return { min: shift(departureIso, 12, 1), max: shift(departureIso, 2) };
  return { min: shift(departureIso, 2, 1), max: shift(departureIso, 0) };
}

/** FLT-12(b) + FLT-19 checks, same limits as the backend DTO. */
export function validatePassenger(p: PassengerForm, departureIso: string, maxBagWeightKg: number | null): PassengerErrors {
  const e: PassengerErrors = {};
  const name = p.fullName.trim();
  if (name.length < 2 || name.length > 100) e.fullName = "Full name must be 2 to 100 characters";
  if (!/^[A-Za-z0-9]{5,20}$/.test(p.passportNumber.trim())) {
    e.passportNumber = "Passport or ID must be 5 to 20 letters or digits";
  }

  const { age, error } = ageOn(p.dateOfBirth, departureIso);
  if (error) e.dateOfBirth = error;
  else if (age !== undefined && typeForAge(age) !== p.type) {
    e.dateOfBirth = `On the flight date this passenger is ${age}, so must be booked as ${TYPE_LABEL[typeForAge(age)]}`;
  }

  if (p.type !== "INFANT" && p.extraBags !== "") {
    const bags = Number(p.extraBags);
    if (!Number.isInteger(bags) || bags < 0 || bags > MAX_EXTRA_BAGS) e.extraBags = "Enter a whole number from 0 to 10";
    else if (bags > 0) {
      const w = Number(p.extraBagWeightKg);
      if (p.extraBagWeightKg === "" || !Number.isFinite(w) || w <= 0) {
        e.extraBagWeightKg = "Enter the weight of each extra bag";
      } else if (maxBagWeightKg !== null && w > maxBagWeightKg) {
        e.extraBagWeightKg = `At most ${maxBagWeightKg} kg per bag`;
      }
    }
  }
  return e;
}

export function PassengerFields({
  index,
  value,
  errors,
  maxBagWeightKg,
  departureIso,
  onChange,
}: {
  index: number;
  value: PassengerForm;
  errors: PassengerErrors;
  maxBagWeightKg: number | null;
  /** Outbound departure time: sets the allowed date-of-birth range */
  departureIso: string;
  onChange: (next: PassengerForm) => void;
}) {
  const set = (patch: Partial<PassengerForm>) => onChange({ ...value, ...patch });

  const range = dobRange(value.type, departureIso);
  const nameOk = value.fullName.trim().length >= 2;
  const dobOk = value.dateOfBirth !== "";
  const hasBags = Number(value.extraBags) > 0;

  function setBags(raw: string) {
    if (raw === "") return set({ extraBags: "", extraBagWeightKg: "" });
    const n = Math.min(MAX_EXTRA_BAGS, Math.max(0, Math.floor(Number(raw)) || 0));
    set(n === 0 ? { extraBags: "0", extraBagWeightKg: "" } : { extraBags: String(n) });
  }

  function setWeight(raw: string) {
    if (raw === "") return set({ extraBagWeightKg: "" });
    let w = Math.max(0, Number(raw) || 0);
    if (maxBagWeightKg !== null) w = Math.min(w, maxBagWeightKg);
    set({ extraBagWeightKg: String(w) });
  }

  return (
    <Card>
      <h3 className="font-display text-lg font-semibold text-slate-900">
        Passenger {index + 1} · {TYPE_LABEL[value.type]}
      </h3>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          label="Full name"
          value={value.fullName}
          error={errors.fullName}
          maxLength={100}
          onChange={(e) => set({ fullName: e.target.value.replace(/[^\p{L}\s'.-]/gu, "") })}
          autoComplete="off"
        />
        <Input
          label="Date of birth"
          type="date"
          min={range.min}
          max={range.max}
          value={value.dateOfBirth}
          error={errors.dateOfBirth}
          disabled={!nameOk}
          hint={!nameOk ? "Enter the full name first" : "Must match the passenger type on the flight date"}
          onChange={(e) => set({ dateOfBirth: e.target.value })}
        />
        <Input
          label="Passport / ID number"
          value={value.passportNumber}
          error={errors.passportNumber}
          maxLength={20}
          disabled={!dobOk}
          hint={!dobOk ? "Enter the date of birth first" : "5 to 20 letters or digits"}
          onChange={(e) => set({ passportNumber: e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase() })}
          autoComplete="off"
        />
      </div>

      {value.type === "INFANT" ? (
        <p className="mt-3 text-xs text-slate-500">Infants take no seat and have no extra baggage.</p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Extra bags (optional)"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_EXTRA_BAGS}
            step={1}
            value={value.extraBags}
            error={errors.extraBags}
            hint={`0 to ${MAX_EXTRA_BAGS}, beyond the free allowance. The fee is shown in the summary.`}
            onChange={(e) => setBags(e.target.value)}
          />
          <Input
            label="Weight of each extra bag (kg)"
            type="number"
            inputMode="decimal"
            min={0}
            max={maxBagWeightKg ?? undefined}
            step={0.5}
            value={value.extraBagWeightKg}
            error={errors.extraBagWeightKg}
            disabled={!hasBags}
            hint={
              !hasBags
                ? "Add extra bags first"
                : maxBagWeightKg !== null
                  ? `Up to ${maxBagWeightKg} kg per bag`
                  : undefined
            }
            onChange={(e) => setWeight(e.target.value)}
          />
        </div>
      )}
    </Card>
  );
}