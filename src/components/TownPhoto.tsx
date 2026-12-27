"use client";

import type { ReactNode } from "react";
import { DemoBanner } from "./AppShell";
import { useApp } from "./AppProvider";
import { tr } from "@/lib/i18n";
import photos from "@/lib/town-photos.json";
import towns from "@/lib/towns.json";

/** A picture of a town. `ai`: drawn by AI, said so under it; otherwise the photo's author and licence, which must be shown. */
interface TownPhoto {
  img: string;
  pos?: string;
  ai?: boolean;
  by?: string;
  licence?: string;
  source?: string;
}
const PHOTOS: Record<string, TownPhoto | undefined> = photos;
const DEFAULT = "/home/hero.jpg";

/** The member's own town behind the whole window; two hands in the sun until a town is chosen or has a picture. */
export function TownBackground({ plain = false }: { plain?: boolean }) {
  const { town } = useApp();
  const p = plain || !town ? undefined : PHOTOS[town];
  const img = p?.img ?? DEFAULT;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh overflow-hidden bg-[#7fb0e6]" aria-hidden>
      <img key={img} src={img} alt="" className="anim-fade h-full w-full object-cover" style={{ objectPosition: p?.pos ?? "50% 38%" }} />
      {/* A slightly deeper sky, so the white title reads on pale clouds too. */}
      <div className="absolute inset-x-0 top-0 h-[38%] bg-linear-to-b from-[#12306b]/55 to-transparent" />
    </div>
  );
}

/** Small print under the picture: who made it. */
export function PhotoCredit() {
  const { town } = useApp();
  const p = town ? PHOTOS[town] : undefined;
  if (!town || !p) return null;
  return (
    <p className="text-center text-[13px] text-muted">
      {town}.{" "}
      {p.ai ? (
        tr("Vaizdas sukurtas su DI")
      ) : (
        <a href={p.source} target="_blank" rel="noopener noreferrer" className="underline">
          {tr("Nuotrauka: {by}", { by: p.by ?? "" })}, {p.licence}
        </a>
      )}
    </p>
  );
}

/**
 * One screen over the picture: the title in the sky, everything else in see-through panels at the bottom, so the town
 * stays visible in between. `full`: the first view is only the sky and the town (and `first`, if given, at its
 * bottom); the rest starts below it.
 */
export function PhotoScreen({ title, kicker, lead, corner, full = false, first, children }: { title: ReactNode; kicker?: ReactNode; lead?: ReactNode; corner?: ReactNode; full?: boolean; first?: ReactNode; children?: ReactNode }) {
  return (
    <div className="on-photo flex min-h-full flex-1 flex-col">
      <DemoBanner />
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-3.5 pb-3">
        <div className={`flex flex-col justify-between ${full ? "mb-3 min-h-[calc(100dvh-3rem)]" : "min-h-[46dvh]"}`}>
        <header className="sky flex items-start justify-between gap-3 px-2.5 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-6">
          <div className="flex min-w-0 items-center gap-3.5">
            {lead}
            <div className="min-w-0">
              {kicker && <p className="text-[18px] font-semibold">{kicker}</p>}
              <h1 className={`${lead ? "text-[29px]" : "text-[33px]"} leading-[1.08] font-black tracking-tight`}>{title}</h1>
            </div>
          </div>
          {corner}
        </header>
        {first && <div className="space-y-3">{first}</div>}
        </div>
        <div className="mt-auto space-y-3">{children}</div>
      </div>
    </div>
  );
}

/** Pick the town from the list; the picture behind follows at once. */
export function TownSelect({ id, className = "field", value, onChange, disabled }: { id: string; className?: string; value: string; onChange: (town: string) => void; disabled?: boolean }) {
  return (
    <select id={id} className={className} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      <option value="" disabled>
        {tr("Pasirinkite artimiausią miestą")}
      </option>
      {towns.map((t) => (
        <option key={t}>{t}</option>
      ))}
    </select>
  );
}
