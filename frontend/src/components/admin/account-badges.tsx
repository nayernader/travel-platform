import { Badge } from "@/components/ui";
import type { Role, UserStatus } from "@/lib/types";
import { ROLE_LABELS, STATUS_LABELS } from "@/lib/types-admin";

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={role === "admin" ? "info" : role === "user" ? "neutral" : "brand"}>{ROLE_LABELS[role] ?? role}</Badge>;
}

export function AccountStatusBadge({ status }: { status: UserStatus }) {
  const tone = status === "active" ? "success" : status === "suspended" ? "danger" : "neutral";
  return <Badge tone={tone}>{STATUS_LABELS[status] ?? status}</Badge>;
}
