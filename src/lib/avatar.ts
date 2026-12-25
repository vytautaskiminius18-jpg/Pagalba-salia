/**
 * Drawn avatar, stored as a short code such as "a2.1.2.0.3.1.4.2.0.0.0" (one digit per part, in the order
 * of AVATAR_PARTS). Only digits, so it can never carry text, a link or a photo. Must match the check in
 * supabase/schema.sql (table avatars).
 */
/** [lit, base, shadow, lips] */
export const SKINS = [
  ["#ffe9da", "#f7d0b8", "#d99e80", "#c9736c"],
  ["#fbdcc2", "#edbd98", "#c68a64", "#bd6a5f"],
  ["#f0c79c", "#d9a273", "#ab7247", "#aa5b4d"],
  ["#d9a377", "#b97d50", "#885431", "#96493f"],
  ["#ac7650", "#875536", "#5d361f", "#7c3b35"],
  ["#825640", "#5f3b2a", "#3c2217", "#6a322f"],
];
/** [light strand, base, dark] */
export const HAIRS = [
  ["#4d4a4c", "#27252a", "#121114"],
  ["#7a5238", "#4a2f20", "#2a1910"],
  ["#a97747", "#7b5130", "#4d301b"],
  ["#f0d197", "#cfa35c", "#94692f"],
  ["#d9793f", "#a9491f", "#6c2a10"],
  ["#c9ccd1", "#989ca3", "#686c74"],
  ["#ffffff", "#e3e4e6", "#b1b4ba"],
];
export const EYES = ["#5b3a22", "#86693c", "#66794f", "#5d86a6", "#7c8890"];
export const CLOTHES = ["#1f5f66", "#b8372c", "#2b4f8f", "#d98a2b", "#4b4f57", "#e9e2d3"];
export const BACKGROUND = ["#a9d6ea", "#f6d77a", "#bfdcb6", "#f3cdb8", "#d2c4e6", "#d5d9de"];

export const AVATAR_PARTS = [
  { key: "face", label: "Veidas", count: 4 },
  { key: "skin", label: "Oda", count: SKINS.length },
  { key: "hair", label: "Šukuosena", count: 10 },
  { key: "hairColor", label: "Plaukų spalva", count: HAIRS.length },
  { key: "eyes", label: "Akių spalva", count: EYES.length },
  { key: "beard", label: "Barzda", count: 5 },
  { key: "glasses", label: "Akiniai", count: 4 },
  { key: "outfit", label: "Drabužiai", count: 4 },
  { key: "outfitColor", label: "Drabužių spalva", count: CLOTHES.length },
  { key: "background", label: "Fonas", count: BACKGROUND.length },
] as const;

export const DEFAULT_AVATAR = [1, 1, 0, 1, 3, 0, 0, 1, 0, 0];

export function encodeAvatar(parts: number[]): string {
  return "a2." + parts.join(".");
}

export function decodeAvatar(code: string | null | undefined): number[] | null {
  if (!code || !/^a2(\.\d){10}$/.test(code)) return null;
  const p = code.split(".").slice(1).map(Number);
  return p.every((n, i) => n < AVATAR_PARTS[i].count) ? p : null;
}

/** Another face with hair that suits it: changing between a woman and a man also changes a mismatched style. */
export function withFace(parts: number[], face: number): number[] {
  const next = [...parts];
  next[0] = face;
  const man = face % 2 === 1;
  if (man && [2, 3, 4, 5, 7].includes(next[2])) next[2] = 0;
  if (!man && [0, 1, 8].includes(next[2])) next[2] = face > 1 ? 4 : 2;
  if (!man) next[5] = 0;
  return next;
}

/** A believable random person: beards only on the two male faces, grey hair mostly on the older ones. */
export function randomAvatar(): number[] {
  const n = (k: number) => Math.floor(Math.random() * k);
  const one = (a: number[]) => a[n(a.length)];
  const face = n(4), man = face % 2 === 1, older = face > 1;
  return [
    face, n(6), one(man ? [0, 1, 0, 1, 6, 9] : [2, 3, 4, 5, 6, 7]), older ? one([5, 6, 1, 3]) : n(5), n(5),
    man ? n(5) : 0, one([0, 0, 1, 2]), n(4), n(6), n(6),
  ];
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const nearest = (c: number[], hexes: string[]) => {
  const d = hexes.map((h) => rgb(h).reduce((s, v, i) => s + (v - c[i]) ** 2 * [2, 4, 3][i], 0));
  return d.indexOf(Math.min(...d));
};

/**
 * Starting avatar from a selfie: only the closest skin, hair and clothes colours. `px` is a 200x200 RGBA
 * picture with the face inside the oval guide (same coordinates as the drawing). Runs on the device; it
 * does not recognise faces and nothing is stored or sent.
 */
export function avatarFromPhoto(px: Uint8ClampedArray, current: number[]): number[] {
  const area = (spots: [number, number][]) =>
    [0, 1, 2].map((ch) => {
      const v: number[] = [];
      for (const [cx, cy] of spots) for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) v.push(px[(y * 200 + x) * 4 + ch]);
      return v.sort((a, b) => a - b)[v.length >> 1];
    });
  const next = [...current];
  next[1] = nearest(area([[78, 106], [122, 106], [100, 98]]), SKINS.map((s) => s[1]));
  next[3] = nearest(area([[100, 36], [80, 42], [120, 42]]), HAIRS.map((h) => h[1]));
  next[8] = nearest(area([[50, 184], [150, 184], [65, 190]]), CLOTHES);
  return next;
}
