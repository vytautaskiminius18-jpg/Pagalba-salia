"use client";

import type { ReactNode } from "react";
import { tr } from "@/lib/i18n";

/** Welcome header for sign-in and onboarding: title on the left, the photo of two helping hands on the right. */
export function HelpingHeartArt({ title, sub, className = "" }: { title: ReactNode; sub: ReactNode; className?: string }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_130px] items-center gap-3 ${className}`}>
      <div>
        <h1 className="text-[28px] leading-[1.1] font-black tracking-tight text-poster-navy">{title}</h1>
        <p className="mt-1 text-[17px] leading-snug font-bold text-poster-red">{sub}</p>
      </div>
      <div className="h-[190px] overflow-hidden rounded-3xl bg-surface-2">
        <img
          src="/home/hero.jpg"
          alt={tr("Dvi rankos tiesiasi viena į kitą saulėtame kaime")}
          className="h-full w-full object-cover"
          style={{ objectPosition: "60% 25%" }}
        />
      </div>
    </div>
  );
}
