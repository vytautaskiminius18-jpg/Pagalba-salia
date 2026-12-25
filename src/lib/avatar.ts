/**
 * Drawn avatar, stored as a short code such as "a3.1.2.0.3.1.4.2.0.0.0" (one digit per part, in the order
 * of AVATAR_PARTS). Only digits, so it can never carry text, a link or a photo. Must match the check in
 * supabase/schema.sql (table avatars).
 */
export const SKINS = ["#fbdcc6", "#f3c6a3", "#dda678", "#bd8257", "#8f5c3c", "#633f2d"];
export const HAIRS = ["#2b2729", "#553726", "#8a5a35", "#d9b06a", "#b4552a", "#9a9ea5", "#e6e5e3"];
export const EYES = ["#5b3420", "#8a6a35", "#64804c", "#4f86ad", "#7a8a94"];
export const CLOTHES = ["#1f5f66", "#b8372c", "#2b4f8f", "#d98a2b", "#4b4f57", "#e9e2d3"];
export const BACKGROUND = ["#a9d6ea", "#f6d77a", "#bfdcb6", "#f3cdb8", "#d2c4e6", "#d5d9de"];

type Face = { eyes: "lashes" | "plain" | "bow" | "humble"; mouth: "smile" | "laugh"; brows: "neutral" | "happy" | "raised" };
export const FACES: Face[] = [
  { eyes: "lashes", mouth: "smile", brows: "neutral" },
  { eyes: "plain", mouth: "smile", brows: "neutral" },
  { eyes: "lashes", mouth: "laugh", brows: "happy" },
  { eyes: "plain", mouth: "laugh", brows: "happy" },
  { eyes: "bow", mouth: "smile", brows: "neutral" },
  { eyes: "bow", mouth: "laugh", brows: "happy" },
  { eyes: "humble", mouth: "smile", brows: "raised" },
];
type Hairstyle = { front: "sideComed" | "undercut" | "spiky" | "bun"; back?: "neckHigh" | "shoulderHigh" | "longStraight" | "longWavy" };
export const HAIRSTYLES: Hairstyle[] = [
  { front: "sideComed" },
  { front: "undercut" },
  { front: "spiky" },
  { front: "sideComed", back: "neckHigh" },
  { front: "sideComed", back: "shoulderHigh" },
  { front: "sideComed", back: "longStraight" },
  { front: "sideComed", back: "longWavy" },
  { front: "bun" },
  { front: "bun", back: "longWavy" },
  { front: "undercut", back: "shoulderHigh" },
];

export const AVATAR_PARTS = [
  { key: "face", label: "Veidas", count: FACES.length },
  { key: "skin", label: "Oda", count: SKINS.length },
  { key: "hair", label: "Šukuosena", count: HAIRSTYLES.length },
  { key: "hairColor", label: "Plaukų spalva", count: HAIRS.length },
  { key: "eyes", label: "Akių spalva", count: EYES.length },
  { key: "beard", label: "Barzda", count: 6 },
  { key: "glasses", label: "Akiniai", count: 4 },
  { key: "outfit", label: "Drabužiai", count: 5 },
  { key: "outfitColor", label: "Drabužių spalva", count: CLOTHES.length },
  { key: "background", label: "Fonas", count: BACKGROUND.length },
] as const;

export const DEFAULT_AVATAR = [1, 1, 0, 1, 3, 0, 0, 1, 0, 0];

export function encodeAvatar(parts: number[]): string {
  return "a3." + parts.join(".");
}

/** Hair and beard of the earlier drawings (a2), as the closest style of the current ones. */
const OLD_HAIR = [0, 1, 5, 6, 3, 7, 4, 5, 1, 0];
const OLD_BEARD = [0, 0, 1, 4, 2];

export function decodeAvatar(code: string | null | undefined): number[] | null {
  if (!code || !/^a[23](\.\d){10}$/.test(code)) return null;
  const p = code.split(".").slice(1).map(Number);
  if (code[1] === "2") {
    p[2] = OLD_HAIR[p[2]];
    p[5] = OLD_BEARD[p[5]] ?? 9;
  }
  return p.every((n, i) => n < AVATAR_PARTS[i].count) ? p : null;
}

/** A believable random person: beards only with short hair and a face without lashes. */
export function randomAvatar(): number[] {
  const n = (k: number) => Math.floor(Math.random() * k);
  const one = (a: number[]) => a[n(a.length)];
  const man = Math.random() < 0.5;
  return [
    one(man ? [1, 1, 3, 3, 4, 5] : [0, 0, 2, 2, 4, 5]), one([0, 0, 1, 1, 2, 3, 4, 5]), man ? n(3) : 3 + n(6), n(7), n(5),
    man ? one([0, 0, 1, 2, 3, 4, 5]) : 0, one([0, 0, 0, 1, 2]), n(man ? 4 : 5), n(6), n(6),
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
  next[1] = nearest(area([[78, 106], [122, 106], [100, 98]]), SKINS);
  next[3] = nearest(area([[100, 36], [80, 42], [120, 42]]), HAIRS);
  next[8] = nearest(area([[50, 184], [150, 184], [65, 190]]), CLOTHES);
  return next;
}
