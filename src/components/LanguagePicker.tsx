"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { LANGS, currentLang, tr } from "@/lib/i18n";
import { useApp } from "./AppProvider";
import { Sheet } from "./Sheet";

/** Language choice: a compact globe button for headers, or a full row for the settings list. */
export function LanguagePicker({ row = false }: { row?: boolean }) {
  const { setLang } = useApp();
  const [open, setOpen] = useState(false);
  const now = currentLang();
  // The word "Language" stays in the name so that people who cannot read the current language find it.
  const label = now === "en" ? "Language" : `${tr("Kalba")} / Language`;
  return (
    <>
      {row ? (
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-16 w-full items-center justify-between gap-3 px-5 text-left text-[19px] font-bold hover:bg-surface-2">
          <span className="flex items-center gap-3">
            {label}
          </span>
          <span className="flex items-center gap-1 text-[17px] text-muted">
            {LANGS.find((l) => l.code === now)?.name}
          </span>
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} aria-label={label} className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full px-3 text-[17px] font-bold text-ink hover:bg-surface-2">
          {now.toUpperCase()}
        </button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <div className="grid grid-cols-2 gap-2.5">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              aria-pressed={l.code === now}
              onClick={() => (l.code === now ? setOpen(false) : setLang(l.code))}
              className={`flex min-h-14 items-center justify-between rounded-2xl px-4 text-[18px] font-bold ${l.code === now ? "border-[3px] border-brand bg-brand-soft text-brand" : "border-2 border-line bg-surface hover:border-brand/50"}`}
            >
              {l.name} {l.code === now && <Check size={20} aria-hidden />}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
