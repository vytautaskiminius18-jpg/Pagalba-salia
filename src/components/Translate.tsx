"use client";

import { useState } from "react";
import { ExternalLink, Languages } from "lucide-react";
import { errorText } from "@/lib/constants";
import { LANGS, currentLang, tr } from "@/lib/i18n";
import { guessLang } from "@/lib/language";
import { useApp } from "./AppProvider";

/** Set at build time in next.config.ts when a translation key exists on the server. */
const INLINE = process.env.NEXT_PUBLIC_TRANSLATE === "1";

/** "Translate to my language" under a text someone else wrote. Hidden when it already is in that language. */
export function Translate({ text, inline = INLINE }: { text: string; inline?: boolean }) {
  const { api, toast } = useApp();
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const to = currentLang();
  if (guessLang(text) === to) return null;

  const cls = "mt-2 -ml-2 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[16px] font-bold text-brand hover:bg-brand-soft disabled:opacity-60";
  const label = `${tr("Išversti")}: ${LANGS.find((l) => l.code === to)?.name}`;

  if (!inline || api.mode === "demo")
    return (
      <a
        className={cls}
        href={`https://translate.google.com/?op=translate&sl=auto&tl=${to}&text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
      >
        <Languages size={20} className="shrink-0" aria-hidden /> {label} <span className="font-normal">(Google)</span>
        <ExternalLink size={15} className="shrink-0" aria-hidden />
      </a>
    );

  const run = async () => {
    setBusy(true);
    try {
      setDone(await api.translate(text, to));
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };
  if (done !== null)
    return (
      <div className="mt-3 rounded-2xl bg-brand-soft p-4" aria-live="polite">
        <p className="text-[14px] font-bold text-brand">{tr("Automatinis vertimas")}</p>
        <p className="mt-1 text-[19px] leading-snug font-bold">{done}</p>
      </div>
    );
  return (
    <button type="button" className={cls} disabled={busy} onClick={(e) => { e.stopPropagation(); run(); }}>
      <Languages size={20} className="shrink-0" aria-hidden /> {busy ? tr("Verčiame…") : label}
    </button>
  );
}
