"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PostCard } from "@/components/blog/post-card";
import { FormErrors } from "@/components/form-errors";
import { Badge, Button, ButtonLink, EmptyState, Input, LoadingState, PageContainer, PageHeader, Pagination } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { loginUrl } from "@/lib/roles";
import type { Page } from "@/lib/types";
import type { PostSummary } from "@/lib/types-blog";
import { useApi } from "@/lib/use-api";

/** BLG-02 browse (newest first), BLG-08 filter by a clicked tag, BLG-09 keyword search. The URL keeps tag, q and page. */
function BlogContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const tag = params.get("tag");
  const q = params.get("q")?.trim() || null;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [keyword, setKeyword] = useState(q ?? "");
  // Keep the box in step with the URL (browser back and forward)
  const [shownQ, setShownQ] = useState(q);
  if (q !== shownQ) {
    setShownQ(q);
    setKeyword(q ?? "");
  }

  const path = q ? "/posts/search" : tag ? `/tags/${encodeURIComponent(tag)}/posts` : "/posts";
  const { data, errors, loading } = useApi<Page<PostSummary>>(path, { q, page });

  function go(next: Record<string, string | null>) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) sp.set(k, v);
    const qs = sp.toString();
    router.push(`/blog${qs ? `?${qs}` : ""}`);
  }

  const filtered = !!(q || tag);
  const description = q ? `Results for "${q}"` : tag ? `Posts tagged #${tag}` : "Tips and trips from our travellers";

  return (
    <PageContainer size="md">
      <PageHeader
        title="Travel stories"
        description={description}
        actions={user && (
          <>
            <ButtonLink href="/blog/mine" variant="outline">My posts</ButtonLink>
            <ButtonLink href="/blog/new">Write a post</ButtonLink>
          </>
        )}
      />

      <form
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: keyword.trim() || null });
        }}
      >
        <Input className="flex-1" label="Search posts" placeholder="Title, tag or author" value={keyword}
          onChange={(e) => setKeyword(e.target.value)} />
        <div className="flex gap-2">
          <Button type="submit">Search</Button>
          {filtered && (
            <Button type="button" variant="outline" onClick={() => { setKeyword(""); go({}); }}>Clear</Button>
          )}
        </div>
      </form>

      {tag && !q && (
        <p className="mb-4 flex items-center gap-2 text-sm text-slate-600">
          Filtered by <Badge tone="brand">#{tag}</Badge>
        </p>
      )}

      {loading && <LoadingState />}
      {errors && <FormErrors messages={errors} />}
      {data && !data.items.length && (
        filtered ? (
          <EmptyState title="No results" description="Try another keyword or tag, or browse all posts."
            action={<Button variant="outline" onClick={() => { setKeyword(""); go({}); }}>Show all posts</Button>} />
        ) : (
          <EmptyState title="No posts yet" description="Be the first to share a travel story."
            action={user ? <ButtonLink href="/blog/new">Write a post</ButtonLink> : <ButtonLink href={loginUrl("/blog/new")}>Log in to write</ButtonLink>} />
        )
      )}

      <div className="space-y-4">
        {data?.items.map((p) => (
          <PostCard key={p._id} post={p} onTag={(t) => { setKeyword(""); go({ tag: t }); }} />
        ))}
      </div>

      {data && (
        <Pagination page={data.page} total={data.total} onPageChange={(n) => go({ tag, q, page: String(n) })} />
      )}
    </PageContainer>
  );
}

export default function BlogPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <BlogContent />
    </Suspense>
  );
}
