"use client";

import { useState } from "react";
import { CreateAirlineForm } from "@/components/airlines/create-airline-form";
import { FormErrors } from "@/components/form-errors";
import { CreateHotelForm } from "@/components/hotels/create-hotel-form";
import { Alert, Badge, Button, Card, CardTitle, ConfirmDialog, EmptyState, Input, LoadingState, PageHeader, Pagination } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import type { Page } from "@/lib/types";
import type { AdminProvider, ProviderStatusResult, ProviderType } from "@/lib/types-admin";
import { useApi } from "@/lib/use-api";

interface Pending {
  id: string;
  name: string;
  activate: boolean;
}

function resultMessage(r: ProviderStatusResult) {
  const what = r.isActive ? "reactivated" : "deactivated";
  return `${r.name} was ${what}. Notified ${r.notifiedModerators} moderator(s) and ${r.notifiedTravellers} traveller(s).`;
}

/** Used only if the provider list cannot be loaded: deactivate or reactivate by id. */
function ByIdForm({ type, onAsk }: { type: ProviderType; onAsk: (p: Pending) => void }) {
  const [id, setId] = useState("");
  const [error, setError] = useState<string>();
  const check = () => {
    if (!/^[a-f0-9]{24}$/i.test(id.trim())) {
      setError(`Paste the ${type} id (24 characters)`);
      return false;
    }
    setError(undefined);
    return true;
  };
  return (
    <Card>
      <CardTitle>Deactivate or reactivate by id</CardTitle>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input className="flex-1" label={`${type === "airline" ? "Airline" : "Hotel"} id`} value={id} error={error}
          onChange={(e) => setId(e.target.value)} />
        <div className="flex gap-2">
          <Button variant="danger" onClick={() => check() && onAsk({ id: id.trim(), name: `this ${type}`, activate: false })}>Deactivate</Button>
          <Button variant="outline" onClick={() => check() && onAsk({ id: id.trim(), name: `this ${type}`, activate: true })}>Reactivate</Button>
        </div>
      </div>
    </Card>
  );
}

/**
 * ACC-15: deactivate and reactivate an airline or hotel (hidden from search, cannot be booked;
 * Confirmed bookings stay valid). FLT-01 and HTL-01: create one with the forms from Members 2 and 4.
 */
export default function AdminProvidersPage() {
  const [type, setType] = useState<ProviderType>("airline");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const { data, errors, loading, reload } = useApi<Page<AdminProvider>>("/admin/providers", { type, search: query || undefined, page });

  function switchType(t: ProviderType) {
    setType(t);
    setPage(1);
    setSearch("");
    setQuery("");
    setShowCreate(false);
  }

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    setActionErrors([]);
    setNotice(null);
    try {
      const res = await api.patch<ProviderStatusResult>(
        `/admin/providers/${type}/${pending.id}/${pending.activate ? "reactivate" : "deactivate"}`,
      );
      setNotice(resultMessage(res));
      reload();
    } catch (err) {
      setActionErrors(errorMessages(err));
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const label = type === "airline" ? "airline" : "hotel";

  return (
    <div className="space-y-6">
      <PageHeader title="Airlines and hotels"
        description="A deactivated provider is hidden from search and cannot be booked. Confirmed bookings stay valid."
        actions={<Button onClick={() => setShowCreate((s) => !s)} variant={showCreate ? "outline" : "primary"}>
          {showCreate ? "Close form" : `Create ${label}`}
        </Button>} />

      <div className="flex gap-2" role="tablist">
        <Button role="tab" aria-selected={type === "airline"} variant={type === "airline" ? "primary" : "outline"} size="sm"
          onClick={() => switchType("airline")}>Airlines</Button>
        <Button role="tab" aria-selected={type === "hotel"} variant={type === "hotel" ? "primary" : "outline"} size="sm"
          onClick={() => switchType("hotel")}>Hotels</Button>
      </div>

      {showCreate && (type === "airline"
        ? <CreateAirlineForm onCreated={reload} />
        : <CreateHotelForm onCreated={reload} />)}

      <div className="space-y-3">
        {notice && <Alert tone="success">{notice}</Alert>}
        <FormErrors messages={actionErrors} />
      </div>

      <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); setPage(1); }}>
        <Input className="flex-1" label={`Search ${label}s`} placeholder="Name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button type="submit">Search</Button>
      </form>

      {loading && <LoadingState />}
      {errors && (
        <>
          <FormErrors messages={errors} />
          <ByIdForm key={type} type={type} onAsk={setPending} />
        </>
      )}
      {data && !data.items.length && (
        <EmptyState title={query ? "No results" : `No ${label}s yet`}
          description={query ? "Try another name." : `Create the first ${label} with the button above.`}
          action={query ? <Button variant="outline" onClick={() => { setSearch(""); setQuery(""); }}>Clear search</Button>
            : <Button onClick={() => setShowCreate(true)}>Create {label}</Button>} />
      )}
      {data && data.items.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">{type === "airline" ? "Code" : "City"}</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 text-slate-600">{type === "airline" ? p.code ?? "-" : [p.city, p.country].filter(Boolean).join(", ") || "-"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={p.isActive ? "success" : "danger"}>{p.isActive ? "Active" : "Deactivated"}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      {p.isActive ? (
                        <Button size="sm" variant="danger" onClick={() => setPending({ id: p._id, name: p.name, activate: false })}>Deactivate</Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => setPending({ id: p._id, name: p.name, activate: true })}>Reactivate</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}

      <ConfirmDialog open={!!pending} danger={!pending?.activate} loading={busy} onConfirm={confirm} onCancel={() => setPending(null)}
        title={pending?.activate ? `Reactivate ${pending.name}?` : `Deactivate ${pending?.name}?`}
        confirmLabel={pending?.activate ? "Reactivate" : "Deactivate"}
        message={pending?.activate
          ? "It appears in search again and can be booked. Its moderators and affected travellers are notified."
          : "It is hidden from search and cannot be booked. Confirmed bookings stay valid. Its moderators and affected travellers are notified."} />
    </div>
  );
}
