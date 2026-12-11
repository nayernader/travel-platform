"use client";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { CitySelect } from "@/components/reference/city-select";
import { CountrySelect } from "@/components/reference/country-select";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  FileDrop,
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
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [photoMessage, setPhotoMessage] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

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

  /** The first photo is the cover (search cards and the hotel page show it first), so the cover is just the order. */
  async function savePhotoOrder(list: string[], message: string) {
    setPhotoErrors([]);
    setPhotoSaved(false);
    setPhotoBusy(true);
    try {
      const updated = await api.patch<Hotel>(`/hotels/${hotel._id}`, { photos: list });
      setHotel(updated);
      setPhotoMessage(message);
      setPhotoSaved(true);
    } catch (err) {
      setPhotoErrors(errorMessages(err));
    } finally {
      setPhotoBusy(false);
    }
  }

  function makeCover(url: string) {
    const rest = (hotel.photos ?? []).filter((u) => u !== url);
    void savePhotoOrder([url, ...rest], "Cover photo changed.");
  }

  async function removePhoto() {
    if (!removing) return;
    await savePhotoOrder((hotel.photos ?? []).filter((u) => u !== removing), "Photo removed.");
    setRemoving(null);
  }

  /** Uploads one photo and puts it first, so it becomes the cover. It still counts in the 5. */
  async function uploadCover() {
    if (!coverFile) return;
    setPhotoErrors([]);
    setPhotoSaved(false);
    setPhotoBusy(true);
    try {
      const before = hotel.photos ?? [];
      const form = new FormData();
      form.append("files", coverFile);
      const uploaded = await api.upload<Hotel>(`/hotels/${hotel._id}/photos`, form);
      const added = (uploaded.photos ?? []).filter((u) => !before.includes(u));
      const updated = await api.patch<Hotel>(`/hotels/${hotel._id}`, {
        photos: [...added, ...(uploaded.photos ?? []).filter((u) => !added.includes(u))],
      });
      setHotel(updated);
      setCoverFile(null);
      setPhotoMessage("Cover photo uploaded.");
      setPhotoSaved(true);
    } catch (err) {
      setPhotoErrors(errorMessages(err));
    } finally {
      setPhotoBusy(false);
    }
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
      setPhotoMessage(updated.photos?.length === files.length ? "Photos uploaded. The first one is your cover." : "Photos uploaded.");
      setPhotoSaved(true);
      setFiles([]);
    } catch (err) {
      setPhotoErrors(errorMessages(err));
    } finally {
      setPhotoBusy(false);
    }
  }

  const photos = hotel.photos ?? [];
  const cover = photos[0];
  const gallery = photos.slice(1);
  const left = Math.max(0, 5 - photos.length);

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
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Photos</CardTitle>
              <p className="mt-1 text-sm text-slate-600">
                One cover photo and a gallery. Up to 5 JPG or PNG photos in total, cover included (max 5 MB each).
              </p>
            </div>
            <Badge tone={left === 0 ? "warning" : "brand"}>{photos.length} / 5 used</Badge>
          </div>

          <div className="mt-4 space-y-6">
            <FormErrors messages={photoErrors} />
            {photoSaved && <Alert tone="success">{photoMessage}</Alert>}

            {/* Cover */}
            <section className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-accent-300 bg-sand">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt={`${hotel.name} cover`} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-sm text-stone-500">No cover photo yet</div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-accent-300 px-3 py-1 text-xs font-semibold text-night-900 shadow">
                  Cover photo
                </span>
              </div>
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  The cover is the first photo guests see in search results and at the top of your hotel page.
                </p>
                <FileDrop
                  onFiles={(list) => { setPhotoErrors([]); setPhotoSaved(false); setCoverFile(list[0] ?? null); }}
                  disabled={left === 0 || photoBusy}
                  hint={left === 0 ? "All 5 photos are used. Remove one, or make a gallery photo the cover." : "One JPG or PNG · up to 5 MB"}
                  selected={coverFile ? `${coverFile.name} ready` : null}
                />
                <Button type="button" loading={photoBusy} disabled={!coverFile} onClick={uploadCover}>
                  {cover ? "Upload new cover" : "Upload cover"}
                </Button>
              </div>
            </section>

            {/* Gallery */}
            <section className="space-y-3 border-t border-slate-100 pt-5">
              <h3 className="text-base font-semibold text-night-900">Gallery ({gallery.length})</h3>
              {gallery.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {gallery.map((url, idx) => (
                    <figure key={`${url}-${idx}`} className="group overflow-hidden rounded-lg border border-slate-200 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={`${hotel.name} photo ${idx + 2}`} className="h-28 w-full object-cover" />
                      <figcaption className="flex items-center justify-between gap-1 p-1.5">
                        <button type="button" disabled={photoBusy} onClick={() => makeCover(url)}
                          className="rounded px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-50">
                          Make cover
                        </button>
                        <button type="button" disabled={photoBusy} onClick={() => setRemoving(url)}
                          className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                          Remove
                        </button>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600">No gallery photos yet.</p>
              )}
              {cover && (
                <button type="button" disabled={photoBusy} onClick={() => setRemoving(cover)}
                  className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50">
                  Remove the cover photo
                </button>
              )}
              <FileDrop multiple onFiles={pickFiles} disabled={left === 0 || photoBusy}
                hint={left === 0 ? "All 5 photos are used." : `JPG or PNG · up to 5 MB · ${left} of 5 left`}
                selected={files.length ? `${files.length} ${files.length === 1 ? "photo" : "photos"} ready to upload` : null} />
              <Button
                type="button"
                variant="outline"
                loading={photoBusy}
                disabled={files.length === 0}
                onClick={uploadPhotos}
              >
                Add to gallery {files.length > 1 ? `(${files.length})` : ""}
              </Button>
            </section>
          </div>
        </Card>

        <ConfirmDialog
          open={!!removing}
          title="Remove this photo?"
          message={removing === cover ? "This is your cover. The next gallery photo becomes the cover." : "It will no longer show on your hotel page."}
          confirmLabel="Remove photo"
          danger
          loading={photoBusy}
          onConfirm={removePhoto}
          onCancel={() => setRemoving(null)}
        />
      </div>
    </>
  );
}