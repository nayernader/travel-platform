"use client";

import { useRouter } from "next/navigation";
import { PostForm } from "@/components/blog/post-form";
import { RequireAuth } from "@/components/require-auth";
import { ButtonLink, PageContainer, PageHeader } from "@/components/ui";

/** BLG-01: write a new post, saved as Draft or Published. */
export default function NewPostPage() {
  const router = useRouter();
  return (
    <RequireAuth>
      <PageContainer size="md">
        <PageHeader title="Write a post" description="Share a trip, tips or a story. Save a draft and publish when it is ready."
          actions={<ButtonLink href="/blog/mine" variant="outline">My posts</ButtonLink>} />
        <PostForm onSaved={(post) =>
          router.push(post.status === "PUBLISHED" ? `/blog/${post._id}` : "/blog/mine?saved=draft")} />
      </PageContainer>
    </RequireAuth>
  );
}
