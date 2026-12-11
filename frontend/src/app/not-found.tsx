import Link from "next/link";

/** Shown for any address that does not exist (instead of Next's plain 404 page). */
export default function NotFound() {
  const link = "rounded-full border border-cream/40 px-5 py-2.5 text-sm text-cream transition hover:bg-white/10";
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-night-700 px-6 py-16 text-center text-cream shadow-lg">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-accent-300/25" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full border border-accent-300/15" />
        <p className="relative text-xs font-semibold uppercase tracking-[0.3em] text-accent-300">Error 404 · Off the map</p>
        <h1 className="relative mt-3 font-display text-4xl font-semibold leading-tight sm:text-6xl">
          This page took a <em className="text-accent-300">different flight</em>
        </h1>
        <p className="relative mx-auto mt-3 max-w-lg text-cream/80">The link may be old or mistyped. Let&apos;s get you back on route.</p>
        <div className="relative mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-accent-300 px-5 py-2.5 text-sm font-semibold text-night-900 transition hover:bg-accent-100">Home</Link>
          <Link href="/flights" className={link}>Flights</Link>
          <Link href="/hotels" className={link}>Hotels</Link>
          <Link href="/explore" className={link}>Explore</Link>
        </div>
      </section>
    </div>
  );
}