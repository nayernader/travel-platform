"use client";

import { AirportCombobox } from "@/components/flights/airport-combobox";
import type { Airport } from "@/lib/types-airlines";

interface AirportSelectProps {
  label?: string;
  /** The selected IATA code, or "" when nothing is selected. */
  value: string;
  onChange: (code: string, airport: Airport | null) => void;
  error?: string;
  required?: boolean;
  /** Hide one airport, e.g. the departure airport in the arrival picker. */
  excludeCode?: string;
}

/**
 * FLT-02: searchable airport picker (IATA code, city, airport name).
 * Data comes from GET /api/reference/airports. Used by Members 2, 3 and 7.
 * Same themed list as the flight search (AirportCombobox), so every airport picker in the app looks the same.
 */
export function AirportSelect({ label = "Airport", value, onChange, error, excludeCode }: AirportSelectProps) {
  return <AirportCombobox label={label} value={value} onChange={onChange} error={error} excludeCode={excludeCode} />;
}