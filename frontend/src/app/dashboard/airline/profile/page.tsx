"use client";

import { useEffect, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import {
  Alert,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { Airline } from "@/lib/types-airlines";

export default function ProfilePage() {
  const { user } = useAuth();
  const airlineId = user?.providerId;
  if (!airlineId) {
    return (
      <EmptyState
        title="No airline assigned"
        description="Ask an administrator to link your account to an airline."
      />
    );
  }
  return <ProfileLoader id={String(airlineId)} />;
}

function ProfileLoader({ id }: { id: string }) {
  const { data, errors, loading, reload } = useApi<Airline>(`/airlines/${id}`);
  if (loading) return <LoadingState />;
  if (errors) return <FormErrors messages={errors} />;
  if (!data) return null;
  return <ProfileForm airline={data} reload={reload} />;
}

function ProfileForm({ airline, reload }: { airline: Airline; reload: () => void }) {
  const [name, setName] = useState(airline.name);
  const [code, setCode] = useState(airline.code);
  const [description, setDescription] = useState(airline.description ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [filePreview, setFilePreview] = useState<string>();
  const [logoUrlOverride, setLogoUrlOverride] = useState<string | null>();
  const [logoErrors, setLogoErrors] = useState<string[]>([]);
  const [logoMessage, setLogoMessage] = useState<string | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);

  useEffect(() => {
    if (!file) {
      setFilePreview(undefined);
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setFilePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [file]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSaved(false);
    setBusy(true);
    try {
      await api.patch(`/airlines/${airline._id}`, {
        name,
        code: code.toUpperCase(),
        description,
      });
      setSaved(true);
      reload();
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  function pickFile(f: File | null) {
    setLogoErrors([]);
    setLogoMessage(null);
    if (f) {
      if (!["image/jpeg", "image/png"].includes(f.type)) {
        setLogoErrors(["Logo must be a JPG or PNG image."]);
        setFile(null);
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        setLogoErrors(["Logo must be 5 MB or smaller."]);
        setFile(null);
        return;
      }
    }
    setFile(f);
  }

  function clearSelectedFile() {
    setFile(null);
    setFileInputKey((key) => key + 1);
  }

  async function removeLogo() {
    setLogoErrors([]);
    setLogoMessage(null);
    setLogoBusy(true);
    try {
      await api.delete(`/airlines/${airline._id}/logo`);
      setLogoUrlOverride(null);
      setLogoMessage("Logo removed.");
      reload();
    } catch (err) {
      setLogoErrors(errorMessages(err));
    } finally {
      setLogoBusy(false);
    }
  }

  async function uploadLogo() {
    if (!file) return;
    setLogoErrors([]);
    setLogoMessage(null);
    setLogoBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const updated = await api.upload<Airline>(`/airlines/${airline._id}/logo`, form);
      setLogoUrlOverride(updated.logoUrl ?? null);
      setLogoMessage("Logo uploaded.");
      clearSelectedFile();
      reload();
    } catch (err) {
      setLogoErrors(errorMessages(err));
    } finally {
      setLogoBusy(false);
    }
  }

  const savedLogoUrl = logoUrlOverride === undefined ? airline.logoUrl : logoUrlOverride;
  const preview = filePreview ?? savedLogoUrl;

  return (
    <>
      <PageHeader title="Airline profile" description="Name, code and logo of your airline" />
      <div className="space-y-6">
        <Card>
          <CardTitle>Details</CardTitle>
          <form onSubmit={save} className="mt-4 space-y-4">
            <FormErrors messages={errors} />
            {saved && <Alert tone="success">Profile saved.</Alert>}
            <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <Input
              label="Code (IATA, 2-3 letters)"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button type="submit" loading={busy}>
              Save
            </Button>
          </form>
        </Card>

        <Card>
          <CardTitle>Logo</CardTitle>
          <div className="mt-4 space-y-4">
            <FormErrors messages={logoErrors} />
            {logoMessage && <Alert tone="success">{logoMessage}</Alert>}
            <div className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              {preview ? (
                <div className="relative grid h-28 w-28 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Airline logo preview" className="max-h-full max-w-full object-contain" />
                  <button
                    type="button"
                    aria-label={file ? "Remove selected logo" : "Remove airline logo"}
                    title={file ? "Remove selected logo" : "Remove airline logo"}
                    disabled={logoBusy}
                    onClick={file ? clearSelectedFile : removeLogo}
                    className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-600 shadow-md transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-50"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div className="grid h-28 w-28 shrink-0 place-items-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400">
                  <span className="text-center text-xs">No logo<br />uploaded</span>
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {file ? file.name : savedLogoUrl ? "Current airline logo" : "Choose a logo image"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">JPG or PNG, up to 5 MB</p>
                </div>
                <input
                  key={fileInputKey}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                  className="block w-full cursor-pointer text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 file:shadow-sm file:ring-1 file:ring-inset file:ring-slate-200 hover:file:bg-slate-100"
                />
                <Button type="button" loading={logoBusy} disabled={!file} onClick={uploadLogo}>
                  Upload logo
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
