"use client";

import { Children, useRef, useState, type ReactNode } from "react";
import { tr } from "@/lib/i18n";

/**
 * Cards side by side, swiped with a finger: one card fills the screen and the edge of the next one shows that there is more.
 * The dots tell where you are and jump to a card (needed with a mouse or keyboard).
 */
export function Swipe({ children, label, fill = false }: { children: ReactNode; label: string; fill?: boolean }) {
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const items = Children.toArray(children);

  const onScroll = () => {
    const el = row.current;
    if (!el) return;
    const first = el.children[0] as HTMLElement | undefined;
    const second = el.children[1] as HTMLElement | undefined;
    if (!first || !second) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setAt(atEnd ? items.length - 1 : Math.round(el.scrollLeft / (second.offsetLeft - first.offsetLeft)));
  };
  const go = (i: number) => {
    const el = row.current;
    const card = el?.children[i] as HTMLElement | undefined;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (el && card) el.scrollTo({ left: card.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <section aria-label={label} className={`flex flex-col ${fill ? "min-h-0 flex-1" : ""}`}>
      <ul
        ref={row}
        onScroll={onScroll}
        className={`relative flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${fill ? "min-h-0 flex-1" : ""}`}
      >
        {items.map((c, i) => (
          <li key={i} className="flex w-[84%] max-w-[360px] shrink-0 snap-start flex-col overflow-y-auto rounded-[32px] [scrollbar-width:none]">
            {c}
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div className="flex justify-center pt-1.5">
          {items.map((_, i) => (
            <button key={i} type="button" aria-label={tr("{num} iš {total}", { num: i + 1, total: items.length })} aria-current={i === at ? "true" : undefined} onClick={() => go(i)} className="grid h-11 min-w-8 place-items-center">
              <span className={`h-3 rounded-full transition-all ${i === at ? "w-7 bg-poster-red" : "w-3 bg-[#b9ab95]"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
