"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { DemoBanner } from "./AppShell";
import { LanguagePicker } from "./LanguagePicker";
import { usePager } from "./Pager";
import { tr } from "@/lib/i18n";

/**
 * The top of a screen: one big picture that scrolls away with everything else, and the title on a card over its edge.
 * There are no fixed bars at the top or bottom of the app; the way back sits on the picture.
 */
export function Hero({ img, alt, pos = "50% 50%", tall = false, kicker, title, sub, back, lang = false }: { img: string; alt: string; pos?: string; tall?: boolean; kicker?: ReactNode; title: ReactNode; sub?: ReactNode; back?: { href: string; label?: string }; lang?: boolean }) {
  const pager = usePager();
  const pill = "inline-flex min-h-12 items-center rounded-full bg-surface px-5 text-[17px] font-bold text-ink shadow-md hover:bg-surface-2";
  return (
    <div className="mb-5">
      <DemoBanner />
      <div className="relative">
        <img src={img} alt={alt} className={`block w-full rounded-b-[36px] object-cover md:rounded-[36px] ${tall ? "h-[330px] md:h-[420px]" : "h-[250px] md:h-[340px]"}`} style={{ objectPosition: pos }} />
        {(back || lang) && (
          <div className="absolute inset-x-4 top-[calc(0.75rem+env(safe-area-inset-top))] flex justify-between">
            {back && pager ? (
              <button type="button" onClick={() => pager.go(back.href)} className={pill}>
                {back.label ?? tr("Pradžia")}
              </button>
            ) : back ? (
              <Link href={back.href} className={pill}>
                {back.label ?? tr("Pradžia")}
              </Link>
            ) : (
              <span />
            )}
            {lang && (
              <span className="rounded-full bg-surface px-2 shadow-md">
                <LanguagePicker />
              </span>
            )}
          </div>
        )}
      </div>
      <div className="relative mx-4 -mt-12 rounded-[28px] bg-surface px-5 py-4 shadow-[0_2px_12px_rgba(43,38,34,0.08)]">
        {kicker && <p className="text-[17px] font-semibold text-muted">{kicker}</p>}
        <h1 className="text-[29px] leading-[1.12] font-black tracking-tight text-poster-navy md:text-[38px]">{title}</h1>
        {sub && <p className="mt-1.5 text-[18px] leading-snug font-semibold text-muted">{sub}</p>}
      </div>
    </div>
  );
}

const TONES = {
  teal: "bg-brand text-on-brand hover:bg-brand-strong",
  yellow: "bg-poster-yellow text-on-poster-yellow",
  red: "bg-poster-red text-white",
  navy: "bg-poster-navy text-white",
};

/** One thing to do: a picture, a few big words, the whole card is the link. Fills the height it is given. */
export function BigCard({ href, img, alt = "", pos = "50% 50%", tone, title, sub }: { href: string; img?: string; alt?: string; pos?: string; tone: keyof typeof TONES; title: ReactNode; sub?: ReactNode }) {
  return (
    <Link href={href} className={`flex min-h-full flex-1 flex-col overflow-hidden rounded-[32px] ${TONES[tone]}`}>
      {img && <img src={img} alt={alt} className="block min-h-[240px] w-full flex-1 basis-0 object-cover" style={{ objectPosition: pos }} />}
      <span className="block px-6 pt-5 pb-6">
        <span className="block text-[34px] leading-[1.05] font-black tracking-tight">{title}</span>
        {sub && <span className="mt-2 block text-[19px] leading-snug font-semibold">{sub}</span>}
      </span>
    </Link>
  );
}
