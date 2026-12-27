"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLng } from "@/lib/types";
import { APPROX_AREA_M } from "@/lib/constants";
import { radiusLabel } from "@/lib/format";
import { tr } from "@/lib/i18n";

export interface MapArea {
  id: string;
  at: LatLng; // fuzzed point; drawn as an approximate area only
  urgent: boolean;
  approxM?: number; // area radius; bigger for coarse (village-level) locations
  label?: string; // e.g. "Ona · ~1,7 km"
}

interface Props {
  center: LatLng;
  areas?: MapArea[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  previewRadius?: number; // "Man reikia": the area the request will reach
  exact?: LatLng | null; // only the author's own / accepted helper's permitted exact point
  showMe?: boolean;
  label?: string;
}

// Map styles to try in order: the configured one (e.g. MapTiler), then OpenFreeMap (free, no key,
// built for MapLibre). If every style fails to load, the schematic map is shown instead.
const OPENFREEMAP = "https://tiles.openfreemap.org/styles/liberty";
export const STYLE_URLS = [process.env.NEXT_PUBLIC_MAP_STYLE_URL, OPENFREEMAP].filter(
  (u, i, all): u is string => Boolean(u) && all.indexOf(u) === i,
);

// Remembered for this tab, so later maps skip styles that already failed.
let styleIndex = 0;

export function AreaMap(props: Props) {
  const [index, setIndex] = useState(styleIndex);
  const url = STYLE_URLS[index];
  if (!url) return <SchematicMap {...props} />;
  return (
    <LibreMap
      key={url}
      {...props}
      styleUrl={url}
      onFail={() => {
        styleIndex = Math.max(styleIndex, index + 1);
        setIndex(styleIndex);
      }}
    />
  );
}

/* ---------- metric helpers ---------- */
function offsetMeters(from: LatLng, to: LatLng) {
  const x = (to.lng - from.lng) * 111320 * Math.cos((from.lat * Math.PI) / 180);
  const y = (to.lat - from.lat) * 111320;
  return { x, y };
}
function circlePolygon(c: LatLng, r: number, steps = 56): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    pts.push([c.lng + (Math.sin(a) * r) / (111320 * Math.cos((c.lat * Math.PI) / 180)), c.lat + (Math.cos(a) * r) / 111320]);
  }
  return pts;
}

function metersFrom(a: LatLng, b: LatLng) {
  const { x, y } = offsetMeters(a, b);
  return Math.hypot(x, y);
}

