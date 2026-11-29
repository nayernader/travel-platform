"use client";

import { FormErrors } from "@/components/form-errors";
import { LoadingState, Select } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { listOf, type City, type ListOrPage } from "@/lib/types-hotels";

interface CitySelectProps {
  label?: string;
  /** The selected city id (for example "cairo"), or "" when nothing is selected. */
  value: string;
  onChange: (cityId: string, city: City | null) => void;
  /** Show only the cities of one country (ISO code, for example "EG"). */
  countryCode?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

/**
 * HTL-01: city picker. Data comes from GET /api/reference/cities.
 * Used by Members 4, 5 and 7.
 */
export function CitySelect({ label = "City", value, onChange, countryCode, error, required, disabled }: CitySelectProps) {
  const { data, errors, loading } = useApi<ListOrPage<City>>("/reference/cities", { countryCode: countryCode || undefined });
  const cities = listOf(data);

  if (loading) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;

  return (
    <Select
      label={label}
      value={value}
      required={required}
      disabled={disabled}
      error={error}
      onChange={(e) => {
        const id = e.target.value;
        onChange(id, cities.find((c) => c._id === id) ?? null);
      }}
    >
      <option value="">Select a city</option>
      {cities.map((c) => (
        <option key={c._id} value={c._id}>
          {c.name}
        </option>
      ))}
    </Select>
  );
}
