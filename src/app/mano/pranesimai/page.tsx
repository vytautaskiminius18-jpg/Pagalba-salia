"use client";

import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { Switch } from "@/components/Switch";
import { Note, Spinner } from "@/components/ui";
import { DEFAULT_PREFS, errorText } from "@/lib/constants";
import { currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push";
import { playChime, rememberPrefs } from "@/lib/sound";
import type { NotificationPrefs } from "@/lib/types";
import { tr } from "@/lib/i18n";

function Settings() {
  const { api, toast } = useApp();
  const [p, setP] = useState<NotificationPrefs | null>(null);
  const [push, setPush] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getNotificationPrefs().then(
      (x) => {
        setP(x);
        rememberPrefs(x);
      },
      () => setP({ ...DEFAULT_PREFS }),
    );
    currentSubscription().then((s) => setPush(!!s), () => setPush(false));
  }, [api]);

  const save = async (next: NotificationPrefs) => {
    const prev = p;
    setP(next);
    rememberPrefs(next);
    try {
      await api.setNotificationPrefs(next);
    } catch (e) {
      setP(prev);
      toast(errorText(e), "error");
    }
  };
  const set = <K extends keyof NotificationPrefs>(k: K, v: NotificationPrefs[K]) => p && save({ ...p, [k]: v });

  const togglePush = async () => {
    setBusy(true);
    try {
      if (push) {
        await disablePush(api);
        setPush(false);
        toast(tr("Pranešimai šiame telefone išjungti."));
        return;
      }
      const area = await new Promise<{ lat: number; lng: number } | null>((res) =>
        navigator.geolocation ? navigator.geolocation.getCurrentPosition((x) => res({ lat: x.coords.latitude, lng: x.coords.longitude }), () => res(null), { timeout: 15000 }) : res(null),
      );
      const ok = await enablePush(api, area);
      setPush(ok);
      if (ok) toast(tr("Pranešimai įjungti."));
      else toast(tr("Pranešimai neleisti naršyklės nustatymuose."), "error");
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  if (!p) return <Spinner />;
  const card = "overflow-hidden rounded-3xl border-2 border-line bg-surface divide-y divide-line";
  return (
    <div className="space-y-5">
      <h1 className="text-[30px] font-bold">{tr("Pranešimai")}</h1>

      {pushSupported() ? (
        <section className={card}>
          <Switch on={!!push} disabled={busy || push === null} onChange={togglePush} label={tr("Pranešimai šiame telefone")} sub={tr("Kai kas nors atsiliepia ar parašo žinutę")} />
        </section>
      ) : (
        <Note icon={Volume2}>
          {api.mode === "demo"
            ? tr("Demonstracinėje versijoje pranešimai į telefoną nesiunčiami.")
            : tr("Šioje naršyklėje pranešimai nepalaikomi. iPhone telefone pirmiausia pridėkite programėlę į pagrindinį ekraną.")}
        </Note>
      )}

      <section className={card}>
        <Switch on={p.sound} label={tr("Garsas")} onChange={(v) => set("sound", v)} />
        <Switch on={p.vibrate} label={tr("Vibracija")} onChange={(v) => set("vibrate", v)} />
      </section>

      <section className={card}>
        <Switch on={p.quiet} label={tr("Nakties tyla")} sub={tr("Naktį telefonas neskambės")} onChange={(v) => set("quiet", v)} />
        {p.quiet && (
          <div className="px-4 pt-3 pb-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[16px] text-muted">{tr("Nuo")}</span>
                <input type="time" className="field text-[19px] font-bold" value={p.quietFrom} onChange={(e) => e.target.value && set("quietFrom", e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[16px] text-muted">{tr("Iki")}</span>
                <input type="time" className="field text-[19px] font-bold" value={p.quietTo} onChange={(e) => e.target.value && set("quietTo", e.target.value)} />
              </label>
            </div>
            <p className="mt-3 text-[16px] text-muted">{tr("Apie jūsų paties prašymą pranešime visada, net ir naktį.")}</p>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 px-1 text-[19px] font-bold">{tr("Ką pranešti?")}</h2>
        <div className={card}>
          <Switch on={p.nearby} label={tr("Nauji prašymai šalia")} onChange={(v) => set("nearby", v)} />
          <Switch on={p.messages} label={tr("Žinutės pokalbiuose")} onChange={(v) => set("messages", v)} />
        </div>
      </section>

      <button type="button" className="btn-secondary w-full text-[19px]" onClick={() => playChime()}>
        <Volume2 size={22} aria-hidden />{" "}{tr("Išbandyti garsą")}
      </button>
      <p className="text-center text-[16px] text-muted">{tr("Jei telefonas nutildytas, garsas neskambės.")}</p>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <AppShell back={{ href: "/mano", label: tr("Atgal") }}>
      <Settings />
    </AppShell>
  );
}
