"use client";

import type { ReactNode } from "react";
import { TopBar } from "./AppShell";
import { Footer } from "./Footer";
import { currentLang, tr } from "@/lib/i18n";
import { CONTACT_EMAIL } from "@/lib/owner";

/** The public contact address inside a document. */
export function Mail() {
  return CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <b>[{tr("El. paštas")}]</b>;
}

export function DocPage({ title, updated, legal, children }: { title: string; updated?: string; legal?: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <TopBar />
      <main className="mx-auto max-w-3xl px-4 pt-8 md:px-6 md:pt-12">
        {legal && !CONTACT_EMAIL && (
          <div role="note" className="mb-6 rounded-2xl border-[1.5px] border-urgent bg-urgent-soft px-4 py-3 text-[15px] font-semibold text-urgent">
            {tr("Juodraštis: dar nenurodytas kontaktinis el. paštas.")}
          </div>
        )}
        {legal && currentLang() !== "lt" && <p className="mb-6 rounded-2xl bg-surface-2 px-4 py-3 text-[16px]">{tr("Šis dokumentas yra lietuvių ir anglų kalbomis. Jei tekstai skiriasi, galioja lietuviškas.")}</p>}
        <h1 className="text-[32px] leading-tight font-bold tracking-tight md:text-[40px]">{tr(title)}</h1>
        {updated && <p className="mt-2 text-muted">{tr("Atnaujinta: {updated}", { updated })}</p>}
        <div className="doc mt-8 space-y-4 text-[17px] leading-relaxed [&_h2]:mt-10 [&_h2]:text-[23px] [&_h2]:font-bold [&_h3]:mt-6 [&_h3]:text-[19px] [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5 [&_a]:font-semibold [&_a]:text-brand [&_a]:underline [&_table]:w-full [&_td]:border-t [&_td]:border-line [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_th]:pb-2 [&_th]:pr-3 [&_th]:text-left">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
