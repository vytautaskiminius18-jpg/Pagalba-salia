import { useId } from "react";
import { BACKGROUND, CLOTHES, EYES, HAIRS, SKINS } from "@/lib/avatar";

const HEAD_M = "M66 84C64 54 79 38 100 38s36 16 34 46c0 17-3 29-9 39-6 11-16 19-25 19s-19-8-25-19c-6-10-9-22-9-39z";
const HEAD_F = "M67 84C65 54 80 39 100 39s35 15 33 45c0 17-4 30-11 40-6 10-14 17-22 17s-16-7-22-17c-7-10-11-23-11-40z";
const mirror = "matrix(-1 0 0 1 200 0)";

const CURLS_BACK: [number, number, number][] = [[62, 74, 15], [60, 94, 14], [138, 74, 15], [140, 94, 14], [68, 53, 16], [132, 53, 16], [82, 36, 17], [118, 36, 17], [100, 31, 18], [64, 111, 11], [136, 111, 11]];
const CURLS_FRONT: [number, number, number][] = [[70, 68, 10], [80, 60, 12], [94, 57, 12], [108, 58, 12], [121, 61, 11], [130, 69, 10]];

/** Front hair, one or more shapes a style. Hairlines sit low and fringes cover part of the forehead. */
const FRONT: Record<number, string[]> = {
  0: ["M65 100C60 84 58 66 62 50 68 29 84 19 103 19c24 0 38 15 38 39 1 16-2 30-6 42l-4-1c0-9 0-17-3-24-3-6-8-9-15-10-10 0-21-1-30-4-5 4-9 9-10 14-1 8-1 15-3 23z"],
  1: ["M67 60C62 35 78 17 102 16c24-1 39 15 37 38 0 5-1 9-4 13-2-4-5-7-9-8q1 4 0 7-5-2-8-7 0 5-2 8-5-3-8-8-1 6-4 9-5-3-7-8-2 5-6 8-4-3-5-8-2 5-6 7-3-2-4-6c-3 2-6 5-8 9-1-4-2-8-1-12z"],
  2: ["M95 43C85 54 77 64 71 76c-4 14-1 36-4 58-1 14-3 26-7 36-8 2-15 0-19-4 5-24 12-44 11-74C48 50 62 20 96 20z", "M91 40c9 15 21 27 35 36 6 14 5 36 8 58 1 14 3 26 7 36 8 2 14 0 18-4-5-24-11-44-11-74C153 48 134 19 100 19c-7 0-11 8-9 21z"],
  3: ["M95 43C86 54 78 64 71 76c-6 14 2 22-2 36-4 12 3 20-1 32-2 10-6 16-13 18-9 0-16-7-16-18 0-9 6-14 4-25-2-10 8-16 8-28C46 50 62 20 96 20z", "M91 40c9 15 21 27 35 36 7 14-1 22 3 36 4 12-3 20 1 32 2 10 6 16 13 18 9 0 16-7 16-18 0-9-6-14-4-25 2-10-7-16-7-28C153 48 134 19 100 19c-7 0-11 8-9 21z"],
  4: ["M70 70c-3 18-1 38-3 62-7 4-15 3-19-1 2-14 6-26 6-42 0-10 6-17 16-19z", "M130 70c3 18 1 38 3 62 7 4 15 3 19-1-2-14-6-26-6-42 0-10-6-17-16-19z", "M62 98C49 50 65 19 100 19s51 31 38 79c-1-9-3-17-7-24-19-5-43-5-62 0-4 7-6 15-7 24z"],
  5: ["M65 98C54 52 68 21 100 21s46 31 35 77c-1-9-3-16-6-22-4-7-9-10-16-12-9-2-20-3-28 0-8 3-13 10-15 18-2 6-3 11-5 16z"],
};
FRONT[7] = FRONT[5];

