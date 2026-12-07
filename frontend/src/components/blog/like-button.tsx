"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { loginUrl } from "@/lib/roles";
import type { LikeResult } from "@/lib/types-blog";

// The public post page does not say whether I already liked it, so this browser remembers it per user.
// The backend stays the source of truth: a like is stored at most once per user (BLG-06).
const key = (userId: string, postId: string) => `blog-like:${userId}:${postId}`;

function remembered(userId: string | undefined, postId: string) {
  if (!userId || typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key(userId, postId)) === "1";
  } catch {
    return false;
  }
}

/** BLG-06: like a post once and remove the like, showing the like count. Guests go to login and back (ACC-10). */
export function LikeButton({ postId, initialCount, onError }: {
  postId: string;
  initialCount: number;
  onError: (messages: string[]) => void;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(() => remembered(user?.id, postId));
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!user) return router.push(loginUrl(pathname));
    setBusy(true);
    onError([]);
    try {
      const res = liked
        ? await api.delete<LikeResult>(`/posts/${postId}/like`)
        : await api.post<LikeResult>(`/posts/${postId}/like`);
      setLiked(res.liked);
      setCount(res.likeCount);
      try {
        if (res.liked) window.localStorage.setItem(key(user.id, postId), "1");
        else window.localStorage.removeItem(key(user.id, postId));
      } catch {
        /* storage blocked: the button still works */
      }
    } catch (err) {
      onError(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button variant={liked ? "primary" : "outline"} size="sm" loading={busy} onClick={toggle} aria-pressed={liked}>
        {liked ? "♥ Unlike" : "♡ Like"}
      </Button>
      <span className="text-sm text-slate-600">{count} {count === 1 ? "like" : "likes"}</span>
    </div>
  );
}
