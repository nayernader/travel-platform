"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DeletePostButton } from "@/components/blog/delete-post-button";
import { FormErrors } from "@/components/form-errors";
import { RequireAuth } from "@/components/require-auth";
import { Alert, Badge, ButtonLink, Card, EmptyState, LoadingState, PageContainer, PageHeader, Pagination } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { Page } from "@/lib/types";
import type { MyPostRow } from "@/lib/types-blog";
import { useApi } from "@/lib/use-api";

const SAVED: Record<string, string> = {
  draft: "Your post was saved.",
  deleted: "Your post was deleted.",
};

/** BLG-03: my posts including drafts, with title, status, date, like count and comment count. */
function MyPosts() {
  const params = useSearchParams();
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(SAVED[params.get("saved") ?? ""] ?? null);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const { data, errors, loading, reload } = useApi<Page<MyPostRow>>("/posts/mine", { page });

  return (
    <PageContainer size="md">
      <PageHeader title="My posts" description="Drafts are only visible to you."
        actions={<ButtonLink href="/blog/new">Write a post</ButtonLink>} />
      <div className="mb-4 space-y-3">
        {notice && <Alert tone="success">{notice}</Alert>}
        <FormErrors messages={actionErrors} />
      </div>

      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && !data.items.length && (
        <EmptyState title="You have no posts yet" description="Write about your last trip: save it as a draft or publish it."
          action={<ButtonLink href="/blog/new">Write a post</ButtonLink>} />
      )}

      <div className="space-y-3">
        {data?.items.map((p) => {
          const isPublic = p.status === "PUBLISHED" && !p.hidden;
          return (
            <Card key={p._id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-lg text-slate-900">
                    {isPublic ? <Link href={`/blog/${p._id}`} className="hover:text-brand-700">{p.title}</Link> : p.title}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <Badge tone={p.status === "PUBLISHED" ? "success" : "neutral"}>{p.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                    {p.hidden && <Badge tone="danger">Hidden by an admin</Badge>}
                    <span>{formatDate(p.createdAt)}</span>
                    <span>· {p.likeCount} {p.likeCount === 1 ? "like" : "likes"}</span>
                    <span>· {p.commentCount} {p.commentCount === 1 ? "comment" : "comments"}</span>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <ButtonLink href={`/blog/${p._id}/edit`} variant="outline" size="sm">Edit</ButtonLink>
                  <DeletePostButton postId={p._id} title={p.title}
                    onError={(m) => { setNotice(null); setActionErrors(m); }}
                    onDeleted={() => {
                      setActionErrors([]);
                      setNotice(SAVED.deleted);
                      if (data.items.length === 1 && page > 1) setPage(page - 1);
                      else reload();
                    }} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}
    </PageContainer>
  );
}

export default function MyPostsPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<LoadingState />}>
        <MyPosts />
      </Suspense>
    </RequireAuth>
  );
}
