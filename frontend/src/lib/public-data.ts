import { cacheLife, cacheTag } from "next/cache";
import type { Page } from "./types";
import type { AuthorPage, PostDetail, PostSummary } from "./types-blog";
import type { PublicItinerary, PublicItinerarySummary } from "./types-itineraries";

/**
 * REN: data for the public pages (published post, author page, public itinerary), read on the
 * SERVER and cached ("use cache"), so these pages are static and refreshed in the background (ISR).
 * Only public, no-login routes are called here: no cookies, so the same HTML is right for everyone.
 * Logged-in parts (like, comment, report, clone, edit) stay Client Components on top of it.
 */
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3001";

/** Revalidate every 60 seconds; an unused page is rebuilt on its next visit after 1 hour. */
const PUBLIC_PAGE = { stale: 60, revalidate: 60, expire: 3600 };

async function getPublic<T>(path: string): Promise<T | null> {
  "use cache";
  cacheLife(PUBLIC_PAGE);
  cacheTag(`public:${path}`);
  try {
    const res = await fetch(`${BACKEND_URL}/api${path}`);
    if (!res.ok) return null; // 404 = private, hidden, draft or deleted: the page falls back to the browser
    return (await res.json()) as T;
  } catch {
    return null; // backend not running (e.g. during "next build"): the page is filled in the browser
  }
}

export const getPublishedPost = (id: string) => getPublic<PostDetail>(`/posts/${id}`);
export const getAuthorPage = (id: string) => getPublic<AuthorPage>(`/authors/${id}`);
export const getPublicItinerary = (id: string) => getPublic<PublicItinerary>(`/itineraries/public/${id}`);

/**
 * Ids prerendered by "next build" (generateStaticParams): the newest public posts, their authors and
 * public itineraries. Any other id is rendered on its first visit and then cached (ISR).
 * Cache Components needs at least one id per route, so "sample" is used when the backend is offline.
 */
const SAMPLE = [{ id: "sample" }];

export async function latestPostIds() {
  const page = await getPublic<Page<PostSummary>>("/posts?page=1");
  const ids = (page?.items ?? []).map((p) => ({ id: p._id }));
  return ids.length ? ids : SAMPLE;
}

export async function latestAuthorIds() {
  const page = await getPublic<Page<PostSummary>>("/posts?page=1");
  const ids = [...new Set((page?.items ?? []).map((p) => p.authorId).filter((a): a is string => !!a))];
  return ids.length ? ids.map((id) => ({ id })) : SAMPLE;
}

export async function latestItineraryIds() {
  const page = await getPublic<Page<PublicItinerarySummary>>("/itineraries/public/search?page=1");
  const ids = (page?.items ?? []).map((i) => ({ id: i._id }));
  return ids.length ? ids : SAMPLE;
}
