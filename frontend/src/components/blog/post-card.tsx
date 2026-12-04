import Link from "next/link";
import { Card } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { PostSummary } from "@/lib/types-blog";
import { TagList } from "./tag-list";

/** One post in a list: title, author, date, excerpt, counts and clickable tags (BLG-02, BLG-08, BLG-09). */
export function PostCard({ post, onTag }: { post: PostSummary; onTag?: (tag: string) => void }) {
  return (
    <Card>
      <Link href={`/blog/${post._id}`}>
        <h2 className="text-xl text-slate-900 hover:text-brand-700 sm:text-2xl">{post.title}</h2>
      </Link>
      <p className="mt-1 text-sm text-slate-500">
        {post.authorId ? (
          <Link href={`/authors/${post.authorId}`} className="hover:underline">{post.author ?? "Unknown author"}</Link>
        ) : (
          post.author ?? "Unknown author"
        )}
        {" · "}{formatDate(post.createdAt)}
        {" · "}{post.likeCount} {post.likeCount === 1 ? "like" : "likes"}
        {" · "}{post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}
      </p>
      {post.excerpt && <p className="mt-2 text-slate-700">{post.excerpt}</p>}
      <TagList tags={post.tags} onTag={onTag} className="mt-3" />
    </Card>
  );
}
