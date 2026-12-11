"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { StoryCard } from "@/components/blog/story-card";
import { FormErrors } from "@/components/form-errors";
import { SearchHero } from "@/components/search-hero";
import { Button, ButtonLink, CardsSkeleton, EmptyState, LoadingState, PageContainer, Pagination } from "@/components/ui";
import { MEDIA } from "@/lib/media";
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
  // Popular tags: the most used tags among the posts on this page
  const counts = new Map<string, number>();
  for (const p of data?.items ?? []) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const popular = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t]) => t);
  const pickTag = (t: string) => { setKeyword(""); go({ tag: t }); };
  // The newest post is shown big on the first page of all posts
  const featureFirst = !filtered && page === 1;

  return (
    <PageContainer>
      <SearchHero
        photo={MEDIA.tile("stories")}
        eyebrow="Travel stories"
        title={<>Tips and trips from <em className="text-accent-300">our travellers</em></>}
        text="Read real stories, like and comment, and share your own trip."
        actions={user && (
          <>
            <ButtonLink href="/blog/mine" variant="outline" size="sm" className="!border-accent-300/60 !bg-transparent !text-cream hover:!bg-white/10">
              My posts
            </ButtonLink>
            <ButtonLink href="/blog/new" size="sm" className="!bg-accent-300 !text-night-900 hover:!bg-accent-100">✎ Write a post</ButtonLink>
          </>
        )}
      >
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: keyword.trim() || null });
          }}
        >
          <label className="sr-only" htmlFor="blog-search">Search posts</label>
          <input id="blog-search" value={keyword} onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search by title, tag or author"
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500" />
          <div className="flex gap-2">
            <Button type="submit">Search</Button>
            {filtered && (
              <Button type="button" variant="outline" onClick={() => { setKeyword(""); go({}); }}>Clear</Button>
            )}
          </div>
        </form>
        {(popular.length > 0 || tag) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">{tag && !q ? "Showing" : "Popular tags:"}</span>
            {tag && !q && !popular.includes(tag) && (
              <span className="rounded-full bg-brand-600 px-3 py-1 text-cream">#{tag}</span>
            )}
            {popular.map((t) => (
              <button key={t} type="button" onClick={() => pickTag(t)}
                className={`rounded-full px-3 py-1 transition ${
                  t === tag ? "bg-brand-600 text-cream" : "border border-slate-200 text-slate-600 hover:border-brand-300 hover:text-brand-700"
                }`}>
                #{t}
              </button>
            ))}
          </div>
        )}
      </SearchHero>

      {(q || tag) && (
        <p className="mb-4 text-sm text-slate-600">{q ? `Results for "${q}"` : `Posts tagged #${tag}`}</p>
      )}

      {loading && <CardsSkeleton count={6} grid label="Loading stories" />}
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

      {data && data.items.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((p, i) => (
            <StoryCard key={p._id} post={p} featured={featureFirst && i === 0} onTag={pickTag} />
          ))}
        </div>
      )}

      {data && (
        <div className="mt-6">
          <Pagination page={data.page} total={data.total} onPageChange={(n) => go({ tag, q, page: String(n) })} />
        </div>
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