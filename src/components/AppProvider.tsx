"use client";

import { Fragment, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getApi } from "@/lib/api";
import { loadLang, savedLang, tr, type Lang } from "@/lib/i18n";
import type { Api, Me } from "@/lib/types";

interface Toast { id: number; text: string; tone: "ok" | "error" }

interface AppState {
  api: Api;
  ready: boolean;
  userId: string | null;
  me: Me | null;
  refreshMe: () => Promise<Me | null>;
  /** The member's own town: its picture is the background. null: not chosen, undefined: not known yet. */
  town: string | null | undefined;
  refreshTown: () => Promise<void>;
  toast: (text: string, tone?: Toast["tone"]) => void;
  setLang: (lang: Lang) => Promise<void>;
}

/** Remembered on this device only, so the right picture is there at once on the next visit. */
const TOWN_KEY = "ps-town";
function rememberedTown(): string | undefined {
  try {
    return localStorage.getItem(TOWN_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}
function rememberTown(town: string | null) {
  try {
    if (town) localStorage.setItem(TOWN_KEY, town);
    else localStorage.removeItem(TOWN_KEY);
  } catch {
    /* private mode */
  }
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children, api: injected }: { children: ReactNode; api?: Api }) {
  const api = useMemo(() => injected ?? getApi(), [injected]);
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [lang, setLangState] = useState<Lang>("lt"); // the server always renders Lithuanian
  const [town, setTown] = useState<string | null | undefined>(undefined);
  const seq = useRef(0);

  const refreshMe = useCallback(async () => {
    const m = await api.getMe().catch(() => null);
    setMe(m);
    return m;
  }, [api]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const saved = savedLang();
      if (saved !== "lt") await loadLang(saved).then(() => alive && setLangState(saved), () => undefined);
      const id = await api.getUserId();
      if (!alive) return;
      setUserId(id);
      if (id) await refreshMe();
      setReady(true);
    })();
    const off = api.onAuthChange(async (id) => {
      setUserId(id);
      if (id) await refreshMe();
      else setMe(null);
    });
    return () => {
      alive = false;
      off();
    };
  }, [api, refreshMe]);

  const refreshTown = useCallback(async () => {
    try {
      const list = await api.communityTowns();
      if (!list) return; // unknown
      const mine = list.find((t) => t.mine)?.town ?? null;
      setTown(mine);
      rememberTown(mine);
    } catch {
      /* offline: keep the picture we have */
    }
  }, [api]);
  const member = !!me;
  useEffect(() => {
    if (!ready) return;
    if (member) {
      setTown((t) => t ?? rememberedTown());
      refreshTown();
    } else {
      setTown(undefined);
      rememberTown(null);
    }
  }, [ready, member, refreshTown]);

  const toast = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const setLang = useCallback(
    async (next: Lang) => {
      try {
        await loadLang(next, true);
        setLangState(next);
      } catch {
        toast(tr("Nėra interneto ryšio. Patikrinkite ryšį ir bandykite dar kartą."), "error");
      }
    },
    [toast],
  );

  const value = useMemo(() => ({ api, ready, userId, me, refreshMe, town, refreshTown, toast, setLang }), [api, ready, userId, me, refreshMe, town, refreshTown, toast, setLang]);

  return (
    <Ctx.Provider value={value}>
      {/* A new key remounts the screen, so every tr() call runs again in the new language. */}
      <Fragment key={lang}>{children}</Fragment>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`anim-sheet pointer-events-auto max-w-md rounded-2xl px-5 py-3 text-[16px] font-medium shadow-lg ${
              t.tone === "error" ? "bg-danger text-white" : "bg-ink text-bg"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside AppProvider");
  return v;
}
