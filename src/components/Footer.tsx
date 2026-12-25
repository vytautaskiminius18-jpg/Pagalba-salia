"use client";

import Link from "next/link";
import { LogoMark } from "./Logo";
import { tr } from "@/lib/i18n";

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5 font-bold">
            <LogoMark size={28} />{" "}{tr("Pagalba šalia")}
          </div>
          <p className="mt-2 text-[15px] text-muted">{tr("Nemokama kaimynų pagalbos programėlė. Be reklamų, jūsų duomenys neparduodami.")}</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 text-[15px] font-medium" aria-label={tr("Informacija")}>
          <Link href="/saugumas" className="hover:text-brand">{tr("Saugumo patarimai")}</Link>
          <Link href="/privatumas" className="hover:text-brand">{tr("Privatumo politika")}</Link>
          <Link href="/salygos" className="hover:text-brand">{tr("Naudojimo sąlygos")}</Link>
          {CONTACT_EMAIL && (
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-brand">
              {tr("Susisiekti")}
            </a>
          )}
        </nav>
      </div>
      <p className="pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center text-[13px] text-muted">{tr("Nelaimės atveju skambinkite 112.")}</p>
    </footer>
  );
}
