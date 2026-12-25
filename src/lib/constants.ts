import type { Category, NotificationPrefs, Radius, Urgency } from "./types";
import { tr } from "@/lib/i18n";

export const TERMS_VERSION = "2026-12-25";
export const PRIVACY_VERSION = "2026-12-25";

export const CATEGORIES: Record<Category, { label: string; hint: string }> = {
  shop: { label: "Parduotuvė", hint: "Nupirkti ir atnešti" },
  pharmacy: { label: "Vaistinė", hint: "Atnešti vaistų" },
  ride: { label: "Nuvežti", hint: "Nuvežti ir parvežti" },
  carry: { label: "Panešti", hint: "Pernešti, užnešti" },
  car: { label: "Automobilis", hint: "Užvesti, padangos" },
  fix: { label: "Buitis", hint: "Pataisyti, susiūti, malkos" },
  other: { label: "Kita", hint: "Kas nors kita" },
};
/** Tiles on the "Ko jums reikia?" screen. */
export const CATEGORY_ORDER: Category[] = ["shop", "pharmacy", "ride", "fix", "car", "carry", "other"];
/** Categories that 14-17 year olds may accept. Must match the SQL. */
export const KID_SAFE: Category[] = ["shop", "carry"];

export const URGENCY: Record<Urgency, string> = { now: "Skubu", today: "Šiandien", week: "Šią savaitę", planned: "Kita data" };
export const URGENCY_ORDER: Urgency[] = ["now", "today", "planned"];

export const RADII: { value: Radius; label: string; hint: string }[] = [
  { value: 500, label: "500 m", hint: "Maža problema, kaimynai iš kiemo" },
  { value: 1000, label: "1 km", hint: "Įprasta, keli kvartalai" },
  { value: 2000, label: "2 km", hint: "Reikia specifinio žmogaus" },
];
/** Steps offered when nobody answered (always with the author's consent). */
export const EXPAND_STEPS: Radius[] = [2000, 5000, 10000];
/** Trips (category "ride") reach this far right away. */
export const TRIP_RADIUS: Radius = 10000;
/** Ask the author to search further after this many minutes without an offer. */
export const EXPAND_AFTER_MIN = 30;

/** Approximate area drawn around a fuzzed point (meters). Covers the server-side offset + grid. */
export const APPROX_AREA_M = 350;

export const DEFAULT_PREFS: NotificationPrefs = {
  sound: true, vibrate: true, quiet: true, quietFrom: "22:00", quietTo: "07:00", nearby: true, messages: true,
};

/** Voluntary gift amounts (EUR). One-off only, never a subscription; at most 10 EUR per month. */
export const GIFT_AMOUNTS = [1, 3, 5, 10];
export const GIFT_MONTHLY_MAX = 10;

export const DEFAULT_CENTER = { lat: 56.2449, lng: 22.7516 }; // Naujoji Akmenė, used only before geolocation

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
  translate_failed: "Nepavyko išversti. Bandykite vėliau.",
  bad_avatar: "Nepavyko išsaugoti avataro.",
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
  bad_date: "Pasirinkite datą nuo šiandien iki 3 mėnesių.",
  bad_time: "Patikrinkite laiką (pvz., 10:00).",
  trip_city_required: "Įrašykite, į kurį miestą reikia nuvežti.",
};

export function errorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  for (const key of Object.keys(ERROR_TEXT)) if (msg.includes(key)) return tr(ERROR_TEXT[key]);
  if (/fetch|network|Failed to fetch/i.test(msg)) return tr("Nėra interneto ryšio. Patikrinkite ryšį ir bandykite dar kartą.");
  if (/otp|token.*(expired|invalid)/i.test(msg)) return tr("Kodas neteisingas arba nebegalioja. Paprašykite naujo.");
  return tr("Kažkas nepavyko. Bandykite dar kartą.");
}
