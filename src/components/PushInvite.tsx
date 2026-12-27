"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { errorText } from "@/lib/constants";
import { currentSubscription, enablePush, pushResultText, pushSupported } from "@/lib/push";
import { tr } from "@/lib/i18n";

const LATER_KEY = "ps-push-later";
const LATER_MS = 7 * 24 * 3600 * 1000;

function postponed(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(LATER_KEY) ?? 0) < LATER_MS;
  } catch {
    return false;
  }
}

export type PushInviteState = "hidden" | "ask" | "iphone";

/** Should this phone be invited to turn notifications on? Never for a phone that has them, refused them or said "not now" this week. */
export function usePushInvite(): [PushInviteState, (s: PushInviteState) => void] {
  const { api } = useApp();
  const [state, setState] = useState<PushInviteState>("hidden");
  useEffect(() => {
    if (api.mode !== "live" || postponed()) return;
    if (!pushSupported()) {
      // Safari on an iPhone has notifications only for an app added to the home screen.
      if (/iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches) setState("iphone");
      return;
    }
    if (Notification.permission === "denied") return;
    let alive = true;
    currentSubscription().then((s) => alive && !s && setState("ask"), () => undefined);
    return () => {
      alive = false;
    };
  }, [api]);
  return [state, setState];
}

export function PushInvite({ state, onDone }: { state: PushInviteState; onDone: () => void }) {
  const { api, toast } = useApp();
  const [busy, setBusy] = useState(false);
  if (state === "hidden") return null;

  const later = () => {
    try {
      localStorage.setItem(LATER_KEY, String(Date.now()));
    } catch {
      /* private mode */
    }
    onDone();
  };
  const turnOn = async () => {
    setBusy(true);
    try {
      const r = await enablePush(api);
      toast(pushResultText(r), r === "ok" ? "ok" : "error");
      onDone();
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <p className="text-[20px] leading-snug font-bold">{tr("Gaukite žinią, kai kaimynui reikia pagalbos")}</p>
      <p className="mt-1 mb-3 text-[16px]">
        {state === "iphone"
          ? tr("iPhone telefone pirmiausia pridėkite programėlę į pagrindinį ekraną: „Bendrinti“, tada „Pridėti į pradžios ekraną“.")
          : tr("Telefonas paklaus dviejų dalykų: ar galima pranešti ir kur esate. Tikslios vietos neišsaugome.")}
      </p>
      {state === "ask" && (
        <button type="button" className="btn-yellow w-full text-[20px]" disabled={busy} onClick={turnOn}>
          {tr("Įjungti pranešimus")}
        </button>
      )}
      <button type="button" className="mt-1 min-h-11 w-full text-[17px] font-semibold underline" onClick={later}>
        {tr("Ne dabar")}
      </button>
    </section>
  );
}
