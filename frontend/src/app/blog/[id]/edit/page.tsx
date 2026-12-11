"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { DeletePostButton } from "@/components/blog/delete-post-button";
import { PostForm } from "@/components/blog/post-form";
import { FormErrors } from "@/components/form-errors";
import { RequireAuth } from "@/components/require-auth";
import { Alert, Badge, ButtonLink, LoadingState, PageContainer, PageHeader } from "@/components/ui";
import type { OwnPost } from "@/lib/types-blog";
import { useApi } from "@/lib/use-api";
import { AttachItinerary } from "@/components/blog/attach-itinerary";

/** BLG-04: edit my post, its tags (BLG-08) and images (BLG-10), or delete it. */
function EditPost() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, errors, loading } = useApi<OwnPost>(`/posts/mine/${id}`);
  const [deleteErrors, setDeleteErrors] = useState<string[]>([]);

  if (loading) return <LoadingState />;
  if (errors || !data) {
    return (
      <div className="space-y-4">
        <FormErrors messages={errors ?? ["Post not found"]} />
        <ButtonLink href="/blog/mine" variant="outline">Back to my posts</ButtonLink>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Edit post"
        description={data.status === "PUBLISHED" ? "Published: changes are visible right away." : "Draft: only you can see it."}
        actions={<DeletePostButton postId={data._id} title={data.title} size="md"
          onDeleted={() => router.push("/blog/mine?saved=deleted")} onError={setDeleteErrors} />} />
      <div className="mb-4 space-y-3">
        <FormErrors messages={deleteErrors} />
        {data.hidden && (
          <Alert tone="warning">
            <Badge tone="danger">Hidden by an admin</Badge>{" "}
            This post is hidden from the blog. Only you and the admins can see it.
          </Alert>
        )}
      </div>
      <PostForm key={data._id} initial={data}
        onSaved={(post) => router.push(post.status === "PUBLISHED" && !post.hidden ? `/blog/${post._id}` : "/blog/mine?saved=draft")} />
          <div className="mt-6">
        <AttachItinerary postId={data._id} initialItineraryId={typeof data.itinerary === "string" ? data.itinerary : null} />
      </div>
    </>

    
  );
}

export default function EditPostPage() {
  return (
    <RequireAuth>
      <PageContainer size="md">
        <EditPost />
      </PageContainer>
    </RequireAuth>
  );
}