type Curve = number[]; // x0 y0 x1 y1 x2 y2 x3 y3
/** Pairs of curves: single hairs are drawn evenly from the first to the second. */
const FLOW: Record<number, [Curve, Curve][]> = {
  0: [[[70, 76, 84, 60, 108, 61, 129, 74], [62, 62, 72, 14, 130, 10, 142, 66]]],
  1: [[[69, 68, 68, 44, 80, 28, 98, 20], [136, 68, 140, 44, 128, 26, 106, 19]], [[78, 70, 78, 50, 90, 36, 106, 30], [126, 70, 128, 50, 122, 38, 110, 32]]],
  2: [[[95, 42, 84, 54, 72, 74, 62, 168], [90, 22, 50, 38, 54, 92, 43, 164]], [[92, 40, 104, 58, 128, 76, 140, 168], [100, 21, 150, 34, 146, 92, 157, 164]]],
  3: [[[95, 42, 80, 60, 74, 104, 60, 158], [90, 22, 44, 44, 66, 100, 43, 150]], [[92, 40, 118, 62, 126, 104, 140, 158], [100, 21, 156, 40, 134, 100, 157, 150]]],
  4: [[[99, 21, 74, 30, 64, 52, 65, 92], [101, 21, 126, 30, 136, 52, 135, 92]], [[69, 78, 68, 100, 67, 118, 65, 132], [56, 82, 55, 100, 53, 116, 50, 130]], [[131, 78, 132, 100, 133, 118, 135, 132], [144, 82, 145, 100, 147, 116, 150, 130]]],
  5: [[[66, 92, 62, 58, 74, 34, 97, 22], [134, 92, 138, 58, 126, 34, 103, 22]]],
};
FLOW[7] = FLOW[5];
const strands = (pairs: [Curve, Curve][], n: number) =>
  pairs.flatMap(([a, b]) => Array.from({ length: n }, (_, k) => {
    const v = a.map((x, i) => +(x + (b[i] - x) * ((k + 0.5) / n)).toFixed(1));
    return `M${v[0]} ${v[1]}C${v.slice(2).join(" ")}`;
  }));

/**
 * Portrait drawn from its parts (see lib/avatar.ts): natural proportions, light from the upper left.
 * Decorative: the name is always next to it.
 */
