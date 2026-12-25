/**
 * Drawn avatar, stored as a short code such as "a1.2.0.3.1.4.2" (one digit per part, in the order of
 * AVATAR_PARTS). Only digits, so it can never carry text, a link or a photo. Must match the check in
 * supabase/schema.sql (table avatars).
 */
export const SKIN = ["#ffe0c7", "#f3c5a0", "#dfa679", "#b97a50", "#8a5636", "#5c3a26"];
export const HAIR_COLOR = ["#2b2622", "#5b3a22", "#a06a35", "#e0b45c", "#b5472a", "#c9c9cc"];
export const CLOTHES = ["#1c5d63", "#d93a2b", "#1d5fd1", "#f08a24", "#4fa44a", "#9b6fb0"];
export const BACKGROUND = ["#8fd3f4", "#ffd23f", "#cfe8c6", "#fde7da", "#e3d4f0", "#d9dde3"];
export const HAIR_STYLES = 8;
export const EXTRAS = 6;

export const AVATAR_PARTS = [
  { key: "skin", label: "Oda", count: SKIN.length },
  { key: "hair", label: "Šukuosena", count: HAIR_STYLES },
  { key: "hairColor", label: "Plaukų spalva", count: HAIR_COLOR.length },
  { key: "extra", label: "Akiniai ir barzda", count: EXTRAS },
  { key: "clothes", label: "Drabužiai", count: CLOTHES.length },
  { key: "background", label: "Fonas", count: BACKGROUND.length },
] as const;

export const DEFAULT_AVATAR = [0, 0, 1, 0, 0, 0];

export function encodeAvatar(parts: number[]): string {
  return "a1." + parts.join(".");
}

export function decodeAvatar(code: string | null | undefined): number[] | null {
  if (!code || !/^a1(\.\d){6}$/.test(code)) return null;
  const p = code.split(".").slice(1).map(Number);
  return p.every((n, i) => n < AVATAR_PARTS[i].count) ? p : null;
}

export function randomAvatar(): number[] {
  return AVATAR_PARTS.map((p) => Math.floor(Math.random() * p.count));
}
