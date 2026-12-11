import Link from "next/link";
import { findPlace } from "@/components/bookings/trip-hero";
import { CityPhoto } from "@/components/itineraries/city-photo";
import { formatDate } from "@/lib/format";
import type { PostSummary } from "@/lib/types-blog";

/**
 * BLG-02: one post as a photo card. Posts have no cover photo, so the card shows the photo of the first
 * city in its tags (#cairo -> Cairo); otherwise a soft green and gold pattern.
 * featured = the big "Latest story" card.
 */
export function StoryCard({ post, featured = false, onTag }: {
  post: PostSummary;
  featured?: boolean;
  onTag?: (tag: string) => void;
}) {
  const place = post.tags.map((t) => findPlace(t)).find(Boolean);
  const firstTag = post.tags[0];
  const words = post.excerpt ? post.excerpt.split(/\s+/).length : 0;

  return (
    <article className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg ${featured ? "lg:col-span-2 lg:row-span-2" : ""}`}>
      <Link href={`/blog/${post._id}`} className={`relative block overflow-hidden ${featured ? "h-56 sm:h-72" : "h-36"}`} tabIndex={-1} aria-hidden="true">
        <CityPhoto cityId={place?.cityId} className="transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-night-900/40 to-transparent" />
        {featured && (
          <span className="absolute left-4 top-4 rounded-full bg-accent-300 px-3 py-1 text-xs font-semibold text-night-900">Latest story</span>
        )}
      </Link>
      {firstTag && (
        <div className={`relative -mt-9 px-4 ${featured ? "sm:px-6" : ""}`}>
          {onTag ? (
            <button type="button" onClick={() => onTag(firstTag)}
              className="rounded-full bg-cream/95 px-3 py-1 text-xs font-semibold text-brand-800 shadow hover:bg-accent-100">
              #{firstTag}
            </button>
          ) : (
            <span className="rounded-full bg-cream/95 px-3 py-1 text-xs font-semibold text-brand-800 shadow">#{firstTag}</span>
          )}
        </div>
      )}
      <div className={`flex flex-1 flex-col ${featured ? "p-6" : "p-4"} ${firstTag ? "pt-3" : ""}`}>
        <Link href={`/blog/${post._id}`}>
          <h2 className={`break-words font-display font-semibold leading-snug text-night-900 transition-colors group-hover:text-brand-800 ${featured ? "text-3xl" : "text-xl"}`}>
            {post.title}
          </h2>
        </Link>
        {post.excerpt && (
          <p className={`mt-2 text-slate-600 ${featured ? "line-clamp-3" : "line-clamp-2 text-sm"}`}>{post.excerpt}</p>
        )}
        {post.tags.length > 1 && onTag && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {post.tags.slice(1).map((t) => (
              <button key={t} type="button" onClick={() => onTag(t)}
                className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 hover:border-brand-300 hover:text-brand-700">
                #{t}
              </button>
            ))}
          </div>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-800 ring-1 ring-inset ring-brand-100">
              {(post.author ?? "T").trim().charAt(0).toUpperCase() || "T"}
            </span>
            <div className="min-w-0 text-xs">
              {post.authorId ? (
                <Link href={`/authors/${post.authorId}`} className="block truncate font-medium text-slate-800 hover:underline">{post.author ?? "Unknown author"}</Link>
              ) : (
                <span className="block truncate font-medium text-slate-800">{post.author ?? "Unknown author"}</span>
              )}
              <span className="text-slate-500">
                {formatDate(post.createdAt)}{featured && words ? ` · ${Math.max(1, Math.round(words / 200))} min read` : ""}
              </span>
            </div>
          </div>
          <p className="shrink-0 text-xs text-slate-500" aria-label={`${post.likeCount} likes, ${post.commentCount} comments`}>
            ♡ {post.likeCount} · 💬 {post.commentCount}
          </p>
        </div>
      </div>
    </article>
  );
}