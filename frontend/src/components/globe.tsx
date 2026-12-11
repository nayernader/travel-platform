"use client";

import createGlobe from "cobe";
import { useEffect, useRef, useState } from "react";
import { DESTINATIONS, type Destination } from "@/lib/destinations";

const CAIRO = DESTINATIONS[0].location;
const RADIUS = 0.8; // cobe's globe radius
const ELEVATION = 0.02;
const MIN_SCALE = 0.85;
const MAX_SCALE = 2.2;

// cobe's rotation angles that put a [lat, lng] in the middle of the globe
function toAngles([lat, lng]: [number, number]) {
  return { phi: Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2), theta: (lat * Math.PI) / 180 };
}

/** Same maths cobe uses to draw a marker: where [lat, lng] lands on the canvas (0..1) and if it faces us. */
function project([lat, lng]: [number, number], phi: number, theta: number, scale: number) {
  const la = (lat * Math.PI) / 180;
  const lo = (lng * Math.PI) / 180 - Math.PI;
  const r = RADIUS + ELEVATION;
  const p = [-Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.sin(lo) * r];
  const ct = Math.cos(theta), cp = Math.cos(phi), st = Math.sin(theta), sp = Math.sin(phi);
  const x = cp * p[0] + sp * p[2];
  const y = sp * st * p[0] + ct * p[1] - cp * st * p[2];
  const front = -sp * ct * p[0] + st * p[1] + cp * ct * p[2] >= 0;
  return { x: (x * scale + 1) / 2, y: (-y * scale + 1) / 2, visible: front };
}

const GOLD: [number, number, number] = [1, 0.82, 0.48];
const DIM: [number, number, number] = [0.42, 0.38, 0.32];

/** Where each label sits next to its dot, so close cities (London, Paris, Frankfurt…) don't cover each other */
const LABEL_SIDE: Record<string, string> = {
  cairo: "-translate-x-full -translate-y-1/2 -ml-2",
  riyadh: "-translate-x-1/2 mt-2",
  dubai: "-translate-y-1/2 ml-2",
  london: "-translate-x-full -translate-y-full -ml-1 -mt-1",
  paris: "-translate-x-full -ml-2 mt-1",
  frankfurt: "-translate-y-full ml-1 -mt-1",
  new_york: "-translate-x-1/2 -translate-y-full -mt-2",
  tokyo: "-translate-x-1/2 -translate-y-full -mt-2",
};

function arcsFor(selected: string | null) {
  return DESTINATIONS.slice(1).map((d) => ({
    from: CAIRO,
    to: d.location,
    color: !selected || selected === d.cityId ? GOLD : DIM,
  }));
}
function markersFor(selected: string | null) {
  return DESTINATIONS.map((d) => ({
    location: d.location,
    size: d.cityId === selected ? 0.1 : 0.05,
    color: d.cityId === selected ? GOLD : undefined,
  }));
}

/**
 * 3D WebGL globe (cobe) with our 8 destinations and flight routes from Cairo.
 * - Drag in any direction to turn it, pinch or use + / − to zoom.
 * - Every city has a label: hover it for details, click it to select (the parent list stays in sync).
 * - The selected city's route glows gold and the globe turns to it.
 * Respects "reduce motion".
 */
