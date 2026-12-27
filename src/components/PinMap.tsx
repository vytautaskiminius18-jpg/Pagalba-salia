"use client";

import { useEffect, useRef } from "react";
import type { LatLng } from "@/lib/types";
import { tr } from "@/lib/i18n";
import { STYLE_URLS } from "./AreaMap";

/** A map that is dragged under a fixed pin: easier on a phone than dragging the pin itself. */
export function PinMap({ start, onMove, onFail }: { start: LatLng; onMove: (at: LatLng, zoom: number) => void; onFail: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<import("maplibre-gl").Map | null>(null);
  const latest = useRef({ onMove, onFail });
  latest.current = { onMove, onFail };

  useEffect(() => {
    let cancelled = false;
    let ready = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fail = () => {
      if (!ready && !cancelled) latest.current.onFail();
    };
    (async () => {
      try {
        const maplibre = (await import("maplibre-gl")).default;
        if (cancelled || !el.current) return;
        const m = new maplibre.Map({ container: el.current, style: STYLE_URLS[0], center: [start.lng, start.lat], zoom: 13, maxZoom: 18, dragRotate: false, pitchWithRotate: false, attributionControl: { compact: true } });
        map.current = m;
        m.touchZoomRotate.disableRotation();
        m.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
        timer = setTimeout(fail, 12000);
        m.on("error", (e) => console.warn("Map error", e?.error?.message ?? e));
        m.once("load", () => {
          ready = true;
          clearTimeout(timer);
          el.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        });
        const report = () => {
          const c = m.getCenter();
          latest.current.onMove({ lat: c.lat, lng: c.lng }, m.getZoom());
        };
        m.on("moveend", report);
        report();
      } catch (e) {
        console.warn("Map could not start", e);
        fail();
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      map.current?.remove();
      map.current = null;
    };
    // Only the first position matters; later ones go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    map.current?.jumpTo({ center: [start.lng, start.lat], zoom: 13 });
  }, [start.lat, start.lng]);

  return (
    <div className="relative">
      <div ref={el} role="application" aria-label={tr("Žemėlapis vietai pažymėti")} className="map-plain h-[380px] w-full overflow-hidden rounded-3xl border border-line md:h-[440px]" />
      <svg width="44" height="56" viewBox="0 0 44 56" aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full drop-shadow-md">
        <path d="M22 54C10 38 3 30 3 20a19 19 0 0 1 38 0c0 10-7 18-19 34z" fill="#c41e1e" stroke="#fff" strokeWidth="3" />
        <path d="M13 21l9-8 9 8v9H13z" fill="#fff" />
      </svg>
    </div>
  );
}
