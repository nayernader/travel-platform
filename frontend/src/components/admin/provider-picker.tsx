"use client";

import { useState } from "react";
import { Input, Select } from "@/components/ui";
import type { Page } from "@/lib/types";
import type { AdminProvider, ProviderType } from "@/lib/types-admin";
import { useApi } from "@/lib/use-api";

/**
 * Pick the ONE airline or hotel a moderator manages (ACC-13).
 * Lists providers from GET /admin/providers; if that list is not available it asks for the id instead.
 */
export function ProviderPicker({ type, value, onChange, error }: {
  type: ProviderType;
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const [search, setSearch] = useState("");
  const { data, errors, loading } = useApi<Page<AdminProvider>>("/admin/providers", { type, search: search.trim() || undefined });
  const label = type === "airline" ? "Airline" : "Hotel";

  if (errors) {
    return (
      <Input label={`${label} id`} required value={value} error={error}
        hint={`The ${type} list could not be loaded (${errors[0]}). Paste the ${type} id instead.`}
        onChange={(e) => onChange(e.target.value.trim())} />
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Input label={`Find ${type}`} placeholder="Type a name" value={search} onChange={(e) => { setSearch(e.target.value); onChange(""); }} />
      <Select label={label} required value={value} error={error} disabled={loading}
        hint={data && data.total > data.items.length ? `Showing ${data.items.length} of ${data.total}: type to narrow down.` : undefined}
        onChange={(e) => onChange(e.target.value)}>
        <option value="">{loading ? "Loading…" : data?.items.length ? `Choose an ${type === "airline" ? "airline" : "hotel"}` : `No ${type}s found`}</option>
        {data?.items.map((p) => (
          <option key={p._id} value={p._id}>
            {p.name}{p.code ? ` (${p.code})` : ""}{p.isActive === false ? " - deactivated" : ""}
          </option>
        ))}
      </Select>
    </div>
  );
}
