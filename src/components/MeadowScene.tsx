"use client";

import { useId } from "react";

type Flower = [x: number, y: number, size: number, color: string];
const RED = "#e23d2e", YELLOW = "#ffd23f", PINK = "#f06fa4", VIOLET = "#8d5cc4", WHITE = "#ffffff", ORANGE = "#f58a1f";
/** Far flowers are small, near ones large. */
const FAR: Flower[] = [[18, 146, 2.2, RED], [36, 141, 2, YELLOW], [54, 146, 2.2, PINK], [74, 142, 2, WHITE], [92, 149, 2.4, VIOLET], [112, 146, 2, YELLOW], [128, 154, 2.4, RED], [262, 150, 2.2, PINK], [280, 144, 2, YELLOW], [298, 148, 2.4, RED], [318, 142, 2, WHITE], [336, 147, 2.4, VIOLET], [46, 156, 2.6, YELLOW], [100, 160, 2.6, PINK], [290, 158, 2.6, VIOLET], [326, 156, 2.6, ORANGE]];
const NEAR: Flower[] = [[16, 184, 6, RED], [40, 193, 5, YELLOW], [60, 180, 5.5, VIOLET], [84, 192, 6, PINK], [108, 183, 5, WHITE], [130, 195, 5.5, ORANGE], [246, 194, 5.5, YELLOW], [268, 183, 6, RED], [292, 194, 5, WHITE], [312, 181, 6, PINK], [336, 192, 5.5, VIOLET]];

function Bloom({ f: [x, y, r, color] }: { f: Flower }) {
  return (
    <g>
      <path d={`M${x} ${y}q${r * 0.4} ${r * 2} 0 ${r * 5}`} stroke="#2f7d3a" strokeWidth={r * 0.35} fill="none" />
      <path d={`M${x} ${y + r * 2.8}q${r * 1.6}-${r * 1.4} ${r * 2.2}-${r * 0.3}q-${r} ${r * 0.9}-${r * 2.2} ${r * 0.3}z`} fill="#3f9a49" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={x} cy={y - r * 0.72} rx={r * 0.52} ry={r * 0.74} fill={color} stroke="#000" strokeOpacity=".08" strokeWidth=".4" transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <circle cx={x} cy={y} r={r * 0.42} fill={color === YELLOW ? "#b5651d" : "#ffc928"} />
    </g>
  );
}

