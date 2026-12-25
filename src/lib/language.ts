import type { Lang } from "./i18n";

const WORDS: Record<Lang, string> = {
  lt: "reikia reikėtų gal kas ir iš su prie ar yra man labai prašau padėti pagalbos kad noriu ačiū laba diena",
  en: "the need and to please help my is someone from can could for with have you i a of",
  pl: "potrzebuję proszę pomoc pomocy jest się nie i do na czy ktoś może mi dla moja trzeba z",
  lv: "vajag vajadzīga vajadzīgs lūdzu palīdzēt palīdzība un ir no man kāds var uz ar es vai",
  et: "vajan palun abi aidata ja on kas keegi mul poest saaks ei minu vaja oleks",
  uk: "потрібно потрібна потрібен будь ласка допомога допомогти і та є мені хтось може мій що з до",
  ru: "нужно нужна нужен пожалуйста помощь помочь и мне кто может мой что из до не",
  de: "ich brauche bitte hilfe und ist der die das jemand kann mein meine aus zum mit ein eine",
  fr: "je besoin aide et est le la les de du des pour quelqu'un peut mon ma une un avec",
  es: "necesito ayuda por favor y es el la los de para alguien puede mi una un con del que",
};
const LETTERS: [Lang, RegExp][] = [
  ["lt", /[ėįųū]/gi], ["pl", /[łńśźżćó]/gi], ["lv", /[āēīļņķģ]/gi], ["et", /[õäöü]/gi], ["de", /[ßäöü]/gi],
  ["fr", /[çèêàùœ]/gi], ["es", /[ñ¿¡áíóú]/gi], ["uk", /[іїєґ]/gi], ["ru", /[ыэъё]/gi],
];

/** Rough guess from common words and typical letters. Null when unsure; used only to hide a needless button. */
export function guessLang(text: string): Lang | null {
  const words = text.toLowerCase().match(/[\p{L}']+/gu) ?? [];
  const score = Object.fromEntries(Object.entries(WORDS).map(([l, w]) => [l, words.filter((x) => w.split(" ").includes(x)).length])) as Record<Lang, number>;
  for (const [l, re] of LETTERS) score[l] += (text.match(re)?.length ?? 0) * 0.7;
  const [first, second] = (Object.entries(score) as [Lang, number][]).sort((a, b) => b[1] - a[1]);
  return first[1] >= 1 && first[1] > second[1] ? first[0] : null;
}
