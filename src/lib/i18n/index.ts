/**
 * Interface languages. Lithuanian is the source: the code calls tr("Lithuanian text") and the other
 * languages are dictionaries keyed by that text, loaded only when chosen. A missing key falls back
 * to Lithuanian (src/test/i18n.test.tsx fails when one is missing).
 *
 * Call tr() while rendering, never at module level. AppProvider remounts the screen when the
 * language changes. Text written by people (requests, chat) is never translated.
 */
export const LANGS = [
  { code: "lt", name: "Lietuvių" },
  { code: "en", name: "English" },
  { code: "pl", name: "Polski" },
  { code: "lv", name: "Latviešu" },
  { code: "et", name: "Eesti" },
  { code: "uk", name: "Українська" },
  { code: "ru", name: "Русский" },
  { code: "de", name: "Deutsch" },
  { code: "fr", name: "Français" },
  { code: "es", name: "Español" },
] as const;
export type Lang = (typeof LANGS)[number]["code"];

export const LOCALE: Record<Lang, string> = {
  lt: "lt-LT", en: "en-GB", pl: "pl-PL", lv: "lv-LV", et: "et-EE", uk: "uk-UA", ru: "ru-RU", de: "de-DE", fr: "fr-FR", es: "es-ES",
};

type Dict = Record<string, string>;
const LOADERS: Record<Exclude<Lang, "lt">, () => Promise<{ default: Dict }>> = {
  en: () => import("./en"),
  pl: () => import("./pl"),
  lv: () => import("./lv"),
  et: () => import("./et"),
  uk: () => import("./uk"),
  ru: () => import("./ru"),
  de: () => import("./de"),
  fr: () => import("./fr"),
  es: () => import("./es"),
};

const KEY = "ps_lang";
let lang: Lang = "lt";
let dict: Dict = {};

export const currentLang = (): Lang => lang;

export function savedLang(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (LANGS.some((l) => l.code === v)) return v as Lang;
  } catch {}
  return "lt";
}

/** The service worker cannot read localStorage; it shows push notifications in this language (public/push-i18n.js). */
function tellServiceWorker(l: Lang) {
  if (typeof caches === "undefined") return;
  caches.open("ps-prefs").then((c) => c.put("/__lang", new Response(l))).catch(() => undefined);
}

/** Loads the dictionary and makes the language current. Rejects (nothing changes) if it cannot load. */
export async function loadLang(next: Lang, remember = false): Promise<void> {
  const d = next === "lt" ? {} : (await LOADERS[next]()).default;
  lang = next;
  dict = d;
  document.documentElement.lang = next;
  tellServiceWorker(next);
  if (remember)
    try {
      localStorage.setItem(KEY, next);
    } catch {}
}

export function tr(text: string, vars?: Record<string, string | number>): string {
  const s = dict[text] ?? text;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}
