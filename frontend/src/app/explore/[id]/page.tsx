import { Suspense } from "react";
import { LoadingState, PageContainer } from "@/components/ui";
import { getPublicItinerary, latestItineraryIds } from "@/lib/public-data";
import { ItineraryClient } from "./itinerary-client";

/**
 * REN: public itinerary page = static / ISR. The newest public itineraries are prerendered by
 * "next build", others on their first visit; refreshed in the background every 60 s.
 * Clone, favourite and report are Client Components on top of the static page.
 */
export async function generateStaticParams() {
  return latestItineraryIds();
}

async function PublicItinerary({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const itinerary = await getPublicItinerary(id);
  return <ItineraryClient initial={itinerary} />;
}

export default function PublicItineraryPage(props: PageProps<"/explore/[id]">) {
  return (
    <Suspense fallback={<PageContainer size="md"><LoadingState /></PageContainer>}>
      <PublicItinerary params={props.params} />
    </Suspense>
  );
}
