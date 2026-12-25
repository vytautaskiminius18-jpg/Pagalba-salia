import { useId } from "react";
import { BACKGROUND, CLOTHES, EYES, HAIRS, SKINS } from "@/lib/avatar";

const HEAD_M = "M66 84C64 54 79 38 100 38s36 16 34 46c0 17-3 29-9 39-6 11-16 19-25 19s-19-8-25-19c-6-10-9-22-9-39z";
const HEAD_F = "M67 84C65 54 80 39 100 39s35 15 33 45c0 17-4 30-11 40-6 10-14 17-22 17s-16-7-22-17c-7-10-11-23-11-40z";
const mirror = "matrix(-1 0 0 1 200 0)";

const CURLS_BACK: [number, number, number][] = [[62, 74, 15], [60, 94, 14], [138, 74, 15], [140, 94, 14], [68, 53, 16], [132, 53, 16], [82, 36, 17], [118, 36, 17], [100, 31, 18], [64, 111, 11], [136, 111, 11]];
const CURLS_FRONT: [number, number, number][] = [[73, 58, 9], [83, 49, 10], [96, 46, 10], [109, 47, 10], [120, 51, 9], [128, 61, 8]];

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

  const eye = (
    <g>
      <path d="M74 91q10-10 21 1-10 7-21-1z" fill="#fbf8f5" />
      <g clipPath={u("eye")}>
        <circle cx="85" cy="89.8" r="5.4" fill={EYES[eyes]} />
        <circle cx="85" cy="89.8" r="5" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="1" />
        <circle cx="85" cy="89.8" r="2.4" fill="#15100e" />
        <path d="M73 91q11-12 23 1v-9H73z" fill="#000" opacity=".16" />
      </g>
      <circle cx="83.2" cy="87.8" r="1.3" fill="#fff" />
      <path d={man ? "M73.5 91q10.5-10.5 21.5 1" : "M72 89.5q2 .8 2.5 .5 10-9.5 20.5 2"} fill="none" stroke="#2a1a14" strokeWidth={man ? 1.7 : 2.4} strokeLinecap="round" />
      <path d="M76 93q9 5 18-.5" fill="none" stroke={shade} strokeWidth="1" strokeLinecap="round" opacity=".8" />
      <path d="M75 84.5q9-6.5 19-.5" fill="none" stroke={shade} strokeWidth="1.3" strokeLinecap="round" opacity=".75" />
      {!man && <path d="M74 89.5l-3.5-2.3M76 87.3l-2.6-3" stroke="#2a1a14" strokeWidth="1.3" strokeLinecap="round" />}
      {older && <path d="M75 97.5q9 5.5 18 .5M69 90l-3-2M69 93h-3.5" fill="none" stroke={shade} strokeWidth="1.1" strokeLinecap="round" opacity=".75" />}
      <path d={man ? "M71 80c5-5 14-6 24-2.5l-.5 4C86 79 78 79 71 80z" : "M71.5 79c6-5.5 13-6 23-2l-.5 2.3C85 76.5 78 76.5 71.5 79z"} fill={brow} opacity=".9" />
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
        <clipPath id={id + "eye"}><path d="M74 91q10-10 21 1-10 7-21-1z" /></clipPath>
      </defs>
      <rect width="200" height="200" fill={BACKGROUND[background]} />
      <rect width="200" height="200" fill={u("bg")} />

      {/* hair behind */}
      <g fill={u("hr")}>
        {hair === 2 && <path d="M57 92C51 46 72 25 100 25s49 21 43 67c-1 28 5 50 8 76-30 14-72 14-102 0 3-26 9-48 8-76z" />}
        {hair === 3 && <path d="M57 88C51 45 72 24 100 24s49 21 43 64c0 14 11 20 8 35-2 11 7 17 2 30-4 12-14 17-22 14H69c-8 3-18-2-22-14-5-13 4-19 2-30-3-15 8-21 8-35z" />}
        {hair === 4 && <path d="M58 90C52 46 72 25 100 25s48 21 42 65c0 16 5 28 4 42-10 8-24 8-30 2H84c-6 6-20 6-30-2-1-14 4-26 4-42z" />}
        {hair === 5 && <circle cx="100" cy="24" r="16" />}
        {hair === 7 && <path d="M124 38c22 4 32 22 31 48-1 22 8 40 0 64-10 6-20 2-24-6 6-26 2-60-7-106z" />}
        {hair === 6 && CURLS_BACK.map(([x, y, r]) => <circle key={`${x}.${y}`} cx={x} cy={y} r={r} />)}
      </g>

      {/* neck and shoulders */}
      <path d={man ? "M80 122h40v30c0 10-40 10-40 0z" : "M84 122h32v30c0 10-32 10-32 0z"} fill={base} />
      <path d={man ? "M81 126c9 22 29 22 38 0v14c-9 13-29 13-38 0z" : "M85 126c7 20 23 20 30 0v14c-7 12-23 12-30 0z"} fill={shade} opacity=".75" filter={u("b1")} />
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
        <ellipse cx="92" cy="58" rx="17" ry="8" fill="#fff" opacity=".22" filter={u("b3")} />
        {/* eye sockets */}
        <path d="M72 82q12-7 23 3v5H73zM128 82q-12-7-23 3v5h22z" fill={shade} opacity=".35" filter={u("b1")} />
        {/* hair shadow on the forehead */}
        {hair !== 8 && <path d="M62 66c10-16 66-16 76 0V34H62z" fill={shade} opacity=".5" filter={u("b3")} />}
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
      <path d="M84.5 117.8q2 2 4.5 2.3 11 2.4 22 0 2.5-.3 4.5-2.3" fill="none" stroke="#5a211c" strokeOpacity=".75" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M95 131.5q5 2 10 0" fill="none" stroke={shade} strokeWidth="1.5" strokeLinecap="round" opacity={beard > 1 && beard < 4 ? 0 : 0.6} />
      {beard > 1 && <path d="M100 113c-5-2.5-12 0-17 7.5 6 1 12-1.5 17-2.5 5 1 11 3.5 17 2.5-5-7.5-12-10-17-7.5z" fill={u("hr")} />}
      {older && (
        <g fill="none" stroke={shade} strokeLinecap="round" opacity=".8">
          <path d="M88 109c-4 3-6 7-6.5 11M112 109c4 3 6 7 6.5 11" strokeWidth="1.5" />
          <path d="M84 69q16-4 32 0M88 63.5q12-2.5 24 0" strokeWidth="1.2" opacity=".7" />
        </g>
      )}

      {/* hair in front */}
      <g fill={u("hr")}>
        {hair === 0 && <path d="M64 92C56 54 69 27 102 26c35-1 42 29 34 66-2-4-3-11-4-17-2-10-7-15-15-17-14 1-28-1-38-7-5 7-9 14-10 24-1 7-3 13-5 17z" />}
        {hair === 1 && (
          <>
            <path d="M65 92c-4-24 0-38 8-46l6 12c-7 7-9 16-10 34zM135 92c4-24 0-38-8-46l-6 12c7 7 9 16 10 34z" opacity=".72" />
            <path d="M70 62c-7-20 5-42 30-44 12-3 32 1 36 14 4 11 0 22-5 30-4-8-11-11-21-11-15 1-29 1-40 11z" />
          </>
        )}
        {(hair === 2 || hair === 4) && [undefined, mirror].map((m, i) => (
          <path key={i} transform={m} d={hair === 2 ? "M101 32c-17 9-28 22-31 44-2 28 1 56-6 92-7 2-14 0-17-3 4-26 11-46 10-73-5-48 17-68 44-66z" : "M101 32c-17 9-28 22-31 44-1 20 2 38-2 58-6 3-12 2-15-1 0-15 5-26 5-43-5-46 16-66 43-64z"} />
        ))}
        {hair === 3 && (
          <>
            <path d="M86 29c-10 14-18 26-18 48 0 16-11 22-7 38 3 12-4 20 2 34 3 9 0 16-4 19-9 0-14-8-14-20 0-10 5-14 3-26-2-13 8-20 8-34C53 44 66 26 86 29z" />
            <path d="M82 28c20 8 42 22 49 48 4 16 12 22 8 38-3 12 5 20-1 34-2 8 0 14 3 19 9 0 14-8 14-20 0-10-6-14-4-26 2-13-8-20-8-34 4-46-24-74-61-59z" />
          </>
        )}
        {(hair === 5 || hair === 7) && <path d="M64 90c-6-38 8-63 36-63s42 25 36 63c-2-22-12-39-36-39S66 68 64 90z" />}
        {hair === 6 && CURLS_FRONT.map(([x, y, r]) => <circle key={`${x}.${y}`} cx={x} cy={y} r={r} />)}
      </g>
      {/* strands of light */}
      <g fill="none" stroke={hl} strokeLinecap="round" strokeWidth="1.6" opacity=".55">
        {hair === 0 && <path d="M80 46c10-9 28-12 40-7M84 40c10-7 24-8 34-4M78 51c14 5 28 6 40 5" />}
        {hair === 1 && <path d="M78 50c2-14 12-24 26-26M86 48c3-11 12-19 26-19M98 46c4-8 12-12 22-10" />}
        {hair === 2 && <path d="M92 36c-16 10-27 26-29 52 1 26-1 46-6 70M108 36c16 10 27 26 29 52-1 26 1 46 6 70M84 35c-14 12-22 26-23 48" />}
        {hair === 3 && <path d="M78 36c-10 14-15 26-15 42-1 14-10 22-7 36M96 36c18 8 32 22 38 44 3 13 10 20 7 34M108 36c16 10 26 24 29 40" />}
        {hair === 4 && <path d="M92 36c-16 10-26 26-28 48-1 18-2 30-4 44M108 36c16 10 26 26 28 48 1 18 2 30 4 44" />}
        {(hair === 5 || hair === 7) && <path d="M70 70c3-18 12-30 26-37M78 58c5-11 13-19 24-24M130 70c-3-18-10-30-22-37" />}
        {hair === 5 && <path d="M90 20c5-7 15-8 20-1M91 27c6-6 13-6 18-1" />}
        {hair === 7 && <path d="M138 54c12 20 6 50 10 88M130 48c12 20 9 56 9 90" />}
        {hair === 6 && [...CURLS_BACK, ...CURLS_FRONT].map(([x, y, r]) => <path key={`${x}.${y}`} d={`M${x - r * 0.55} ${y + r * 0.15}a${r * 0.6} ${r * 0.6} 0 0 1 ${r} ${-r * 0.3}`} />)}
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
