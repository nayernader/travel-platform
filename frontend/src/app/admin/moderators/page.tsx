"use client";

import { useState } from "react";
import { AccountStatusBadge } from "@/components/admin/account-badges";
import { AccountStatusButton } from "@/components/admin/account-status-button";
import { ProviderPicker } from "@/components/admin/provider-picker";
import { FormErrors } from "@/components/form-errors";
import { Alert, Button, Card, CardTitle, EmptyState, Input, LoadingState, PageHeader, Pagination, Select } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { AdminAccount, CreatedModerator } from "@/lib/types-admin";
import { useApi } from "@/lib/use-api";

type ModRole = "airline_moderator" | "hotel_moderator";

interface FieldErrors {
  name?: string;
  email?: string;
  providerId?: string;
  temporaryPassword?: string;
}

/** ACC-13: create an airline or hotel moderator linked to exactly one provider, with a temporary password. */
function CreateModeratorForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ModRole>("airline_moderator");
  const [providerId, setProviderId] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [created, setCreated] = useState<CreatedModerator | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setCreated(null);
    const fe: FieldErrors = {};
    if (name.trim().length < 2) fe.name = "Name must have at least 2 characters";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) fe.email = "Enter a valid email";
    if (!providerId) fe.providerId = `Choose the ${role === "airline_moderator" ? "airline" : "hotel"}`;
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      fe.temporaryPassword = "At least 8 characters with a letter and a digit";
    }
    setFieldErrors(fe);
    if (Object.values(fe).some(Boolean)) return;

    setBusy(true);
    try {
      const res = await api.post<CreatedModerator>("/admin/moderators", {
        name: name.trim(), email: email.trim(), role, providerId, temporaryPassword: password,
      });
      setCreated(res);
      setName("");
      setEmail("");
      setPassword("");
      setProviderId("");
      onCreated();
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle>Create a moderator</CardTitle>
      <p className="mt-1 text-sm text-slate-600">The moderator must change the temporary password at the first login. Give it to them privately.</p>
      <form className="mt-4 space-y-4" onSubmit={submit} noValidate>
        <FormErrors messages={errors} />
        {created && (
          <Alert tone="success" title="Moderator created">
            {created.name} ({created.email}) now manages {created.providerName}.
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" required value={name} error={fieldErrors.name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" type="email" required value={email} error={fieldErrors.email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <Select label="Role" value={role} onChange={(e) => { setRole(e.target.value as ModRole); setProviderId(""); }}>
          <option value="airline_moderator">Airline moderator</option>
          <option value="hotel_moderator">Hotel moderator</option>
        </Select>
        <ProviderPicker key={role} type={role === "airline_moderator" ? "airline" : "hotel"} value={providerId}
          error={fieldErrors.providerId} onChange={setProviderId} />
        <Input label="Temporary password" type="text" autoComplete="off" required value={password}
          error={fieldErrors.temporaryPassword} hint="At least 8 characters with a letter and a digit"
          onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" loading={busy}>Create moderator</Button>
      </form>
    </Card>
  );
}

/** ACC-15: the moderator accounts, with suspend and reactivate. */
export default function AdminModeratorsPage() {
  const [role, setRole] = useState<ModRole>("airline_moderator");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const { data, errors, loading, reload } = useApi<Page<AdminAccount>>("/admin/accounts", { role, page });

  return (
    <div className="space-y-6">
      <PageHeader title="Moderators" description="Airline and hotel moderators. A suspended moderator cannot log in." />
      <CreateModeratorForm onCreated={() => { if (page === 1) reload(); else setPage(1); }} />

      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-xl text-slate-900">Moderator accounts</h2>
          <Select label="Show" value={role} onChange={(e) => { setRole(e.target.value as ModRole); setPage(1); }}>
            <option value="airline_moderator">Airline moderators</option>
            <option value="hotel_moderator">Hotel moderators</option>
          </Select>
        </div>
        <div className="mb-4 space-y-3">
          {notice && <Alert tone="success">{notice}</Alert>}
          <FormErrors messages={actionErrors} />
        </div>
        {loading && <LoadingState />}
        {errors && <FormErrors messages={errors} />}
        {data && !data.items.length && (
          <EmptyState title="No moderators yet" description="Create one with the form above." />
        )}
        {data && data.items.length > 0 && (
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((m) => (
                  <tr key={m._id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{m.name}</td>
                    <td className="px-4 py-3 text-slate-600">{m.email}</td>
                    <td className="px-4 py-3"><AccountStatusBadge status={m.status} /></td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(m.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <AccountStatusButton account={m}
                          onError={(msgs) => { setNotice(null); setActionErrors(msgs); }}
                          onDone={(_, message) => { setActionErrors([]); setNotice(message); reload(); }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
        {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}
      </section>
    </div>
  );
}
