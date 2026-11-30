"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getApi } from "@/lib/api";
import type { Api, Me } from "@/lib/types";

interface Toast { id: number; text: string; tone: "ok" | "error" }

interface AppState {
  api: Api;
  ready: boolean;
  userId: string | null;
  me: Me | null;
  refreshMe: () => Promise<Me | null>;
  toast: (text: string, tone?: Toast["tone"]) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children, api: injected }: { children: ReactNode; api?: Api }) {
  const api = useMemo(() => injected ?? getApi(), [injected]);
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const refreshMe = useCallback(async () => {
    const m = await api.getMe().catch(() => null);
    setMe(m);
    return m;
  }, [api]);

  useEffect(() => {
    let alive = true;
    (async () => {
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

  const toast = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const value = useMemo(() => ({ api, ready, userId, me, refreshMe, toast }), [api, ready, userId, me, refreshMe, toast]);

  return (
    <Ctx.Provider value={value}>
      {children}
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
