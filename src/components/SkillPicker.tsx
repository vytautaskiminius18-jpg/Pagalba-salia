"use client";

import type { Category } from "@/lib/types";
import { CATEGORIES, CATEGORY_ORDER, KID_SAFE } from "@/lib/constants";
import { CategoryIcon } from "./icons";
import { tr } from "@/lib/i18n";

export function SkillPicker({ value, onChange, minor }: { value: Category[]; onChange: (v: Category[]) => void; minor: boolean }) {
  const list = minor ? CATEGORY_ORDER.filter((c) => KID_SAFE.includes(c)) : CATEGORY_ORDER;
  return (
    <div className="flex flex-wrap gap-2.5" role="group" aria-label={tr("Kuo galiu padėti")}>
      {list.map((c) => {
        const on = value.includes(c);
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            className="chip"
            onClick={() => onChange(on ? value.filter((x) => x !== c) : [...value, c])}
          >
            <CategoryIcon c={c} size={18} /> {tr(CATEGORIES[c].label)}
          </button>
        );
      })}
    </div>
  );
}
