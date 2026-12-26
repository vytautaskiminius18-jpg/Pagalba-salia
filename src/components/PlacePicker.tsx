"use client";

import { useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { AreaMap } from "@/components/AreaMap";
import { PinMap } from "@/components/PinMap";
import { tr } from "@/lib/i18n";
import geo from "@/lib/towns-geo.json";
import towns from "@/lib/towns.json";
import type { LatLng } from "@/lib/types";

/** Closer than this the map shows single houses; from further out the pin would be a guess. */
const HOUSE_ZOOM = 15;

/**
 * The home of the person who needs help, marked by hand: the one asking may live in another town or country.
 * The place goes the same way as the asker's own location: only the confirmed helper ever sees it exactly.
 */
export function PlacePicker({ value, onChange, radius, onHere }: { value: LatLng | null; onChange: (at: LatLng | null) => void; radius: number; onHere: () => void }) {
  const [town, setTown] = useState("");
  const [start, setStart] = useState<LatLng | null>(null);
  const [at, setAt] = useState<LatLng | null>(null);
  const [near, setNear] = useState(false);
  const [hint, setHint] = useState(false);
  const [failed, setFailed] = useState(false);

  if (value)
    return (
      <div className="space-y-2">
        <AreaMap center={value} exact={value} showMe={false} previewRadius={radius} label={tr("Sritis, kurią pasieks prašymas")} />
        <button
          type="button"
          className="btn-ghost w-full text-[18px]"
          onClick={() => {
            setStart(value);
            onChange(null);
          }}
        >
          <MapPin size={20} aria-hidden /> {tr("Keisti vietą")}
        </button>
      </div>
    );

  return (
    <section className="space-y-3">
      <div>
        <label htmlFor="place-town" className="mb-2 block text-[19px] font-bold">
          {tr("Kur to žmogaus namai?")}
        </label>
        <select
          id="place-town"
          className="field text-[19px]"
          value={town}
          onChange={(e) => {
            const [lat, lng] = (geo as unknown as Record<string, [number, number]>)[e.target.value];
            setTown(e.target.value);
            setFailed(false);
            setHint(false);
            setStart({ lat, lng });
          }}
        >
          <option value="" disabled>
            {tr("Pasirinkite artimiausią miestą")}
          </option>
          {towns.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {start && !failed && (
        <>
          <p className="text-[17px]">{tr("Priartinkite ir stumkite žemėlapį, kol smeigtukas atsidurs ties namu.")}</p>
          <PinMap
            start={start}
            onMove={(p, zoom) => {
              setAt(p);
              setNear(zoom >= HOUSE_ZOOM);
              if (zoom >= HOUSE_ZOOM) setHint(false);
            }}
            onFail={() => setFailed(true)}
          />
          <button type="button" className="btn-primary w-full text-[19px]" onClick={() => (near && at ? onChange(at) : setHint(true))}>
            <MapPin size={22} aria-hidden /> {tr("Namas čia")}
          </button>
          {hint && (
            <p role="alert" className="text-[17px] font-bold text-danger">
              {tr("Dar labiau priartinkite žemėlapį, kad matytumėte namus.")}
            </p>
          )}
        </>
      )}
      {failed && (
        <p role="alert" className="text-[17px] font-bold text-danger">
          {tr("Žemėlapis neatsidarė. Patikrinkite ryšį ir pasirinkite miestą dar kartą.")}
        </p>
      )}
      <button type="button" className="btn-ghost w-full text-[18px]" onClick={onHere}>
        <LocateFixed size={20} aria-hidden /> {tr("Esu pas tą žmogų dabar")}
      </button>
    </section>
  );
}
