import Link from "next/link";
import { Badge } from "@/components/ui";

/** BLG-08: tags are clickable and list the posts with that tag. Without onTag they link to /blog?tag=. */
export function TagList({ tags, onTag, className = "" }: { tags: string[]; onTag?: (tag: string) => void; className?: string }) {
  if (!tags?.length) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {tags.map((t) =>
        onTag ? (
          <button key={t} type="button" onClick={() => onTag(t)} className="rounded-full hover:opacity-80">
            <Badge tone="brand">#{t}</Badge>
          </button>
        ) : (
          <Link key={t} href={`/blog?tag=${encodeURIComponent(t)}`} className="rounded-full hover:opacity-80">
            <Badge tone="brand">#{t}</Badge>
          </Link>
        ),
      )}
    </div>
  );
}
