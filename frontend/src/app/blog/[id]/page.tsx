import { Suspense } from "react";
import { LoadingState, PageContainer } from "@/components/ui";
import { getPublishedPost, latestPostIds } from "@/lib/public-data";
import { PostClient } from "./post-client";

/**
 * REN: published post page = static / ISR. The newest posts are prerendered by "next build",
 * any other post on its first visit; the cached HTML is refreshed in the background every 60 s.
 * Likes, comments, report and edit are Client Components on top of the static page.
 */
export async function generateStaticParams() {
  return latestPostIds();
}

async function Post({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPublishedPost(id);
  return <PostClient initial={post} />;
}

export default function PostPage(props: PageProps<"/blog/[id]">) {
  return (
    <Suspense fallback={<PageContainer size="md"><LoadingState /></PageContainer>}>
      <Post params={props.params} />
    </Suspense>
  );
}