export function AvatarArt({ parts, size }: { parts: number[]; size: number }) {
  const id = useId().replace(/[^\w-]/g, "");
  const u = (n: string) => `url(#${id}${n})`;
  const [face, skin, hair, hairColor, eyes, beard, glasses, outfit, outfitColor, background] = parts;
  const [lit, base, shade, lips] = SKINS[skin];
  const [hl, hb, hd] = HAIRS[hairColor];
  const man = face % 2 === 1, older = face > 1;
  const head = man ? HEAD_M : HEAD_F;
  const cloth = CLOTHES[outfitColor];
  const brow = hairColor > 4 ? "#77797f" : hairColor === 3 ? "#9b7238" : hd;
  const longHair = hair === 2 || hair === 3;
  const front = FRONT[hair] ?? [];
  const hairs = FLOW[hair] ? strands(FLOW[hair], size > 100 ? 18 : 8) : [];

  const eyeShape = "M74.5 91.5c4-6 14-8 20.5 .6-6 4.9-15 5-20.5-.6z";
  const eye = (
    <g>
      <path d={eyeShape} fill="#f4efea" />
      <g clipPath={u("eye")}>
        <circle cx="85" cy="90" r="5.2" fill={EYES[eyes]} />
        <circle cx="85" cy="91.5" r="3.6" fill="#fff" opacity=".14" />
        <circle cx="85" cy="90" r="5" fill="none" stroke="#1a1210" strokeOpacity=".5" strokeWidth="1.1" />
        <circle cx="85" cy="90" r="2.3" fill="#120d0c" />
        <path d="M73 91q11-11 23 1v-10H73z" fill="#0" opacity=".22" filter={u("b1")} />
      </g>
      <circle cx="83.4" cy="88.3" r="1" fill="#fff" />
      <path d={man ? "M74 91.300c4.5-6 14-7.8 21 .7" : "M72.5 90.300q1.5 .7 2.2 .4c4.5-6 13.5-7.6 20.3 1.3"} fill="none" stroke="#2a1a14" strokeWidth={man ? 1.5 : 2} strokeLinecap="round" />
      <path d="M76.5 93.500q8 4.5 16.5-.2" fill="none" stroke={shade} strokeWidth=".9" strokeLinecap="round" opacity=".8" />
      <path d="M75 85.500q9-5.5 19.5 .8" fill="none" stroke={shade} strokeWidth="1.3" strokeLinecap="round" opacity=".8" />
      <path d="M78 98q7 3 13 .5" fill="none" stroke={shade} strokeWidth="1.2" strokeLinecap="round" opacity={older ? 0.8 : 0.3} />
      {older && <path d="M70.5 90l-3.5-2M70.5 93l-4 .3" fill="none" stroke={shade} strokeWidth="1.1" strokeLinecap="round" opacity=".75" />}
      <path d={man ? "M70.5 81.500c5-5.5 14-7 24.5-3.500l-.5 3.800C86 79.5 78 79.5 70.5 81.500z" : "M71 80.500c6-5.5 13-6.5 23.5-3l-.5 2.300C86 77.8 78.5 77.8 71 80.500z"} fill={brow} opacity=".88" />
      <path d="M75 79.500l3-2.500M79 78.800l3-2.700M83 78.500l3-2.500M87 78.800l2.5-2.3" stroke={brow} strokeWidth=".8" strokeLinecap="round" opacity=".7" />
    </g>
  );

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className="block shrink-0 rounded-full" aria-hidden>
      <defs>
        <radialGradient id={id + "bg"} cx=".35" cy=".25" r=".95">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".14" />
        </radialGradient>
        <radialGradient id={id + "sk"} gradientUnits="userSpaceOnUse" cx="88" cy="74" r="74">
          <stop offset="0" stopColor={lit} />
          <stop offset=".55" stopColor={base} />
          <stop offset="1" stopColor={shade} />
        </radialGradient>
        <linearGradient id={id + "hr"} gradientUnits="userSpaceOnUse" x1="70" y1="24" x2="136" y2="150">
          <stop offset="0" stopColor={hl} />
          <stop offset=".4" stopColor={hb} />
          <stop offset="1" stopColor={hd} />
        </linearGradient>
        <linearGradient id={id + "cl"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
        <filter id={id + "b3"} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id={id + "b1"} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2" /></filter>
        <clipPath id={id + "hd"}><path d={head} /></clipPath>
        <clipPath id={id + "eye"}><path d={eyeShape} /></clipPath>
        <clipPath id={id + "fr"}>{front.map((d) => <path key={d} d={d} />)}</clipPath>
      </defs>
      <rect width="200" height="200" fill={BACKGROUND[background]} />
      <rect width="200" height="200" fill={u("bg")} />

      {/* hair behind */}
      <g fill={u("hr")}>
        {hair === 2 && <path d="M55 92C49 44 70 21 100 21s51 23 45 71c-1 28 5 50 8 74-30 14-76 14-106 0 3-24 9-46 8-74z" />}
        {hair === 3 && <path d="M57 88C51 45 72 24 100 24s49 21 43 64c0 14 11 20 8 35-2 11 7 17 2 30-4 12-14 17-22 14H69c-8 3-18-2-22-14-5-13 4-19 2-30-3-15 8-21 8-35z" />}
        {hair === 4 && <path d="M58 90C52 46 72 25 100 25s48 21 42 65c0 16 5 28 4 42-10 8-24 8-30 2H84c-6 6-20 6-30-2-1-14 4-26 4-42z" />}
        {hair === 5 && <circle cx="100" cy="24" r="16" />}
        {hair === 7 && <path d="M124 38c22 4 32 22 31 48-1 22 8 40 0 64-10 6-20 2-24-6 6-26 2-60-7-106z" />}
        {hair === 6 && CURLS_BACK.map(([x, y, r]) => <circle key={`${x}.${y}`} cx={x} cy={y} r={r} />)}
      </g>

      {/* neck and shoulders */}
      <path d={man ? "M77 116h46v36c0 10-46 10-46 0z" : "M82 116h36v36c0 10-36 10-36 0z"} fill={base} />
      <path d={man ? "M78 124c10 25 34 25 44 0v14c-11 14-33 14-44 0z" : "M83 124c8 23 26 23 34 0v14c-8 13-26 13-34 0z"} fill={shade} opacity=".75" filter={u("b1")} />
      <path d={outfit === 0 ? "M78 148c10 16 34 16 44 0l10 6-32 26-32-26z" : "M84 146h32l6 10-22 22-22-22z"} fill={base} />
      <g>
        {[cloth, u("cl")].map((f, i) => (
          <path key={i} fill={f} d={man
            ? (outfit === 0 ? "M10 206c1-34 18-44 40-49 12-3 20-5 26-9 8 19 40 19 48 0 6 4 14 6 26 9 22 5 39 15 40 49z" : "M10 206c1-34 18-44 40-49 14-3 24-7 30-13l20 26 20-26c6 6 16 10 30 13 22 5 39 15 40 49z")
            : (outfit === 0 ? "M22 206c1-32 15-42 35-47 10-3 16-5 21-9 8 20 36 20 44 0 5 4 11 6 21 9 20 5 34 15 35 47z" : "M22 206c1-32 15-42 35-47 13-3 21-7 26-13l17 26 17-26c5 6 13 10 26 13 20 5 34 15 35 47z")} />
        ))}
        {outfit === 0 && <path d="M77 149c8 20 38 20 46 0" fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="3" />}
        {outfit === 1 && (
          <>
            <path d="M82 143l18 27-13 14-15-33zM118 143l-18 27 13 14 15-33z" fill={cloth} />
            <path d="M82 143l18 27-13 14-15-33zM118 143l-18 27 13 14 15-33z" fill="#fff" opacity=".2" />
            <path d="M100 172v30M87 184l13-14 13 14" fill="none" stroke="#000" strokeOpacity=".28" strokeWidth="1.5" />
            <circle cx="103.5" cy="186" r="1.6" fill="#fff" opacity=".85" />
          </>
        )}
        {outfit === 2 && (
          <>
            <path d="M70 146c-6 8-8 16-4 24 10 12 22 14 34 14s24-2 34-14c4-8 2-16-4-24-4 16-16 24-30 24s-26-8-30-24z" fill={cloth} />
            <path d="M70 146c-6 8-8 16-4 24 10 12 22 14 34 14s24-2 34-14c4-8 2-16-4-24-4 16-16 24-30 24s-26-8-30-24z" fill="#000" opacity=".16" />
            <path d="M88 182l-2 20M112 182l2 20" stroke="#fff" strokeOpacity=".85" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {outfit === 3 && (
          <>
            <path d="M80 134c10 9 30 9 40 0l8 26c-14 26-42 26-56 0z" fill={cloth} />
            <path d="M80 134c10 9 30 9 40 0l8 26c-14 26-42 26-56 0z" fill={u("cl")} />
            <path d="M76 154c14 11 34 11 48 0M86 141l-3 18M95 143l-1 20M105 143l1 20M114 141l3 18" fill="none" stroke="#000" strokeOpacity=".14" strokeWidth="1.5" />
            <path d="M80 134c10 9 30 9 40 0" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="2" />
          </>
        )}
      </g>

      {/* ears */}
      {!longHair && hair !== 4 && [undefined, mirror].map((m, i) => (
        <g key={i} transform={m}>
          <path d="M68 84c-6-5-11-1-10 7 1 9 6 16 12 14z" fill={i ? shade : base} />
          <path d="M66 88c-4-2-5 2-4 6s3 6 5 6" fill="none" stroke={shade} strokeWidth="1.3" />
        </g>
      ))}

      {/* head */}
      <path d={head} fill={u("sk")} />
      <g clipPath={u("hd")}>
        <path d="M136 60c4 40-8 70-30 84h32z" fill={shade} opacity=".45" filter={u("b3")} />
        <path d="M70 100c4 16 12 28 20 36l-24 4z" fill={shade} opacity=".25" filter={u("b3")} />
        <ellipse cx="77" cy="107" rx="9" ry="6" fill="#e2604f" opacity={man ? ".13" : ".24"} filter={u("b3")} />
        <ellipse cx="123" cy="107" rx="9" ry="6" fill="#e2604f" opacity={man ? ".13" : ".24"} filter={u("b3")} />
        <ellipse cx="94" cy="72" rx="14" ry="5" fill="#fff" opacity=".12" filter={u("b3")} />
        {/* eye sockets */}
        <path d="M72 82q12-7 23 3v5H73zM128 82q-12-7-23 3v5h22z" fill={shade} opacity=".35" filter={u("b1")} />
        {/* hair shadow on the forehead */}
        {hair !== 8 && <path d="M62 78c10-10 66-10 76 0V34H62z" fill={shade} opacity=".35" filter={u("b3")} />}
        {front.map((d) => <path key={d} d={d} transform="translate(0 4)" fill={shade} opacity=".75" filter={u("b1")} />)}
        {/* beard */}
        {beard === 1 && <path d="M67 98c4 8 10 9 17 9 6 0 10-1 16-1s10 1 16 1c7 0 13-1 17-9 1 30-15 46-33 46S66 128 67 98z" fill={hd} opacity=".28" filter={u("b1")} />}
        {(beard === 2 || beard === 3) && (
          <g fill={u("hr")}>
            <path d="M65 90c3 14 8 19 16 20 7 0 11-3 19-3s12 3 19 3c8-1 13-6 16-20 3 34-14 55-35 55S62 124 65 90zM87 118c-1 7 5 11 13 11s14-4 13-11c-3-4-8-5-13-5s-10 1-13 5z" fillRule="evenodd" />
          </g>
        )}
      </g>
      {beard === 3 && <path d="M68 108c3 12 8 17 14 19 4 6 11 7 18 7s14-1 18-7c6-2 11-7 14-19 3 28-10 52-32 52s-35-24-32-52z" fill={u("hr")} />}
      {beard === 3 && <path d="M80 134c4 10 8 16 12 20M100 138v19M120 134c-4 10-8 16-12 20" fill="none" stroke={hl} strokeWidth="1.3" strokeLinecap="round" opacity=".45" />}

      {/* nose */}
      <path d="M103 84c2 9 5 16 7 21 1 4-3 6-10 6z" fill={shade} opacity=".38" filter={u("b1")} />
      <path d="M98 86c-1 8-1 13 0 18" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".28" filter={u("b1")} />
      <path d="M91.5 107c1.5 3 5 1.5 8.5 3.5 3.5-2 7-.5 8.5-3.5" fill="none" stroke={shade} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M94.5 108.6q1.8-1.3 3.3 .5M105.5 108.6q-1.8-1.3-3.3 .5" fill="none" stroke="#4a2218" strokeOpacity=".6" strokeWidth="1.4" strokeLinecap="round" />

      {/* eyes */}
      {eye}
      <g transform={mirror}>{eye}</g>

      {/* mouth */}
      <path d="M87 120c5-1.5 9-4 11-3.2q2 .8 4 0c2-.8 6 1.7 11 3.2-6 1.8-20 1.8-26 0z" fill={lips} />
      <path d="M87 120c6 1.8 20 1.8 26 0-3 5.5-8 7.5-13 7.5s-10-2-13-7.5z" fill={lips} opacity={man ? ".7" : ".92"} />
      <path d="M94 124q6 1.5 11 0" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".32" fill="none" />
      <path d={beard > 1 ? "M89 120q11 2.6 22 0" : "M83.5 117q2 2.6 5 3 11.5 2.8 23 0 3-.4 5-3"} fill="none" stroke="#5a211c" strokeOpacity=".75" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M95 131.5q5 2 10 0" fill="none" stroke={shade} strokeWidth="1.5" strokeLinecap="round" opacity={beard > 1 && beard < 4 ? 0 : 0.6} />
      {beard > 1 && <path d="M100 113c-5-2.5-12 0-17 7.5 6 1 12-1.5 17-2.5 5 1 11 3.5 17 2.5-5-7.5-12-10-17-7.5z" fill={u("hr")} />}
      {older && (
        <g fill="none" stroke={shade} strokeLinecap="round" opacity=".8">
          <path d="M88 109c-4 3-6 7-6.5 11M112 109c4 3 6 7 6.5 11" strokeWidth="1.5" />
          {hair === 8 && <path d="M84 69q16-4 32 0M88 63.5q12-2.5 24 0" strokeWidth="1.2" opacity=".7" />}
        </g>
      )}

      {/* hair in front, single hairs, shine */}
      {hair === 1 && [undefined, mirror].map((m, i) => <path key={i} transform={m} d="M64 100c-4-20-3-40 6-52l8 12c-5 8-7 20-8 40z" fill={u("hr")} opacity=".85" />)}
      <g fill={u("hr")}>
        {front.map((d) => <path key={d} d={d} />)}
        {hair === 6 && <path d="M66 66C66 40 80 30 100 30s34 10 34 36c-20-10-48-10-68 0z" />}
        {hair === 6 && CURLS_FRONT.map(([x, y, r]) => <circle key={`${x}.${y}`} cx={x} cy={y} r={r} />)}
      </g>
      <g clipPath={u("fr")} fill="none" strokeLinecap="round">
        {hairs.map((d, k) => <path key={d} d={d} stroke={k % 2 ? hl : hd} strokeWidth={k % 3 ? 0.8 : 1.5} opacity={k % 2 ? 0.38 : 0.26} />)}
        <path d="M70 46C82 30 112 26 130 42" stroke="#fff" strokeWidth="7" opacity=".16" filter={u("b3")} />
      </g>
      <g fill="none" stroke={hl} strokeLinecap="round" strokeWidth="1.4" opacity=".55">
        {hair === 5 && <path d="M88 20c5-8 18-9 23-1M89 27c7-7 16-7 21-1M93 34c5-4 10-4 14 0" />}
        {hair === 7 && <path d="M138 50c14 22 8 52 12 92M132 46c12 20 9 58 10 98M144 58c8 24 4 50 9 78" />}
        {(hair === 5 || hair === 7) && <path d="M67 84c-3 8-2 16-3 24M133 84c3 8 2 16 3 22" stroke={hb} opacity="1" />}
        {hair === 6 && [...CURLS_BACK, ...CURLS_FRONT].flatMap(([x, y, r]) => [0.6, 0.3].map((q) => <path key={`${x}.${y}.${q}`} d={`M${x - r * q} ${y + r * 0.2}a${r * q} ${r * q} 0 1 1 ${r * q * 1.6} ${r * q * 0.5}`} />))}
      </g>
      {hair === 8 && <ellipse cx="88" cy="50" rx="13" ry="6" fill="#fff" opacity=".4" filter={u("b3")} transform="rotate(-20 88 50)" />}
      {hair === 9 && (
        <>
          <path d="M64 92c-2-10-1-18 2-26h68c3 8 4 16 2 26-3-8-4-14-6-22H70c-2 8-3 14-6 22z" fill={u("hr")} />
          {[cloth, u("cl")].map((f, i) => (
            <path key={i} d="M62 62c-3-28 14-46 38-46s41 18 38 46c2 3 2 8 0 11-24-7-52-7-76 0-2-3-2-8 0-11z" fill={f} />
          ))}
          <path d="M61 61c24-9 54-9 78 0 2 4 2 9 0 13-25-8-53-8-78 0-2-4-2-9 0-13z" fill="#000" opacity=".2" />
          <path d="M72 58v12M81 56v12M90 55v12M100 54v13M110 55v12M119 56v12M128 58v12" stroke="#fff" strokeOpacity=".22" strokeWidth="1.5" />
        </>
      )}

      {glasses > 0 && (
        <g>
          {[undefined, mirror].map((m, i) =>
            glasses === 1 ? (
              <circle key={i} transform={m} cx="84.5" cy="91" r="13" fill="#fff" fillOpacity=".12" stroke="#3a2f2a" strokeWidth="2" />
            ) : (
              <path key={i} transform={m} d="M72 82h22q4 0 4 4c0 10-4 16-13 16-10 0-14-5-15-16q0-4 2-4z" fill={glasses === 3 ? "#1b1d22" : "#fff"} fillOpacity={glasses === 3 ? 0.88 : 0.12} stroke="#1d1a1b" strokeWidth={glasses === 3 ? 2 : 2.8} />
            ),
          )}
          <path d="M97 89q3-2.5 6 0M71 88l-6-2M129 88l6-2" fill="none" stroke="#2a2322" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M77 86l6-2M120 86l6-2" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".55" />
        </g>
      )}
    </svg>
  );
}
