"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { tr } from "@/lib/i18n";

/**
 * Public promo page to share as a link: the video plays, and when it ends a large tappable app icon
 * covers it and opens the app. The same button also sits under the video for anyone who skips ahead.
 */
export function Presentation() {
  const video = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(false);

  const play = () => {
    setEnded(false);
    setStarted(true);
    const v = video.current;
    if (!v) return;
    v.currentTime = 0;
    void v.play();
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center gap-5 px-4 py-6">
      <div className="relative w-full overflow-hidden rounded-3xl bg-surface-2 shadow-md" style={{ aspectRatio: "9 / 16" }}>
        <video
          ref={video}
          src="/video/pristatymas.mp4"
          poster="/video/pristatymas.jpg"
          playsInline
          controls={started && !ended}
          preload="metadata"
          className="h-full w-full object-cover"
          onPlay={() => setStarted(true)}
          onEnded={() => setEnded(true)}
        >
          {tr("Jūsų naršyklė nepalaiko vaizdo įrašų.")}
        </video>

        {!started && (
          <button
            type="button"
            onClick={play}
            className="absolute inset-0 grid place-items-center bg-black/25"
            aria-label={tr("Paleisti filmuką")}
          >
            <span className="grid h-24 w-24 place-items-center rounded-full bg-white/95 text-poster-navy shadow-lg">
              <Play size={44} fill="currentColor" aria-hidden />
            </span>
          </button>
        )}

        {ended && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-bg/95 px-6 text-center">
            <Link href="/" className="flex flex-col items-center gap-4 rounded-3xl p-3 focus-visible:outline-4" aria-label={tr("Atidaryti programėlę Pagalba šalia")}>
              <img src="/icons/icon-512.png" alt="" width={168} height={168} className="h-[168px] w-[168px] rounded-[40px] shadow-xl" />
              <span className="text-[30px] leading-tight font-black text-poster-navy">{tr("Atidaryti programėlę")}</span>
            </Link>
            <p className="text-[17px] font-bold text-poster-red">{tr("Paspauskite ikoną – programėlė atsidarys iškart")}</p>
            <button type="button" onClick={play} className="btn-ghost min-h-11">
              <RotateCcw size={18} aria-hidden />{" "}{tr("Žiūrėti dar kartą")}
            </button>
          </div>
        )}
      </div>

      <Link href="/" className="flex w-full items-center gap-4 rounded-3xl bg-brand p-4 text-on-brand shadow-md hover:bg-brand-strong">
        <img src="/icons/icon-192.png" alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-2xl" />
        <span className="flex flex-col">
          <span className="text-[22px] leading-tight font-extrabold">{tr("Atidaryti „Pagalba šalia“")}</span>
          <span className="text-[16px]">{tr("Nemokama, be reklamų")}</span>
        </span>
      </Link>
    </main>
  );
}
