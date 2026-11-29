"use client";

import { FormErrors } from "@/components/form-errors";
import { LoadingState, Select } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { listOf, type Country, type ListOrPage } from "@/lib/types-hotels";

interface CountrySelectProps {
  label?: string;
  /** The selected country code (for example "EG"), or "" when nothing is selected. */
  value: string;
  onChange: (countryCode: string, country: Country | null) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

/**
 * HTL-01: country picker. Data comes from GET /api/reference/countries.
 * Used by Members 4, 5 and 7.
 */
export function CountrySelect({ label = "Country", value, onChange, error, required, disabled }: CountrySelectProps) {
  const { data, errors, loading } = useApi<ListOrPage<Country>>("/reference/countries");
  const countries = listOf(data);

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
        const code = e.target.value;
        onChange(code, countries.find((c) => c._id === code) ?? null);
      }}
    >
      <option value="">Select a country</option>
      {countries.map((c) => (
        <option key={c._id} value={c._id}>
          {c.name}
        </option>
      ))}
    </Select>
  );
}
