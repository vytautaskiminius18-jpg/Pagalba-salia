"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import ads from "@/lib/ads.json";
import type { VisitStep, VisitTotal } from "@/lib/types";

/*
 * Only for the app's owner: the database gives everyone else an empty list, and then nothing is shown.
 * Lithuanian on purpose (one reader), so the texts do not go through tr().
 */
const STEPS: { step: VisitStep; label: string }[] = [
  { step: "open", label: "Atidarė programėlę" },
  { step: "login", label: "Nuėjo prisijungti" },
  { step: "code", label: "Paprašė kodo" },
  { step: "joined", label: "Tapo nariais" },
];

const sum = (rows: VisitTotal[]) => rows.reduce((a, r) => a + r.n, 0);

export function VisitTotals() {
  const { api } = useApp();
  const [data, setData] = useState<{ owner: boolean; rows: VisitTotal[] } | null>(null);

  useEffect(() => {
    api.visitTotals().then((rows) => setData({ owner: rows.length > 0, rows }), () => undefined);
  }, [api]);

  if (!data?.owner) return null;
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vilnius" }).format(new Date());
  const opened = new Map<string, number>();
  for (const r of data.rows) if (r.step === "open") opened.set(r.source, (opened.get(r.source) ?? 0) + r.n);
  const name = (slug: string) => (slug === "tiesiai" ? "Be reklamos (tiesiai)" : (ads.find((a) => a.slug === slug)?.title ?? slug));

  return (
    <section className="card" aria-labelledby="visits">
      <h2 id="visits" className="text-[21px] font-black">Apsilankymai</h2>
      <p className="text-[16px] text-muted">Matai tik tu. Paskutinės 7 dienos, nariai neskaičiuojami.</p>
      <table className="mt-3 w-full text-[17px]">
        <thead>
          <tr className="text-[15px] text-muted">
            <th className="text-left font-normal"><span className="sr-only">Žingsnis</span></th>
            <th className="w-20 text-right font-normal">Šiandien</th>
            <th className="w-20 text-right font-normal">7 dienos</th>
          </tr>
        </thead>
        <tbody>
          {STEPS.map(({ step, label }) => {
            const rows = data.rows.filter((r) => r.step === step);
            return (
              <tr key={step} className="border-t border-line">
                <th scope="row" className="py-2 text-left font-semibold">{label}</th>
                <td className="text-right font-bold">{sum(rows.filter((r) => r.day === today))}</td>
                <td className="text-right font-bold">{sum(rows)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h3 className="mt-4 text-[17px] font-bold">Iš kur atėjo</h3>
      <ul className="mt-1 text-[17px]">
        {[...opened].sort((a, b) => b[1] - a[1]).map(([slug, n]) => (
          <li key={slug} className="flex justify-between gap-4 border-t border-line py-2">
            <span>{name(slug)}</span>
            <b>{n}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
