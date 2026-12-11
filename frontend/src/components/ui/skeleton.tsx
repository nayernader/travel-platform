/**
 * Grey card shapes shown while a list loads, instead of a spinner.
 *   {loading && <CardsSkeleton count={3} />}          rows (bookings, flights, hotels)
 *   {loading && <CardsSkeleton count={6} grid />}     a grid of photo cards (blog, explore)
 */
export function CardsSkeleton({ count = 3, grid = false, label = "Loading" }: { count?: number; grid?: boolean; label?: string }) {
  return (
    <div role="status" aria-label={label} className={grid ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "space-y-3"}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {grid ? (
            <>
              <div className="h-36 bg-gradient-to-br from-sand to-cream" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded bg-slate-100" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4 p-5">
              <div className="h-14 w-20 shrink-0 rounded-xl bg-gradient-to-br from-sand to-cream" />
              <div className="flex-1 space-y-3">
                <div className="h-4 w-1/2 rounded bg-slate-100" />
                <div className="h-3 w-3/4 rounded bg-slate-100" />
              </div>
              <div className="h-8 w-20 shrink-0 rounded-lg bg-slate-100" />
            </div>
          )}
        </div>
      ))}
      <span className="sr-only">{label}…</span>
    </div>
  );
}