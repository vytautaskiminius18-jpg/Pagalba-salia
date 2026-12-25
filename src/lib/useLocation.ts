"use client";

import { useCallback, useState } from "react";
import type { LatLng } from "./types";
import { tr } from "@/lib/i18n";

export type LocState =
  | { status: "idle" }
  | { status: "asking" }
  | { status: "ok"; at: LatLng; accuracy: number }
  | { status: "denied" }
  | { status: "error"; message: string };

const CACHE_KEY = "ps_loc_ok";

/** Browser geolocation, asked only after the user taps a button that explains why. */
export function useLocation() {
  const [state, setState] = useState<LocState>({ status: "idle" });
  const ask = useCallback(
    () =>
      new Promise<LatLng | null>((resolve) => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
          setState({ status: "error", message: tr("Jūsų naršyklė negali nustatyti vietos.") });
          return resolve(null);
        }
        setState({ status: "asking" });
        navigator.geolocation.getCurrentPosition(
          (p) => {
            const at = { lat: p.coords.latitude, lng: p.coords.longitude };
            setState({ status: "ok", at, accuracy: p.coords.accuracy });
            try {
              localStorage.setItem(CACHE_KEY, "1");
            } catch {}
            resolve(at);
          },
          (e) => {
            setState(e.code === e.PERMISSION_DENIED ? { status: "denied" } : { status: "error", message: tr("Nepavyko nustatyti vietos. Bandykite lauke arba prie lango.") });
            resolve(null);
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
        );
      }),
    [],
  );
  return { state, ask };
}

/** True if the user granted location before, so we may ask again without the explainer. */
export function locationPreviouslyAllowed(): boolean {
  try {
    return localStorage.getItem(CACHE_KEY) === "1";
  } catch {
    return false;
  }
}
