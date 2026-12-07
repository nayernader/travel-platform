"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AccountStatusBadge, RoleBadge } from "@/components/admin/account-badges";
import { AccountStatusButton } from "@/components/admin/account-status-button";
import { ResetPasswordButton } from "@/components/admin/reset-password-button";
import { FormErrors } from "@/components/form-errors";
import { Alert, Button, Card, EmptyState, Input, LoadingState, PageHeader, Pagination, Select } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { Page } from "@/lib/types";
import { ROLE_LABELS, STATUS_LABELS, type AdminAccount } from "@/lib/types-admin";
import { useApi } from "@/lib/use-api";

interface Filters {
  search: string;
  role: string;
  status: string;
}

const EMPTY: Filters = { search: "", role: "", status: "" };

/** ACC-14: all accounts, search by name or email, filter by role and status. ACC-16: suspend and reactivate. */
export default function AdminAccountsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AccountsContent />
    </Suspense>
  );
}

function AccountsContent() {
  // ?role= and ?status= open the list already filtered (links from the admin overview)
  const params = useSearchParams();
  const initial: Filters = { search: "", role: params.get("role") ?? "", status: params.get("status") ?? "" };
  const [form, setForm] = useState<Filters>(initial);
  const [filters, setFilters] = useState<Filters>(initial);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const { data, errors, loading, reload } = useApi<Page<AdminAccount>>("/admin/accounts", { ...filters, page });

  const filtered = !!(filters.search || filters.role || filters.status);

  function apply(next: Filters) {
    setFilters({ ...next, search: next.search.trim() });
    setPage(1);
  }

  return (
    <div>
      <PageHeader title="Accounts" description="Every traveller, moderator and admin. Suspended accounts cannot log in." />

      <Card className="mb-6">
        <form className="grid gap-4 sm:grid-cols-4 sm:items-end" onSubmit={(e) => { e.preventDefault(); apply(form); }}>
          <Input className="sm:col-span-2" label="Search" placeholder="Name or email" value={form.search}
            onChange={(e) => setForm({ ...form, search: e.target.value })} />
          <Select label="Role" value={form.role} onChange={(e) => { setForm({ ...form, role: e.target.value }); apply({ ...filters, role: e.target.value }); }}>
            <option value="">All roles</option>
            {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
          <Select label="Status" value={form.status} onChange={(e) => { setForm({ ...form, status: e.target.value }); apply({ ...filters, status: e.target.value }); }}>
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
          <div className="flex gap-2 sm:col-span-4">
            <Button type="submit">Search</Button>
            {filtered && <Button type="button" variant="outline" onClick={() => { setForm(EMPTY); apply(EMPTY); }}>Clear</Button>}
          </div>
        </form>
      </Card>

      <div className="mb-4 space-y-3">
        {notice && <Alert tone="success">{notice}</Alert>}
        <FormErrors messages={actionErrors} />
      </div>

      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && !data.items.length && (
        <EmptyState title="No accounts found" description={filtered ? "Try another name, email, role or status." : "Accounts appear here when people register."}
          action={filtered ? <Button variant="outline" onClick={() => { setForm(EMPTY); apply(EMPTY); }}>Clear filters</Button> : undefined} />
      )}

      {data && data.items.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((a) => (
                <tr key={a._id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{a.name}</td>
                  <td className="px-4 py-3 text-slate-600">{a.email}</td>
                  <td className="px-4 py-3"><RoleBadge role={a.role} /></td>
                  <td className="px-4 py-3"><AccountStatusBadge status={a.status} /></td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(a.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <AccountStatusButton account={a}
                        onError={(m) => { setNotice(null); setActionErrors(m); }}
                        onDone={(_, message) => { setActionErrors([]); setNotice(message); reload(); }} />
                      {/* ACC-07a (Member 1) */}
                      <ResetPasswordButton account={a} onError={(m) => { setNotice(null); setActionErrors(m); }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}
    </div>
  );
}
