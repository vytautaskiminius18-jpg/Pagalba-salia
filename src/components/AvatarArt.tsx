import { BACKGROUND, CLOTHES, HAIR_COLOR, SKIN } from "@/lib/avatar";

/** Draws an avatar from its parts (see lib/avatar.ts). Decorative: the name is always next to it. */
export function AvatarArt({ parts, size }: { parts: number[]; size: number }) {
  const [skin, hair, hairColor, extra, clothes, background] = parts;
  const s = SKIN[skin], h = HAIR_COLOR[hairColor];
  const cap = "M26 45C24 22 38 13 50 13s26 9 24 32c-3-8-7-12-11-14-8 3-19 3-26 0-4 2-8 6-11 14z";
  const glasses = extra === 1 || extra === 4 || extra === 5;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 rounded-full" aria-hidden>
      <rect width="100" height="100" fill={BACKGROUND[background]} />
      {/* hair behind the head */}
      {hair === 1 && <path d="M23 48C22 22 37 11 50 11s28 11 27 37c0 14 2 22 5 28H18c3-6 5-14 5-28z" fill={h} />}
      {hair === 2 && <circle cx="50" cy="12" r="10" fill={h} />}
      {hair === 3 && [[27, 36], [25, 50], [33, 24], [44, 16], [57, 16], [67, 24], [73, 36], [75, 50]].map(([x, y]) => <circle key={`${x}.${y}`} cx={x} cy={y} r="10" fill={h} />)}
      {hair === 5 && <path d="M25 50C22 22 37 11 50 11s28 11 25 39l3 14H63l-26 0H22z" fill={h} />}
      {/* neck, shoulders */}
      <path d="M41 62h18v16H41z" fill={s} />
      <path d="M41 66c5 5 13 5 18 0v5c-5 5-13 5-18 0z" fill="#000" opacity=".1" />
      <path d="M12 104c0-20 14-28 29-30 4 6 14 6 18 0 15 2 29 10 29 30z" fill={CLOTHES[clothes]} />
      {/* head */}
      <circle cx="27" cy="48" r="5" fill={s} />
      <circle cx="73" cy="48" r="5" fill={s} />
      <path d="M27 42c0-16 10-25 23-25s23 9 23 25c0 18-10 29-23 29S27 60 27 42z" fill={s} />
      {/* beard, moustache */}
      {(extra === 2 || extra === 4) && <path d="M27 46c2 8 6 10 11 10 4 0 8-2 12-2s8 2 12 2c5 0 9-2 11-10 1 20-10 30-23 30S26 66 27 46z" fill={h} />}
      {(extra === 3 || extra === 5) && <path d="M37 58c4-5 10-5 13-2 3-3 9-3 13 2-5 2-10 2-13 0-3 2-8 2-13 0z" fill={h} />}
      {/* face */}
      <circle cx="40" cy="45" r="2.8" fill="#2b2622" />
      <circle cx="60" cy="45" r="2.8" fill="#2b2622" />
      <path d="M41 60c5 5.5 13 5.5 18 0" stroke={extra === 2 || extra === 4 ? "#fff" : "#8a3b2c"} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="34" cy="53" r="4" fill="#e8604c" opacity=".22" />
      <circle cx="66" cy="53" r="4" fill="#e8604c" opacity=".22" />
      {glasses && (
        <g fill="none" stroke="#2b2622" strokeWidth="2.2">
          <circle cx="40" cy="45" r="8" />
          <circle cx="60" cy="45" r="8" />
          <path d="M48 44q2-1.5 4 0M32 44l-5-1M68 44l5-1" />
        </g>
      )}
      {/* hair in front */}
      {(hair === 0 || hair === 1 || hair === 2) && <path d={cap} fill={h} />}
      {hair === 3 && <path d="M28 38c2-14 12-22 22-22s20 8 22 22c-6-2-8-6-11-8-4 3-8 1-11-1-4 3-8 4-11 1-3 3-6 7-11 8z" fill={h} />}
      {hair === 5 && <path d="M27 44c0-20 11-29 23-29s23 9 23 29c-2-6-4-9-6-10H33c-2 1-4 4-6 10z" fill={h} />}
      {hair === 6 && <path d="M26 44C23 24 36 12 52 13c14 1 24 12 22 31-2-7-5-11-8-13-12 1-22-2-28-7-2 8-7 12-12 20z" fill={h} />}
      {hair === 7 && (
        <>
          <path d="M25 37c0-16 11-25 25-25s25 9 25 25z" fill={CLOTHES[clothes]} />
          <path d="M23 36h54c4 0 4 7 0 7H23c-4 0-4-7 0-7z" fill={CLOTHES[clothes]} />
          <path d="M23 36h54c4 0 4 7 0 7H23c-4 0-4-7 0-7z" fill="#fff" opacity=".25" />
          <circle cx="50" cy="11" r="5" fill="#fff" opacity=".9" />
        </>
      )}
    </svg>
  );
}