/** Sunny hills with flowers and a waterfall: decorative, shown faded behind content. The water moves unless motion is reduced. */
export function MeadowScene({ className = "" }: { className?: string }) {
  const id = useId().replace(/[^\w-]/g, "");
  const u = (n: string) => `url(#${id}${n})`;
  return (
    <svg viewBox="0 0 354 210" preserveAspectRatio="xMidYMax slice" className={`block ${className}`} aria-hidden>
      <defs>
        <linearGradient id={id + "s"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5cb8ea" /><stop offset=".7" stopColor="#c9ecf7" /><stop offset="1" stopColor="#fdf0cf" /></linearGradient>
        <radialGradient id={id + "g"}><stop offset="0" stopColor="#fff3b0" /><stop offset=".35" stopColor="#ffe27a" stopOpacity=".6" /><stop offset="1" stopColor="#ffe27a" stopOpacity="0" /></radialGradient>
        <linearGradient id={id + "m"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fa8c9" /><stop offset="1" stopColor="#b3d3d8" /></linearGradient>
        <linearGradient id={id + "h1"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a4d65e" /><stop offset="1" stopColor="#6fb84c" /></linearGradient>
        <linearGradient id={id + "h2"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7ecb58" /><stop offset="1" stopColor="#3f9a45" /></linearGradient>
        <linearGradient id={id + "h3"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#58b04a" /><stop offset="1" stopColor="#2c7f3b" /></linearGradient>
        <linearGradient id={id + "r"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a9988a" /><stop offset="1" stopColor="#6d6058" /></linearGradient>
        <linearGradient id={id + "w"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe9fb" /><stop offset="1" stopColor="#5db9e6" /></linearGradient>
        <linearGradient id={id + "p"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fdcf5" /><stop offset="1" stopColor="#2f93cf" /></linearGradient>
        <clipPath id={id + "f"}><path d="M177 66h30l6 78h-42z" /></clipPath>
      </defs>
      <rect width="354" height="210" fill={u("s")} />
      <circle cx="66" cy="40" r="39" fill={u("g")} />
      <circle cx="66" cy="40" r="17" fill="#ffd84d" />
      <g fill="#fff" opacity=".92">
        <path d="M112 38a9 9 0 0 1 16-6 12 12 0 0 1 22 4 8 8 0 0 1 3 15h-39a7 7 0 0 1-2-13z" />
        <path d="M272 30a8 8 0 0 1 14-5 11 11 0 0 1 20 4 7 7 0 0 1 2 13h-35a6.5 6.5 0 0 1-1-12z" />
      </g>
      <path d="M0 110l48-44 34 28 44-46 52 40 40-34 46 38 38-26 52 36v40H0z" fill={u("m")} />
      <path d="M126 48l-15 16 10-2 7 5 8-6 9 2zM218 54l-13 11 9-1 6 4 7-5 7 1z" fill="#fff" opacity=".85" />
      <path d="M0 118q70-34 150-8t204-12v60H0z" fill={u("h1")} />
      {/* cliff and waterfall */}
      <path d="M138 146c0-22 4-34 12-44 4-14 10-30 24-37h38c14 5 20 20 24 34 9 12 13 26 14 47z" fill={u("r")} />
      <path d="M150 104l14 6-6 14 10 12M236 100l-14 8 8 12-9 14" fill="none" stroke="#4e443e" strokeOpacity=".35" strokeWidth="2" />
      <path d="M150 92c4-16 12-28 26-30l3 7c-8 4-12 12-14 22zM209 62c14 2 22 14 27 32l-14-2c-3-10-6-18-14-22z" fill="#5fb54c" />
      <path d="M177 66h30l6 78h-42z" fill={u("w")} />
      <g clipPath={u("f")} stroke="#fff" strokeLinecap="round" fill="none">
        <g className="anim-water" strokeDasharray="16 9">
          <path d="M182 40l-4 130M191 40l-1 130M200 40l2 130" strokeWidth="3.2" opacity=".9" />
          <path d="M186.5 32l-3 138M196 34l1 136M204.5 36l4 134" strokeWidth="1.8" opacity=".7" />
        </g>
      </g>
      <path d="M176 66q16-5 32 0l-1 4q-15-4-30 0z" fill="#e9fbff" />
      {/* middle hills, pool and stream */}
      <path d="M0 138q64-22 132-2 14 6 22 14l-6 60H0zM354 132q-56-18-104 6-12 6-20 12l10 60h114z" fill={u("h2")} />
      <path d="M134 150q58-15 116 0 10 12-10 20 16 18 34 40H118q10-26 34-40-28-8-18-20z" fill={u("p")} />
      <path d="M158 160q12-4 24 0M196 166q14-4 28 0M168 182q14-4 28 0M196 196q14-4 26 0" stroke="#fff" strokeOpacity=".7" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <g fill="#fff" className="anim-mist">
        <ellipse cx="176" cy="146" rx="13" ry="6" opacity=".85" /><ellipse cx="194" cy="148" rx="16" ry="7" opacity=".9" /><ellipse cx="210" cy="146" rx="12" ry="5.5" opacity=".8" />
      </g>
      {/* trees */}
      {[[30, 126, 1], [312, 122, 1.1], [334, 130, 0.8]].map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d="M-2.5 0h5l1 16h-7z" fill="#7a4b2a" /><circle cy="-8" r="13" fill="#3c9444" /><circle cx="-6" cy="-3" r="8" fill="#358a3f" /><circle cx="4" cy="-13" r="7" fill="#5cb552" />
        </g>
      ))}
      {FAR.map((f) => <Bloom key={`${f[0]}.${f[1]}`} f={f} />)}
      <path d="M0 176q66-20 132 4 12 6 8 30H0zM354 174q-54-18-104 6-14 8-8 30h112z" fill={u("h3")} />
      {NEAR.map((f) => <Bloom key={`${f[0]}.${f[1]}`} f={f} />)}
      {/* butterfly */}
      <g transform="translate(118 118) rotate(-14)"><path d="M0 0c-3-9-13-8-10-1 1 3 5 3 10 1zM0 0c3-9 13-8 10-1-1 3-5 3-10 1zM0 0c-6 0-9 6-4 7 3 0 4-3 4-7zM0 0c6 0 9 6 4 7-3 0-4-3-4-7z" fill="#f58a1f" stroke="#7a3d0a" strokeWidth=".5" /><path d="M0-3v9" stroke="#3b2414" strokeWidth="1.3" strokeLinecap="round" /></g>
    </svg>
  );
}

/** The scene behind a whole page: hills at the bottom of the screen, the same sky continuing up to the header. */
export function MeadowPage() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 flex flex-col justify-end overflow-hidden bg-[#5cb8ea] opacity-60" aria-hidden>
      <MeadowScene className="h-[max(320px,59.4vw)] w-full shrink-0" />
    </div>
  );
}
