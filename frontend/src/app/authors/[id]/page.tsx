import { Suspense } from "react";
import { LoadingState, PageContainer } from "@/components/ui";
import { getAuthorPage, latestAuthorIds } from "@/lib/public-data";
import { AuthorClient } from "./author-client";

/**
 * REN: public author page = static / ISR. Authors of the newest posts are prerendered by "next build",
 * others on their first visit; refreshed in the background every 60 s. Pagination runs in the browser.
 */
export async function generateStaticParams() {
  return latestAuthorIds();
}

async function Author({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const author = await getAuthorPage(id);
  return <AuthorClient initial={author} />;
}

export default function AuthorPage(props: PageProps<"/authors/[id]">) {
  return (
    <Suspense fallback={<PageContainer size="md"><LoadingState /></PageContainer>}>
      <Author params={props.params} />
    </Suspense>
  );
}
