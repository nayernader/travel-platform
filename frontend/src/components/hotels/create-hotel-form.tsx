"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { CitySelect } from "@/components/reference/city-select";
import { CountrySelect } from "@/components/reference/country-select";
import { Alert, Button, Card, CardTitle, Input, Select, Textarea } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";

/** HTL-01 (admin): create a hotel profile (POST /hotels). Member 8 shows it on /admin/providers. */
export function CreateHotelForm({ onCreated }: { onCreated?: () => void }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const [starClass, setStarClass] = useState("");
  const [amenitiesText, setAmenitiesText] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      const amenities = amenitiesText
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean);
      await api.post("/hotels", {
        name,
        address,
        country,
        city,
        ...(description ? { description } : {}),
        ...(starClass ? { starClass: Number(starClass) } : {}),
        ...(amenities.length ? { amenities } : {}),
      });
      setSaved(true);
      setName("");
      setAddress("");
      setCountry("");
      setCity("");
      setDescription("");
      setStarClass("");
      setAmenitiesText("");
      onCreated?.();
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle>Create hotel</CardTitle>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <FormErrors messages={errors} />
        {saved && <Alert tone="success">Hotel created.</Alert>}
        <Input label="Hotel name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Address" required value={address} onChange={(e) => setAddress(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CountrySelect
            value={country}
            required
            onChange={(code) => {
              setCountry(code);
              setCity("");
            }}
          />
          <CitySelect value={city} countryCode={country} required onChange={(id) => setCity(id)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Star class" value={starClass} onChange={(e) => setStarClass(e.target.value)}>
            <option value="">Not specified</option>
            {[1, 2, 3, 4, 5].map((s) => (
              <option key={s} value={String(s)}>
                {s} {s === 1 ? "star" : "stars"}
              </option>
            ))}
          </Select>
          <Input
            label="Amenities"
            hint="Comma-separated, e.g. WiFi, Pool, Breakfast"
            value={amenitiesText}
            onChange={(e) => setAmenitiesText(e.target.value)}
          />
        </div>
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <Button type="submit" loading={busy}>
          Create hotel
        </Button>
      </form>
    </Card>
  );
}
