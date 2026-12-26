import { LOCALE, currentLang, type Lang } from "./i18n";

const locale = () => LOCALE[currentLang()];
const cyrillic = () => currentLang() === "ru" || currentLang() === "uk";
const unit = (km: boolean) => (cyrillic() ? (km ? "км" : "м") : km ? "km" : "m");

export function distanceLabel(m: number): string {
  if (m < 1000) return `~${Math.max(50, Math.round(m / 50) * 50)} ${unit(false)}`;
  return `~${(m / 1000).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${unit(true)}`;
}

export function agoLabel(iso: string, now = Date.now()): string {
  const min = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (currentLang() !== "lt") {
    const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto", style: "short" });
    if (min < 60) return min < 1 ? rtf.format(0, "second") : rtf.format(-min, "minute");
    const hours = Math.round(min / 60);
    return hours < 24 ? rtf.format(-hours, "hour") : rtf.format(-Math.round(hours / 24), "day");
  }
  if (min < 1) return "ką tik";
  if (min < 60) return `prieš ${min} min.`;
  const h = Math.round(min / 60);
  if (h < 24) return `prieš ${h} val.`;
  const d = Math.round(h / 24);
  return d === 1 ? "vakar" : `prieš ${d} d.`;
}

export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
}

export function ageYears(birth: string, today = new Date()): number {
  const b = new Date(birth + "T00:00:00");
  let a = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) a--;
  return a;
}

/** Meters between two points (haversine). Used only for drawing, never sent anywhere. */
export function metersBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Lithuanian vocative of a first name for greetings ("Vytautas" -> "Vytautai"); unknown endings and other languages: as written. */
export function vocative(name: string): string {
  const n = firstName(name);
  if (currentLang() !== "lt") return n;
  const rules: [RegExp, string][] = [
    [/([ij])as$/i, "$1au"], // Mikolajas -> Mikolajau
    [/ius$/i, "iau"], // Andrius -> Andriau
    [/as$/i, "ai"], // Vytautas -> Vytautai
    [/ys$/i, "y"], // Kęstys -> Kęsty
    [/is$/i, "i"], // Kęstutis -> Kęstuti
    [/us$/i, "au"], // Linus -> Linau
    [/ė$/i, "e"], // Agnė -> Agne
  ];
  for (const [re, to] of rules) if (re.test(n)) return n.replace(re, to);
  return n;
}

const MONTHS_GEN = ["sausio", "vasario", "kovo", "balandžio", "gegužės", "birželio", "liepos", "rugpjūčio", "rugsėjo", "spalio", "lapkričio", "gruodžio"];

/** "gegužės 15 d." ("15 May" etc. in other languages) for a YYYY-MM-DD date (no time zone shift). */
export function dayLabel(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return ymd;
  if (currentLang() !== "lt") return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.UTC(y, m - 1, d));
  return `${MONTHS_GEN[m - 1]} ${d} d.`;
}

/** Date and time of an ISO timestamp, e.g. "gegužės 12 d. 08:00". */
export function whenLabel(iso: string): string {
  const t = new Date(iso);
  const ymd = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  return `${dayLabel(ymd)} ${timeLabel(iso)}`;
}

export function radiusLabel(m: number): string {
  return m < 1000 ? `${m} ${unit(false)}` : `${m / 1000} ${unit(true)}`;
}

/** Local YYYY-MM-DD for "today + n days". */
export function ymdPlus(n: number, from = new Date()): string {
  const t = new Date(from);
  t.setDate(t.getDate() + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

/** True when the request is far enough that the helper will need a car. */
export function needsTransport(category: string, distanceM: number): boolean {
  return category === "ride" || distanceM > 3000;
}

const MEMBERS: Record<Lang, Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }> = {
  lt: { one: "narys", few: "nariai", other: "narių" },
  en: { one: "member", other: "members" },
  pl: { one: "członek", few: "członkowie", other: "członków" },
  lv: { one: "biedrs", other: "biedri", zero: "biedru" },
  et: { one: "liige", other: "liiget" },
  uk: { one: "учасник", few: "учасники", other: "учасників" },
  ru: { one: "участник", few: "участника", other: "участников" },
  de: { one: "Mitglied", other: "Mitglieder" },
  fr: { one: "membre", other: "membres" },
  es: { one: "miembro", other: "miembros" },
};

/** The word after a number of members: 1 narys, 7 nariai, 10 narių. */
export function membersWord(n: number): string {
  const words = MEMBERS[currentLang()];
  return words[new Intl.PluralRules(locale()).select(n)] ?? words.other;
}