/* ---------- schematic SVG map (no tile provider needed) ---------- */
function SchematicMap({ center, areas = [], selected, onSelect, previewRadius, exact, showMe = true, label }: Props) {
  const far = Math.max(0, ...areas.map((a) => metersFrom(center, a.at) + (a.approxM ?? APPROX_AREA_M)));
  const range = previewRadius ? previewRadius * 1.18 : exact ? 450 : far > 2000 ? Math.min(11000, far * 1.12) : 2100;
  const k = 145 / range;
  const P = (p: LatLng) => {
    const { x, y } = offsetMeters(center, p);
    return { x: 160 + x * k, y: 160 - y * k };
  };
  const rings = previewRadius ? [] : exact ? [] : range > 2200 ? [2000, 5000, 10000].filter((m) => m < range) : [500, 1000, 2000];
  return (
    <svg viewBox="0 0 320 320" className="map-plain block h-auto w-full rounded-3xl border border-line bg-surface-2" role="img" aria-label={label ?? tr("Schematinis žemėlapis")}>
      <defs>
        <pattern id="blocks" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
          <rect width="40" height="40" fill="var(--surface-2)" />
          <rect x="4" y="4" width="32" height="32" rx="4" fill="var(--bg)" opacity="0.7" />
        </pattern>
      </defs>
      <rect width="320" height="320" fill="url(#blocks)" />
      <g stroke="var(--surface)" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.95">
        <path d="M0 100 L320 76 M0 228 L320 250 M86 0 L108 320 M224 0 L204 320" />
      </g>
      <path d="M-10 300 C 80 260, 140 300, 330 230" stroke="#8fc3e8" strokeOpacity="0.55" strokeWidth="14" fill="none" />
      {rings.map((m) => (
        <g key={m}>
          <circle cx="160" cy="160" r={m * k} fill="none" stroke="var(--muted)" strokeDasharray="4 5" opacity="0.55" />
          <text x={166} y={160 - m * k - 4} fontSize="11" fill="var(--muted)" fontWeight="600">
            {radiusLabel(m)}
          </text>
        </g>
      ))}
      {previewRadius && (
        <>
          <circle cx="160" cy="160" r={previewRadius * k} fill="var(--brand)" fillOpacity="0.14" stroke="var(--brand)" strokeWidth="2" />
          <text x="160" y={160 - previewRadius * k + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--brand)">
            {radiusLabel(previewRadius)}
          </text>
        </>
      )}
      {areas.map((a) => {
        const p = P(a.at);
        const sel = a.id === selected;
        const col = a.urgent ? "var(--urgent)" : "var(--brand)";
        return (
          <g
            key={a.id}
            role="button"
            tabIndex={0}
            aria-label={tr("Apytikslė prašymo vieta")}
            className="cursor-pointer"
            onClick={() => onSelect?.(a.id)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect?.(a.id)}
          >
            <circle cx={p.x} cy={p.y} r={Math.max((a.approxM ?? APPROX_AREA_M) * k, 13)} fill={col} fillOpacity={sel ? 0.38 : 0.2} stroke={col} strokeOpacity={sel ? 1 : 0.5} strokeWidth={sel ? 2.5 : 1.2} />
            <circle cx={p.x} cy={p.y} r={sel ? 6 : 4.5} fill={col} opacity="0.9" />
            {a.label && (sel || areas.length === 1) && (
              <text x={p.x} y={p.y - Math.max((a.approxM ?? APPROX_AREA_M) * k, 13) - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill={col} stroke="var(--surface)" strokeWidth="3" paintOrder="stroke">
                {a.label}
              </text>
            )}
          </g>
        );
      })}
      {exact && (() => {
        const p = P(exact);
        return (
          <g>
            <path d={`M${p.x} ${p.y} l-10 -16 a12 12 0 1 1 20 0z`} fill="var(--urgent)" stroke="var(--surface)" strokeWidth="2" />
            <circle cx={p.x} cy={p.y - 23} r="4.5" fill="var(--surface)" />
          </g>
        );
      })()}
      {showMe && (
        <g>
          <circle cx="160" cy="160" r="13" fill="var(--focus)" opacity="0.18" />
          <circle cx="160" cy="160" r="7" fill="var(--focus)" stroke="var(--surface)" strokeWidth="2.5" />
          <text x="160" y="186" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">
            {tr("Jūs")}
          </text>
        </g>
      )}
    </svg>
  );
}

/* ---------- real map via MapLibre GL ---------- */
function LibreMap({ center, areas = [], selected, onSelect, previewRadius, exact, showMe = true, label, styleUrl, onFail }: Props & { styleUrl: string; onFail: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<import("maplibre-gl").Map | null>(null);
  const loaded = useRef(false);
  const latest = useRef({ center, areas, selected, previewRadius, exact, showMe, onSelect, onFail });
  latest.current = { center, areas, selected, previewRadius, exact, showMe, onSelect, onFail };

  const sync = () => {
    const m = map.current;
    if (!m || !loaded.current) return;
    const s = latest.current;
    const fc = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: "FeatureCollection", features });
    (m.getSource("areas") as import("maplibre-gl").GeoJSONSource).setData(
      fc(
        s.areas.map((a) => ({
          type: "Feature",
          properties: { id: a.id, urgent: a.urgent, selected: a.id === s.selected },
          geometry: { type: "Polygon", coordinates: [circlePolygon(a.at, a.approxM ?? APPROX_AREA_M)] },
        })),
      ),
    );
    (m.getSource("preview") as import("maplibre-gl").GeoJSONSource).setData(
      fc(s.previewRadius ? [{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [circlePolygon(s.center, s.previewRadius)] } }] : []),
    );
    const pts: GeoJSON.Feature[] = [];
    if (s.showMe) pts.push({ type: "Feature", properties: { kind: "me" }, geometry: { type: "Point", coordinates: [s.center.lng, s.center.lat] } });
    if (s.exact) pts.push({ type: "Feature", properties: { kind: "exact" }, geometry: { type: "Point", coordinates: [s.exact.lng, s.exact.lat] } });
    (m.getSource("points") as import("maplibre-gl").GeoJSONSource).setData(fc(pts));
    const wide = s.areas.some((a) => (a.approxM ?? APPROX_AREA_M) > APPROX_AREA_M);
    const pr = s.previewRadius ?? 0;
    const zoom = pr ? (pr >= 10000 ? 10.4 : pr >= 5000 ? 11.4 : pr >= 2000 ? 12.4 : pr >= 1000 ? 13.4 : 14.4) : s.exact ? 16 : wide ? 10.6 : 12.6;
    m.easeTo({ center: [s.center.lng, s.center.lat], zoom, duration: 400 });
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = (await import("maplibre-gl")).default;
      if (cancelled || !el.current) return;
      let m: import("maplibre-gl").Map;
      try {
        m = new maplibre.Map({ container: el.current, style: styleUrl, center: [center.lng, center.lat], zoom: 13, attributionControl: { compact: true } });
      } catch (e) {
        console.warn("Map could not start", e);
        latest.current.onFail?.();
        return;
      }
      map.current = m;
      m.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      // A style that never loads (wrong key, blocked request, no WebGL) must not leave an empty box:
      // fall back to the schematic map on an error before "load" or after a timeout.
      const giveUp = () => {
        if (!loaded.current && !cancelled) latest.current.onFail?.();
      };
      const timer = setTimeout(giveUp, 10000);
      m.on("error", (e) => {
        console.warn("Map error", e?.error?.message ?? e);
        giveUp();
      });
      m.once("load", () => {
        clearTimeout(timer);
        // Keep the map credits as a small (i) button instead of a wide open box on phones.
        el.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
      });
      m.on("load", () => {
        const css = getComputedStyle(document.documentElement);
        const brand = css.getPropertyValue("--brand").trim() || "#22704f";
        const urgent = css.getPropertyValue("--urgent").trim() || "#b54a14";
        const empty = { type: "geojson" as const, data: { type: "FeatureCollection" as const, features: [] } };
        m.addSource("areas", empty);
        m.addSource("preview", empty);
        m.addSource("points", empty);
        m.addLayer({ id: "preview-fill", type: "fill", source: "preview", paint: { "fill-color": brand, "fill-opacity": 0.14 } });
        m.addLayer({ id: "preview-line", type: "line", source: "preview", paint: { "line-color": brand, "line-width": 2 } });
        m.addLayer({
          id: "areas-fill", type: "fill", source: "areas",
          paint: { "fill-color": ["case", ["get", "urgent"], urgent, brand], "fill-opacity": ["case", ["get", "selected"], 0.4, 0.22] },
        });
        m.addLayer({
          id: "areas-line", type: "line", source: "areas",
          paint: { "line-color": ["case", ["get", "urgent"], urgent, brand], "line-width": ["case", ["get", "selected"], 3, 1.2] },
        });
        m.addLayer({
          id: "points", type: "circle", source: "points",
          paint: {
            "circle-radius": ["case", ["==", ["get", "kind"], "me"], 8, 10],
            "circle-color": ["case", ["==", ["get", "kind"], "me"], "#1d5fd1", urgent],
            "circle-stroke-color": "#fff", "circle-stroke-width": 3,
          },
        });
        m.on("click", "areas-fill", (e) => {
          const id = e.features?.[0]?.properties?.id;
          if (id) latest.current.onSelect?.(String(id));
        });
        m.on("mouseenter", "areas-fill", () => (m.getCanvas().style.cursor = "pointer"));
        m.on("mouseleave", "areas-fill", () => (m.getCanvas().style.cursor = ""));
        loaded.current = true;
        sync();
      });
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      loaded.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleUrl]);

  useEffect(sync, [center.lat, center.lng, areas, selected, previewRadius, exact, showMe]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} role="img" aria-label={label ?? tr("Žemėlapis")} className="map-plain h-[300px] w-full overflow-hidden rounded-3xl border border-line md:h-[420px]" />;
}
