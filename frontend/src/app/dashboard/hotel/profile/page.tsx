"use client";

import { useRef, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { CitySelect } from "@/components/reference/city-select";
import { CountrySelect } from "@/components/reference/country-select";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
  Select,
  Textarea,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import type { Hotel } from "@/lib/types-hotels";
import { useApi } from "@/lib/use-api";

export default function HotelProfilePage() {
  const { user } = useAuth();
  const hotelId = user?.providerId;
  if (!hotelId) {
    return (
      <EmptyState
        title="No hotel assigned"
        description="Ask an administrator to link your account to a hotel."
      />
    );
  }
  return <ProfileLoader id={String(hotelId)} />;
}

function ProfileLoader({ id }: { id: string }) {
  const { data, errors, loading } = useApi<Hotel>(`/hotels/${id}`);
  if (loading && !data) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  if (!data) return null;
  return <ProfileForm hotel={data} />;
}

/** HTL-01: Hotel profile form (details, city/country pickers, star class, amenities, up to 5 photos). */
function ProfileForm({ hotel: initialHotel }: { hotel: Hotel }) {
  const [hotel, setHotel] = useState(initialHotel);
  const [name, setName] = useState(hotel.name);
  const [address, setAddress] = useState(hotel.address);
  const [country, setCountry] = useState(hotel.country);
  const [city, setCity] = useState(hotel.city);
  const [description, setDescription] = useState(hotel.description ?? "");
  const [starClass, setStarClass] = useState(hotel.starClass ? String(hotel.starClass) : "");
  const [amenitiesText, setAmenitiesText] = useState((hotel.amenities ?? []).join(", "));
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const [files, setFiles] = useState<File[]>([]);
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [photoSaved, setPhotoSaved] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      const amenities = amenitiesText
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean);
      const updated = await api.patch<Hotel>(`/hotels/${hotel._id}`, {
        name,
        address,
        country,
        city,
        description: description || undefined,
        starClass: starClass ? Number(starClass) : undefined,
        amenities,
      });
      setHotel(updated);
      setSaved(true);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  function pickFiles(list: FileList | null) {
    setPhotoErrors([]);
    setPhotoSaved(false);
    setFiles(list ? Array.from(list) : []);
  }

  /** GEN-08 & HTL-01: POST /hotels/:id/photos expects multipart field name "files". */
  async function uploadPhotos() {
    if (!files.length) return;
    setPhotoErrors([]);
    setPhotoSaved(false);
    setPhotoBusy(true);
    try {
      const form = new FormData();
      for (const file of files) {
        form.append("files", file);
      }
      const updated = await api.upload<Hotel>(`/hotels/${hotel._id}/photos`, form);
      setHotel(updated);
      setPhotoSaved(true);
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setPhotoErrors(errorMessages(err));
    } finally {
      setPhotoBusy(false);
    }
  }

  const photos = hotel.photos ?? [];

  return (
    <>
      <PageHeader
        title="Hotel profile"
        description="Name, location, star class, amenities and photos of your hotel"
      />
      <div className="space-y-6">
        <Card>
          <CardTitle>Details</CardTitle>
          <form onSubmit={save} className="mt-4 space-y-4">
            <FormErrors messages={errors} />
            {saved && <Alert tone="success">Hotel profile saved.</Alert>}
            <Input
              label="Hotel name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Address"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <CountrySelect
                value={country}
                required
                onChange={(code) => {
                  setCountry(code);
                  setCity("");
                }}
              />
              <CitySelect
                value={city}
                countryCode={country}
                required
                onChange={(id) => setCity(id)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Star class"
                value={starClass}
                onChange={(e) => setStarClass(e.target.value)}
              >
                <option value="">Not specified</option>
                {[1, 2, 3, 4, 5].map((s) => (
                  <option key={s} value={String(s)}>
                    {s} {s === 1 ? "star" : "stars"}
                  </option>
                ))}
              </Select>
              <Input
                label="Amenities"
                hint="Comma-separated, e.g. WiFi, Pool, Breakfast, Gym"
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
              />
            </div>
            {hotel.amenities?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {hotel.amenities.map((a) => (
                  <Badge key={a} tone="neutral">
                    {a}
                  </Badge>
                ))}
              </div>
            )}
            <Textarea
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button type="submit" loading={busy}>
              Save profile
            </Button>
          </form>
        </Card>

        <Card>
          <CardTitle>Photos ({photos.length} / 5)</CardTitle>
          <p className="mt-1 text-sm text-slate-600">
            Upload up to 5 JPG or PNG photos (max 5 MB each).
          </p>
          <div className="mt-4 space-y-4">
            <FormErrors messages={photoErrors} />
            {photoSaved && <Alert tone="success">Photos uploaded.</Alert>}
            {photos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {photos.map((url, idx) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={`${url}-${idx}`}
                    src={url}
                    alt={`${hotel.name} photo ${idx + 1}`}
                    className="h-28 w-full rounded-lg border border-slate-200 object-cover"
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">No photos uploaded yet.</p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                multiple
                onChange={(e) => pickFiles(e.target.files)}
                className="text-sm text-slate-700"
              />
              <Button
                type="button"
                loading={photoBusy}
                disabled={files.length === 0}
                onClick={uploadPhotos}
              >
                Upload {files.length > 1 ? `(${files.length})` : "photo"}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
