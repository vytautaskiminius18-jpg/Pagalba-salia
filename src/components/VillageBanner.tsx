"use client";

import { tr } from "@/lib/i18n";
/** Bright illustrated header: a sunny village and two neighbours sharing a shopping basket. */
export function VillageBanner({ className = "" }: { className?: string }) {
  return (
    <div className={`overflow-hidden rounded-3xl bg-[#8fd3f4] ${className}`}>
      <svg
        viewBox="0 0 354 150"
        className="block h-[150px] w-full"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={tr("Saulėtas kaimas: namai, medis ir du kaimynai su pirkinių krepšiu")}
      >
        <circle cx="300" cy="38" r="22" fill="#ffd23f" />
        <path d="M0 110q90-30 180-6t174-10v56H0z" fill="#7cc36b" />
        <path d="M0 124q100-18 200 0t154-4v30H0z" fill="#4fa44a" />
        <rect x="30" y="70" width="54" height="42" fill="#fff4d6" />
        <path d="M24 72l33-26 33 26z" fill="#d93a2b" />
        <rect x="50" y="88" width="14" height="24" fill="#1d2a6b" />
        <rect x="104" y="80" width="44" height="34" fill="#fde7da" />
        <path d="M98 82l28-22 28 22z" fill="#1d5fd1" />
        <rect x="118" y="90" width="12" height="10" fill="#8fd3f4" />
        <circle cx="176" cy="84" r="16" fill="#3b8f3a" />
        <rect x="173" y="96" width="6" height="16" fill="#7a4b2a" />
        <circle cx="232" cy="86" r="8" fill="#e8b48a" />
        <path d="M220 130v-26a12 12 0 0 1 24 0v26z" fill="#9b6fb0" />
        <circle cx="272" cy="84" r="8" fill="#c98a5e" />
        <path d="M260 130v-28a12 12 0 0 1 24 0v28z" fill="#f08a24" />
        <path d="M244 108h16" stroke="#2b2622" strokeWidth="4" strokeLinecap="round" />
        <rect x="245" y="110" width="14" height="12" rx="3" fill="#ffd23f" stroke="#2b2622" strokeWidth="1.5" />
        <path d="M250 64a3 3 0 0 1 5 0a3 3 0 0 1 5 0c0 4-5 7-5 7s-5-3-5-7z" fill="#d93a2b" />
      </svg>
    </div>
  );
}
