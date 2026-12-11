"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { TagList } from "@/components/blog/tag-list";
import { FormErrors } from "@/components/form-errors";
import { useCountryNames } from "@/components/itineraries/use-country-names";
import { ButtonLink, Card, CardTitle, EmptyState, LoadingState, PageContainer, PageHeader, Pagination } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { AuthorPage } from "@/lib/types-blog";
import { useApi } from "@/lib/use-api";

/** BLG-12: public author page with name, join date, published posts and public itineraries. */
/** Client part of the author page (pagination); page.tsx renders the first page on the server. */
export function AuthorClient({ initial }: { initial: AuthorPage | null }) {
  const { id } = useParams<{ id: string }>();
  const [postsPage, setPostsPage] = useState(1);
  const [itinerariesPage, setItinerariesPage] = useState(1);
  const fetched = useApi<AuthorPage>(`/authors/${id}`, { postsPage, itinerariesPage });
  // REN: first page comes from the server cache (initial) until the browser has fresh data
  const firstPage = postsPage === 1 && itinerariesPage === 1;
  const data = fetched.data ?? (fetched.errors || !firstPage ? undefined : initial ?? undefined);
  const { errors, loading } = fetched;
  const { namesOf } = useCountryNames();

  if (loading && !data) return <PageContainer size="md"><LoadingState /></PageContainer>;
  if (errors || !data) {
    return (
      <PageContainer size="md">
        <div className="space-y-4">
          <FormErrors messages={errors ?? ["Author not found"]} />
          <ButtonLink href="/blog" variant="outline">Back to the blog</ButtonLink>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="md">
      <PageHeader title={data.name} description={`Member since ${formatDate(data.joinedAt)}`} />

      <section>
        <h2 className="text-xl text-slate-900">Posts ({data.posts.total})</h2>
        <div className="mt-4 space-y-3">
          {!data.posts.items.length && (
            <EmptyState title="No published posts yet" description="Browse other travel stories in the meantime."
              action={<ButtonLink href="/blog" variant="outline">Go to the blog</ButtonLink>} />
          )}
          {data.posts.items.map((p) => (
            <Card key={p._id}>
              <Link href={`/blog/${p._id}`}><h3 className="text-lg text-slate-900 hover:text-brand-700">{p.title}</h3></Link>
              <p className="mt-1 text-sm text-slate-500">
                {formatDate(p.createdAt)} · {p.likeCount} {p.likeCount === 1 ? "like" : "likes"} · {p.commentCount} {p.commentCount === 1 ? "comment" : "comments"}
              </p>
              <TagList tags={p.tags} className="mt-3" />
            </Card>
          ))}
        </div>
        <Pagination page={data.posts.page} total={data.posts.total} onPageChange={setPostsPage} />
      </section>

      <section className="mt-10">
        <h2 className="text-xl text-slate-900">Public itineraries ({data.itineraries.total})</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {!data.itineraries.items.length && (
            <div className="sm:col-span-2">
              <EmptyState title="No public itineraries yet" description="Find trip ideas from other travellers."
                action={<ButtonLink href="/explore" variant="outline">Explore itineraries</ButtonLink>} />
            </div>
          )}
          {data.itineraries.items.map((it) => (
            <Link key={it._id} href={`/explore/${it._id}`} className="block">
              <Card className="h-full hover:border-brand-300">
                <CardTitle>{it.title}</CardTitle>
                <p className="mt-1 text-sm text-slate-500">
                  {it.countries?.length ? namesOf(it.countries) : "Trip"}
                  {it.startDate ? ` · from ${formatDate(it.startDate)}` : ""}
                </p>
              </Card>
            </Link>
          ))}
        </div>
        <Pagination page={data.itineraries.page} total={data.itineraries.total} onPageChange={setItinerariesPage} />
      </section>
    </PageContainer>
  );
}
