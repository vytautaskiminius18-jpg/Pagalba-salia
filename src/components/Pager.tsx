"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { tr } from "@/lib/i18n";

interface PagerState {
  /** Slide to a screen by its address, e.g. "/padeti". */
  go: (path: string) => void;
}
const PagerCtx = createContext<PagerState | null>(null);
const ActiveCtx = createContext(true);

/** The pager around this screen, or null when the screen is shown on its own. */
export const usePager = () => useContext(PagerCtx);
/** Is this screen the one in view? Always true outside a pager. */
export const useActive = () => useContext(ActiveCtx);

export interface Page {
  path: string;
  label: string;
  view: ReactNode;
}

/**
 * The whole app side by side: a finger swipe moves from one screen to the next. Each screen scrolls down on its own.
 * Every screen keeps its own address, so links, "back" and reload land on the right one.
 */
export function Pager({ pages }: { pages: Page[] }) {
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(() => Math.max(0, pages.findIndex((p) => p.path === window.location.pathname)));
  const [seen, setSeen] = useState<Set<number>>(() => new Set([at]));
  const first = useRef(at);

  // Open directly on the right screen, without sliding through the others.
  useLayoutEffect(() => {
    const el = row.current;
    if (el) el.scrollLeft = first.current * el.clientWidth;
  }, []);

  // The neighbours are prepared in advance, so a swipe never shows an empty screen.
  useEffect(() => {
    setSeen((s) => new Set([...s, at - 1, at, at + 1]));
    const path = pages[at]?.path;
    if (path && path !== window.location.pathname) window.history.replaceState(null, "", path);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const onScroll = () => {
    const el = row.current;
    if (el?.clientWidth) setAt(Math.min(pages.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
  };
  const slide = useCallback((i: number) => {
    const el = row.current;
    if (!el || i < 0) return;
    (el.children[i] as HTMLElement | undefined)?.scrollTo?.({ top: 0 });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  }, []);
  const go = useCallback((path: string) => slide(pages.findIndex((p) => p.path === path)), [pages, slide]);

  return (
    <PagerCtx.Provider value={{ go }}>
      <div className="flex h-dvh flex-col">
        <div ref={row} onScroll={onScroll} className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {pages.map((p, i) => (
            <section key={p.path} data-screen aria-label={p.label} inert={i !== at} className="h-full w-full shrink-0 snap-start snap-always overflow-x-hidden overflow-y-auto">
              <ActiveCtx.Provider value={i === at}>{seen.has(i) && p.view}</ActiveCtx.Provider>
            </section>
          ))}
        </div>
        <nav aria-label={tr("Ekranai")} className="flex shrink-0 justify-center pb-[env(safe-area-inset-bottom)]">
          {pages.map((p, i) => (
            <button key={p.path} type="button" aria-label={p.label} aria-current={i === at ? "page" : undefined} onClick={() => slide(i)} className="grid h-9 min-w-10 place-items-center">
              <span className={`h-3 rounded-full transition-all ${i === at ? "w-8 bg-poster-red" : "w-3 bg-[#b9ab95]"}`} />
            </button>
          ))}
        </nav>
      </div>
    </PagerCtx.Provider>
  );
}

/** Scroll the screen this element is in (or the window) to its top. */
export function toTop(el: Element | null) {
  el?.closest("[data-screen]")?.scrollTo?.({ top: 0 });
  window.scrollTo({ top: 0 });
}

/** White "Pradžia" button of a screen without a picture on top. */
export function ToStart() {
  const pager = usePager();
  if (!pager) return null;
  return (
    <div className="flex h-18 items-center">
      <button type="button" onClick={() => pager.go("/namai")} className="inline-flex min-h-12 items-center rounded-full bg-surface px-5 text-[17px] font-bold text-ink shadow-md hover:bg-surface-2">
        {tr("Pradžia")}
      </button>
    </div>
  );
}
