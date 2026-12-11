"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Comments } from "@/components/blog/comments";
import { LikeButton } from "@/components/blog/like-button";
import { TagList } from "@/components/blog/tag-list";
import { FormErrors } from "@/components/form-errors";
import { ReportButton } from "@/components/report-button";
import { Alert, Badge, ButtonLink, LoadingState, PageContainer } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { formatDate } from "@/lib/format";
import type { OwnPost, PostDetail } from "@/lib/types-blog";
import { useApi } from "@/lib/use-api";
import { AttachedItineraryCard } from "@/components/blog/attached-itinerary";


/** BLG-10: every image keeps its whole shape in the same 4:3 frame (1 image or many); click opens it full size. */
function Images({ images }: { images: string[] }) {
  if (!images.length) return null;
  return (
    <div className={`mt-6 grid gap-3 ${images.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {images.map((url) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" title="Open full size"
          className="group block overflow-hidden rounded-xl bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="aspect-[4/3] w-full object-contain transition duration-300 group-hover:scale-[1.02]" />
        </a>
      ))}
    </div>
  );
}

/**
 * GEN-10: a hidden post (or a draft) is not public. Its author still sees it here, with a badge,
 * through GET /posts/mine/:id.
 */
function OwnerView({ id }: { id: string }) {
  const { user } = useAuth();
  const { data, errors, loading } = useApi<OwnPost>(`/posts/mine/${id}`);
  if (loading) return <LoadingState />;
  if (errors || !data) return <NotFound />;
  return (
    <article>
      <div className="mb-4 flex flex-wrap gap-2">
        {data.hidden && <Badge tone="danger">Hidden by an admin</Badge>}
        {data.status === "DRAFT" && <Badge>Draft</Badge>}
      </div>
      <Alert tone="warning">
        {data.hidden
          ? "An admin hid this post. Only you and the admins can see it."
          : "This is a draft. Only you can see it until you publish it."}
      </Alert>
      <h1 className="mt-6 text-3xl text-slate-900 sm:text-4xl">{data.title}</h1>
      <p className="mt-2 text-sm text-slate-500">{user?.name} · {formatDate(data.createdAt)} · {data.likes.length} likes · {data.commentCount} comments</p>
      <TagList tags={data.tags} className="mt-4" />
      <Images images={data.images} />
      <div className="mt-6 whitespace-pre-line text-lg leading-relaxed text-slate-800">{data.body}</div>
      <div className="mt-8"><ButtonLink href={`/blog/${data._id}/edit`} variant="outline">Edit post</ButtonLink></div>
    </article>
  );
}

function NotFound() {
  return (
    <div className="space-y-4">
      <FormErrors messages={["Post not found"]} />
      <ButtonLink href="/blog" variant="outline">Back to the blog</ButtonLink>
    </div>
  );
}

/** BLG-02 post page: title, author, date, body, tags, images, like count and comments. */
function PostView({ initial }: { initial: PostDetail | null }) {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  // REN: the server already rendered the cached post (initial); the browser refreshes it (likes, comments)
  const fetched = useApi<PostDetail>(`/posts/${id}`);
  const data = fetched.data ?? (fetched.errors ? undefined : initial ?? undefined);
  const [commentDelta, setCommentDelta] = useState(0);
  const [actionErrors, setActionErrors] = useState<string[]>([]);

  if (!data && (fetched.loading || authLoading)) return <LoadingState />;
  if (!data) return user ? <OwnerView id={id} /> : <NotFound />;

  const mine = !!user && data.authorId === user.id;
  const comments = data.commentCount + commentDelta;

  return (
    <article>
      <Link href="/blog" className="text-sm text-slate-500 hover:underline">← All stories</Link>
      <h1 className="mt-3 text-3xl text-slate-900 sm:text-4xl">{data.title}</h1>
      <p className="mt-2 text-sm text-slate-500">
        {data.authorId ? (
          <Link href={`/authors/${data.authorId}`} className="font-medium text-slate-700 hover:underline">{data.author ?? "Unknown author"}</Link>
        ) : (
          data.author ?? "Unknown author"
        )}
        {" · "}{formatDate(data.createdAt)}
        {" · "}{comments} {comments === 1 ? "comment" : "comments"}
      </p>
      <TagList tags={data.tags} className="mt-4" />
      <Images images={data.images} />
      <div className="mt-6 whitespace-pre-line text-lg leading-relaxed text-slate-800">{data.body}</div>
            {data.itinerary && <AttachedItineraryCard itinerary={data.itinerary} />}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <LikeButton key={user?.id ?? "guest"} postId={data._id} initialCount={data.likeCount} onError={setActionErrors} />
        <div className="flex gap-2">
          {mine ? (
            <ButtonLink href={`/blog/${data._id}/edit`} variant="outline" size="sm">Edit post</ButtonLink>
          ) : (
            <ReportButton type="post" id={data._id} />
          )}
        </div>
      </div>
      <div className="mt-3"><FormErrors messages={actionErrors} /></div>

      <Comments postId={data._id} onCountChange={(d) => setCommentDelta((c) => c + d)} />
    </article>
  );
}

/** Client part of the post page (like, comment, report, edit); page.tsx renders it on the server first. */
export function PostClient({ initial }: { initial: PostDetail | null }) {
  return (
    <PageContainer size="md">
      <PostView initial={initial} />
    </PageContainer>
  );
}
