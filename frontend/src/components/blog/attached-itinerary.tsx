import { ButtonLink } from "@/components/ui";
import { findDestination } from "@/lib/destinations";
import { formatDate } from "@/lib/format";
import type { AttachedItinerary } from "@/lib/types-blog";

/** BLG-13: the itinerary the author attached to this story (public days, cities and activities only). */
export function AttachedItineraryCard({ itinerary }: { itinerary: AttachedItinerary }) {
  return (
    <section className="mt-10" aria-labelledby="attached-itinerary">
      <h2 id="attached-itinerary" className="text-xl text-slate-900">Itinerary from this story</h2>
      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-lg font-medium text-slate-900">{itinerary.title}</p>
            <p className="text-sm text-slate-500">
              {formatDate(itinerary.startDate)} · {itinerary.days.length} {itinerary.days.length === 1 ? "day" : "days"}
            </p>
          </div>
          <ButtonLink href={`/explore/${itinerary._id}`} variant="outline" size="sm">Open the full itinerary</ButtonLink>
        </div>
        <ol className="mt-4 space-y-3">
          {itinerary.days.map((d) => (
            <li key={d.dayNumber} className="border-t border-slate-100 pt-3">
              <p className="text-sm font-medium text-slate-800">
                Day {d.dayNumber} · {formatDate(d.date)} · {findDestination(d.city)?.city ?? d.city}
              </p>
              {d.notes && <p className="mt-1 text-sm text-slate-600">{d.notes}</p>}
              {d.activities.length > 0 && (
                <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
                  {d.activities.map((a) => (
                    <li key={a._id}>{a.time ? `${a.time} · ` : ""}{a.name}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}