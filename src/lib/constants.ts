import type { Category, Radius, Urgency } from "./types";

export const TERMS_VERSION = "2026-11-30";
export const PRIVACY_VERSION = "2026-11-30";

export const CATEGORIES: Record<Category, { label: string; hint: string }> = {
  shop: { label: "Parduotuvė / vaistinė", hint: "Nupirkti ir atnešti" },
  carry: { label: "Nunešti / atnešti", hint: "Pernešti, užnešti" },
  car: { label: "Automobilis", hint: "Užvesti, padangos" },
  fix: { label: "Remontas / siuvimas", hint: "Pataisyti, susiūti" },
  other: { label: "Kita", hint: "Kas nors kita" },
};
export const CATEGORY_ORDER: Category[] = ["shop", "carry", "car", "fix", "other"];
/** Categories that 14-17 year olds may accept. Must match the SQL. */
export const KID_SAFE: Category[] = ["shop", "carry"];

export const URGENCY: Record<Urgency, string> = { now: "Dabar", today: "Šiandien", week: "Šią savaitę" };
export const URGENCY_ORDER: Urgency[] = ["now", "today", "week"];

export const RADII: { value: Radius; label: string; hint: string }[] = [
  { value: 500, label: "500 m", hint: "Maža problema, kaimynai iš kiemo" },
  { value: 1000, label: "1 km", hint: "Įprasta, keli kvartalai" },
  { value: 2000, label: "2 km", hint: "Reikia specifinio žmogaus" },
];

/** Approximate area drawn around a fuzzed point (meters). Covers the server-side offset + grid. */
export const APPROX_AREA_M = 350;

export const DEFAULT_CENTER = { lat: 54.6872, lng: 25.2797 }; // Vilnius, used only before geolocation

export const ERROR_TEXT: Record<string, string> = {
  not_authenticated: "Prisijunkite iš naujo.",
  onboarding_required: "Pirmiausia užbaikite registraciją.",
  suspended: "Jūsų paskyra laikinai sustabdyta. Susisiekite su mumis.",
  too_young: "Programėle galima naudotis nuo 14 metų.",
  guardian_required: "Reikia tėvų ar globėjo sutikimo.",
  guardian_email_is_own: "Įrašykite tėvų ar globėjo, o ne savo el. paštą.",
  consent_required: "Pažymėkite, kad sutinkate su taisyklėmis.",
  bad_birth_date: "Patikrinkite gimimo datą.",
  minors_cannot_request: "Jaunesni nei 18 m. prašymų skelbti negali. Paprašykite tėvų.",
  bad_radius: "Pasirinkite atstumą.",
  bad_location: "Nepavyko nustatyti vietos.",
  too_many_open: "Vienu metu galite turėti iki 3 aktyvių prašymų.",
  rate_limited: "Per daug bandymų. Palaukite kelias minutes ir bandykite vėl.",
  not_available: "Šis prašymas jau nebeaktualus arba jį priėmė kitas kaimynas.",
  own_request: "Tai jūsų pačių prašymas.",
  not_allowed_for_minor: "Šis darbas skirtas tik suaugusiems.",
  not_allowed: "Šio veiksmo atlikti negalima.",
  bad_user: "Naudotojas nerastas.",
  nothing_to_report: "Nurodykite, apie ką pranešate.",
};

export function errorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  for (const key of Object.keys(ERROR_TEXT)) if (msg.includes(key)) return ERROR_TEXT[key];
  if (/fetch|network|Failed to fetch/i.test(msg)) return "Nėra interneto ryšio. Patikrinkite ryšį ir bandykite dar kartą.";
  if (/otp|token.*(expired|invalid)/i.test(msg)) return "Kodas neteisingas arba nebegalioja. Paprašykite naujo.";
  return "Kažkas nepavyko. Bandykite dar kartą.";
}
