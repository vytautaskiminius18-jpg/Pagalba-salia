"use client";

import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { errorText } from "@/lib/constants";
import { membersWord } from "@/lib/format";
import { tr } from "@/lib/i18n";
import towns from "@/lib/towns.json";
import type { TownCount } from "@/lib/types";

const TOP = 5;

/** "Naujoji Akmenė 32 nariai": how the community grows, town by town. Totals only, never who. */
export function CommunityTowns() {
  const { api, toast } = useApp();
  const [list, setList] = useState<TownCount[] | null>(null);
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.communityTowns().then(setList, () => undefined), [api]);
  useEffect(() => {
    load();
  }, [load]);

  if (!list) return null;
  const mine = list.find((t) => t.mine);
  const shown = all ? list : list.filter((t, i) => i < TOP || t.mine);

  const choose = async (town: string) => {
    if (!town) return;
    setBusy(true);
    try {
      await api.setTown(town);
      setEditing(false);
      await load();
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="towns" className="flex-1 rounded-[32px] bg-surface p-6">
      <h2 id="towns" className="text-[31px] leading-[1.05] font-black tracking-tight text-poster-navy">
        {tr("Mūsų bendruomenė auga")}
      </h2>
      {shown.length > 0 && (
        <ul className="mt-2 divide-y divide-line">
          {shown.map((t) => (
            <li key={t.town} className="flex items-baseline justify-between gap-3 py-2.5">
              <span className={`text-[18px] ${t.mine ? "font-extrabold text-brand" : "font-semibold"}`}>{t.town}</span>
              <span className="shrink-0 text-[16px] text-muted">
                <b className="text-[21px] font-black text-ink">{t.members}</b> {membersWord(t.members)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {shown.length < list.length && (
        <button type="button" className="mr-5 min-h-11 text-[16px] font-bold text-brand underline" onClick={() => setAll(true)}>
          {tr("Rodyti visus miestus")}
        </button>
      )}
      {!mine || editing ? (
        <div className="mt-3">
          <label htmlFor="town" className="label">
            {tr("Iš kur jūs?")}
          </label>
          <select id="town" className="field" value={mine?.town ?? ""} disabled={busy} onChange={(e) => choose(e.target.value)}>
            <option value="" disabled>
              {tr("Pasirinkite artimiausią miestą")}
            </option>
            {towns.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <p className="mt-1.5 text-[15px] text-muted">{tr("Kiti mato tik skaičių, ne jūsų vardą.")}</p>
        </div>
      ) : (
        <button type="button" className="min-h-11 text-[16px] font-bold text-brand underline" onClick={() => setEditing(true)}>
          {tr("Keisti miestą")}
        </button>
      )}
    </section>
  );
}