export function Globe({
  selected = null,
  onSelect,
  className = "",
}: {
  selected?: string | null;
  onSelect?: (cityId: string) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const globeRef = useRef<ReturnType<typeof createGlobe> | null>(null);
  const target = useRef<{ phi: number; theta: number } | null>(null);
  const scaleRef = useRef(1);
  const selectedRef = useRef<string | null>(selected);
  const [hover, setHover] = useState<string | null>(null);
  const [scale, setScale] = useState(1);

  // A new selection turns the globe to it and makes its route glow
  useEffect(() => {
    selectedRef.current = selected;
    const place = DESTINATIONS.find((d) => d.cityId === selected);
    target.current = place ? toAngles(place.location) : null;
    globeRef.current?.update({ arcs: arcsFor(selected), markers: markersFor(selected) });
  }, [selected]);

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let phi = 4.2; // start with Africa, Europe and Asia in view
    let theta = 0.28;
    let size = canvas.offsetWidth;
    let frame = 0;
    let idleUntil = 0; // after a drag, wait before turning on its own again
    const pointers = new Map<number, { x: number; y: number }>();
    let drag: { x: number; y: number; phi: number; theta: number } | null = null;
    let pinch: { dist: number; scale: number } | null = null;

    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: size * dpr,
      height: size * dpr,
      phi,
      theta,
      dark: 1,
      diffuse: 1.4,
      mapSamples: 16000,
      mapBrightness: 5,
      baseColor: [0.35, 0.33, 0.29],
      markerColor: [0.85, 0.7, 0.45],
      glowColor: [0.55, 0.5, 0.42],
      markers: markersFor(selectedRef.current),
      arcs: arcsFor(selectedRef.current),
      arcColor: GOLD,
      arcWidth: 0.6,
      arcHeight: 0.35,
      markerElevation: ELEVATION,
      scale: scaleRef.current,
    });
    globeRef.current = globe;

    const onResize = () => {
      size = canvas.offsetWidth;
    };
    window.addEventListener("resize", onResize);

    const tick = () => {
      const t = target.current;
      if (!drag && !pinch) {
        if (t) {
          // turn the shortest way round to the selected place
          const d = ((t.phi - phi + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          phi += d * (reduceMotion ? 1 : 0.06);
          theta += (t.theta * 0.6 - theta) * (reduceMotion ? 1 : 0.06);
        } else if (!reduceMotion && performance.now() > idleUntil) {
          phi += 0.0028;
          theta += (0.28 - theta) * 0.02;
        }
      }
      const s = scaleRef.current;
      globe.update({ phi, theta, scale: s, width: size * dpr, height: size * dpr });

      // Move the HTML labels onto their markers
      DESTINATIONS.forEach((d, i) => {
        const el = labelsRef.current[i];
        if (!el) return;
        const p = project(d.location, phi, theta, s);
        const inside = Math.hypot(p.x - 0.5, p.y - 0.5) < 0.47; // inside the round frame
        const show = p.visible && inside;
        el.style.left = `${p.x * 100}%`;
        el.style.top = `${p.y * 100}%`;
        el.style.opacity = show ? "1" : "0";
        el.style.pointerEvents = show ? "auto" : "none";
        el.tabIndex = show ? 0 : -1;
      });
      frame = requestAnimationFrame(tick);
    };
    tick();
    canvas.style.opacity = "1";

    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale: scaleRef.current };
        drag = null;
      } else {
        drag = { x: e.clientX, y: e.clientY, phi, theta };
        target.current = null; // the user takes over
      }
      canvas.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, (pinch.scale * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.dist));
        scaleRef.current = next;
        setScale(next);
      } else if (drag) {
        const speed = 180 * scaleRef.current;
        phi = drag.phi + (e.clientX - drag.x) / speed;
        theta = Math.max(-1.2, Math.min(1.2, drag.theta + (e.clientY - drag.y) / speed));
      }
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 0) {
        drag = null;
        idleUntil = performance.now() + 4000;
        canvas.style.cursor = "grab";
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(frame);
      globe.destroy();
      globeRef.current = null;
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const zoom = (by: number) => setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, +(s + by).toFixed(2))));
  const hovered: Destination | undefined = DESTINATIONS.find((d) => d.cityId === hover);

  return (
    <div className={`relative aspect-square w-full select-none ${className}`}>
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <canvas
          ref={canvasRef}
          aria-label="Globe showing our destinations. Drag to turn it."
          className="h-full w-full cursor-grab touch-none opacity-0 transition-opacity duration-1000"
          style={{ contain: "layout paint size" }}
        />
      </div>

      {/* City labels that follow the globe */}
      {DESTINATIONS.map((d, i) => {
        const on = d.cityId === selected;
        return (
          <button
            key={d.cityId}
            ref={(el) => {
              labelsRef.current[i] = el;
            }}
            type="button"
            onClick={() => onSelect?.(d.cityId)}
            onMouseEnter={() => setHover(d.cityId)}
            onMouseLeave={() => setHover((h) => (h === d.cityId ? null : h))}
            onFocus={() => setHover(d.cityId)}
            onBlur={() => setHover((h) => (h === d.cityId ? null : h))}
            aria-pressed={on}
            aria-label={`${d.city}, ${d.country}`}
            style={{ opacity: 0 }}
            className={`absolute z-10 ${LABEL_SIDE[d.cityId] ?? "-translate-x-1/2 -translate-y-full -mt-2"} whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide shadow-lg backdrop-blur transition-[opacity,background-color,transform] duration-300 ${
              on
                ? "scale-110 border-accent-300 bg-accent-300 text-night-900"
                : "border-accent-300/40 bg-night-900/70 text-cream hover:border-accent-300 hover:bg-night-800"
            }`}
          >
            {d.city}
          </button>
        );
      })}

      {/* Details of the hovered city */}
      {hovered && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-20 w-64 -translate-x-1/2 rounded-xl border border-accent-300/40 bg-night-900/90 p-3 text-left shadow-2xl backdrop-blur">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-300">{hovered.country}</p>
          <p className="font-display text-xl text-cream">
            {hovered.city} <span className="font-mono text-xs text-stone-400">{hovered.airport}</span>
          </p>
          <p className="mt-1 text-xs text-stone-300">{hovered.tagline}</p>
          <p className="mt-2 text-[11px] text-accent-300">
            {hovered.cityId === "cairo" ? "Our hub: every route starts here" : `Route: CAI → ${hovered.airport} · click to select`}
          </p>
        </div>
      )}

      {/* Zoom */}
      <div className="absolute bottom-2 right-2 z-20 flex flex-col overflow-hidden rounded-full border border-white/15 bg-night-900/70 backdrop-blur">
        <button type="button" aria-label="Zoom in" onClick={() => zoom(0.2)} disabled={scale >= MAX_SCALE}
          className="grid h-9 w-9 place-items-center text-lg text-cream hover:bg-white/10 disabled:opacity-40">+</button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(-0.2)} disabled={scale <= MIN_SCALE}
          className="grid h-9 w-9 place-items-center border-t border-white/15 text-lg text-cream hover:bg-white/10 disabled:opacity-40">−</button>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 z-20 text-[10px] uppercase tracking-[0.2em] text-stone-400">
        Drag to turn · pinch or +/− to zoom
      </p>
    </div>
  );
}