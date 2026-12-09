/** Types for the blog module (Member 8). Field names match the backend responses (Swagger). */

import type { Page } from "./types";

export type PostStatus = "DRAFT" | "PUBLISHED";

/** BLG-08: at most 5 tags per post, each at most 30 characters (the backend checks it too). */
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;
/** BLG-05: a comment is 1 to 500 characters. */
export const MAX_COMMENT_LENGTH = 500;
/** BLG-10 / GEN-08: up to 5 JPG or PNG images, 5 MB each. */
export const MAX_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png"];

/** One row of GET /posts, /posts/search and /tags/:tag/posts (BLG-02, BLG-08, BLG-09). */
export interface PostSummary {
  _id: string;
  title: string;
  author?: string;
  authorId?: string;
  createdAt: string;
  tags: string[];
  excerpt: string;
  likeCount: number;
  commentCount: number;
}

/** One comment, oldest first (BLG-05). */
export interface BlogComment {
  _id: string;
  text: string;
  author?: string;
  authorId?: string;
  createdAt: string;
  updatedAt?: string;
}

/** One row of GET /posts/mine: my posts including drafts (BLG-03). hidden = hidden by an admin (GEN-10). */
export interface MyPostRow {
  _id: string;
  title: string;
  status: PostStatus;
  createdAt: string;
  hidden: boolean;
  tags: string[];
  likeCount: number;
  commentCount: number;
}

/** GET /posts/mine/:id, POST /posts, PATCH /posts/:id and the image routes return the whole post. */
export interface OwnPost {
  _id: string;
  title: string;
  body: string;
  tags: string[];
  images: string[];
  status: PostStatus;
  hidden: boolean;
  itinerary?: string | null;
  likes: string[];
  commentCount: number;
  createdAt: string;
  updatedAt?: string;
}
/** BLG-13: the public itinerary attached to a post. null when none, or when it became private or hidden. */
export interface AttachedItinerary {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  days: {
    dayNumber: number;
    date: string;
    city: string;
    notes?: string;
    activities: { _id: string; name: string; time?: string | null }[];
  }[];
  groups: { city: string; fromDay: number; toDay: number; dayCount: number; startDate: string; endDate: string }[];
}


/** GET /posts/:id: the public post page (BLG-02). */
export interface PostDetail extends PostSummary {
  body: string;
  images: string[];
  itinerary?: AttachedItinerary | null;
  comments: Page<BlogComment>;
}

/** POST and DELETE /posts/:id/like (BLG-06). */
export interface LikeResult {
  liked: boolean;
  likeCount: number;
}

/** GET /authors/:id: the public author page (BLG-12). */
export interface AuthorPage {
  id: string;
  name: string;
  joinedAt: string;
  posts: Page<{ _id: string; title: string; tags: string[]; createdAt: string; likeCount: number; commentCount: number }>;
  itineraries: Page<{ _id: string; title: string; countries?: string[]; startDate?: string }>;
}
