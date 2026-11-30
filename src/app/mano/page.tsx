"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, BellOff, ChevronRight, Download, FileText, HandHeart, Inbox, LogOut, MailCheck, Plus, Save, Smartphone, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { SkillPicker } from "@/components/SkillPicker";
import { Sheet } from "@/components/Sheet";
import { Avatar, CategoryTag, Empty, Note, Spinner, StatusTag } from "@/components/ui";
import { asDemo } from "@/lib/api";
import { PRIVACY_VERSION, TERMS_VERSION, errorText } from "@/lib/constants";
import { agoLabel, firstName } from "@/lib/format";
import { currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push";
import type { Category, MyRequest } from "@/lib/types";

function RequestRow({ r }: { r: MyRequest }) {
  return (
    <li className="min-w-0">
      <Link href={`/prasymas/${r.id}`} className="card flex items-center gap-4 p-4 transition hover:border-brand/50">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <StatusTag s={r.status} />
            <CategoryTag c={r.category} />
          </div>
          <p className="mt-2 truncate text-[16px]">{r.body}</p>
          <p className="mt-0.5 text-[14px] text-muted">
            {r.role === "helper" ? `Padedate: ${firstName(r.authorName)}` : r.helperName ? `Padeda: ${firstName(r.helperName)}` : agoLabel(r.createdAt)}
          </p>
        </div>
        <ChevronRight className="shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}

function Mine() {
  const { api, me, refreshMe, toast } = useApp();
  const router = useRouter();
  const [list, setList] = useState<MyRequest[] | null>(null);
  const [name, setName] = useState(me?.name ?? "");
  const [skills, setSkills] = useState<Category[]>(me?.skills ?? []);
  const [push, setPush] = useState<boolean | null>(null);
  const [install, setInstall] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  const [sheet, setSheet] = useState<null | "delete">(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.myRequests().then(setList, (e) => {
      setList([]);
      toast(errorText(e), "error");
    });
  }, [api, toast]);
  useEffect(load, [load]);
  useEffect(() => {
    currentSubscription().then((s) => setPush(!!s), () => setPush(false));
    const h = (e: Event) => {
      e.preventDefault();
      setInstall(e as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  if (!me) return <Spinner />;
  const active = list?.filter((r) => r.status === "open" || r.status === "accepted") ?? [];
  const past = list?.filter((r) => r.status === "done" || r.status === "cancelled") ?? [];
  const demo = asDemo(api);
  const dirty = name.trim() !== me.name || skills.slice().sort().join() !== me.skills.slice().sort().join();
  const docsOutdated = me.acceptedTerms !== TERMS_VERSION || me.acceptedPrivacy !== PRIVACY_VERSION;

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast(ok);
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = () =>
    run(async () => {
      if (name.trim().length < 2) throw new Error("Vardas per trumpas");
      await api.completeOnboarding({ name: name.trim(), birthDate: me.birthDate, skills, guardianEmail: me.guardianEmail, termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION });
      await refreshMe();
    }, "Išsaugota.");

  const togglePush = () =>
    run(async () => {
      if (push) {
        await disablePush(api);
        setPush(false);
        return;
      }
      const area = await new Promise<{ lat: number; lng: number } | null>((res) =>
        navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null), { timeout: 15000 }) : res(null),
      );
      const ok = await enablePush(api, area);
      setPush(ok);
      if (!ok) throw new Error("Pranešimai neleisti naršyklės nustatymuose.");
    }, push ? "Pranešimai išjungti." : "Pranešimai įjungti.");

  const download = () =>
    run(async () => {
      const data = await api.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "pagalba-salia-mano-duomenys.json" });
      a.click();
      URL.revokeObjectURL(url);
    });

  return (
    <div className="space-y-8">
      {/* Profile header */}
      <section className="card flex items-center gap-4">
        <Avatar name={me.name} size={60} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[24px] font-bold">Labas, {firstName(me.name)}!</h1>
          <p className="flex items-center gap-1.5 text-muted">
            <HandHeart size={17} className="text-brand" aria-hidden />
            {me.helpedCount ? `Padėjote ${me.helpedCount} k.` : "Dar nepadėjote, bet tai greitai pasikeis"}
          </p>
        </div>
      </section>

      {docsOutdated && (
        <div className="card border-brand">
          <p className="font-semibold">Atnaujinome naudojimo sąlygas ir privatumo politiką.</p>
          <p className="mt-1 text-muted">
            Peržiūrėkite{" "}
            <Link href="/salygos" className="font-semibold text-brand underline">
              sąlygas
            </Link>{" "}
            ir{" "}
            <Link href="/privatumas" className="font-semibold text-brand underline">
              privatumo politiką
            </Link>
            .
          </p>
          <button
            className="btn-primary mt-4"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api.acceptDocument("terms", TERMS_VERSION);
                await api.acceptDocument("privacy", PRIVACY_VERSION);
                await refreshMe();
              }, "Ačiū!")
            }
          >
            Sutinku
          </button>
        </div>
      )}

      {me.isMinor && !me.guardianConfirmed && (
        <div className="card">
          <div className="flex gap-3">
            <MailCheck className="mt-0.5 shrink-0 text-brand" aria-hidden />
            <div>
              <p className="font-semibold">Laukiame tėvų ar globėjo sutikimo</p>
              <p className="mt-1 text-muted">Laiškas išsiųstas į {me.guardianEmail}. Paprašykite tėvų paspausti nuorodą laiške.</p>
              <button className="btn-secondary mt-3 min-h-11 py-2" disabled={busy} onClick={() => run(() => api.resendGuardianEmail(), "Laiškas išsiųstas dar kartą.")}>
                Siųsti dar kartą
              </button>
              {demo && (
                <button className="btn-ghost mt-2 min-h-11 py-2" onClick={() => run(async () => { await demo.demoConfirmGuardian(); await refreshMe(); }, "Demo: tėvai patvirtino.")}>
                  Demo: patvirtinti kaip tėvai
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Requests */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[22px] font-bold">Dabar</h2>
          {!me.isMinor && (
            <Link href="/reikia" className="btn-ghost min-h-10 px-3 py-1.5 text-[16px] text-brand">
              <Plus size={18} aria-hidden /> Naujas prašymas
            </Link>
          )}
        </div>
        {!list ? (
          <Spinner />
        ) : !active.length ? (
          <div className="card">
            <Empty icon={Inbox} title="Aktyvių prašymų nėra">
              {me.isMinor ? "Pažiūrėkite, gal kam nors reikia pagalbos." : "Kai paprašysite pagalbos ar kam nors padėsite, tai bus matoma čia."}
            </Empty>
          </div>
        ) : (
          <ul className="grid gap-3">
            {active.map((r) => (
              <RequestRow key={r.id} r={r} />
            ))}
          </ul>
        )}
        {past.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold text-muted">Ankstesni ({past.length})</summary>
            <ul className="mt-3 grid gap-3">
              {past.map((r) => (
                <RequestRow key={r.id} r={r} />
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* Profile */}
      <section className="card space-y-5">
        <h2 className="text-[22px] font-bold">Profilis</h2>
        <div>
          <label htmlFor="pname" className="label">
            Vardas
          </label>
          <input id="pname" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <span className="label">Kuo galiu padėti</span>
          <SkillPicker value={skills} onChange={setSkills} minor={me.isMinor} />
        </div>
        <button className="btn-primary" disabled={!dirty || busy} onClick={saveProfile}>
          <Save size={19} aria-hidden /> Išsaugoti
        </button>
      </section>

      {/* Notifications & app */}
      <section className="card space-y-4">
        <h2 className="text-[22px] font-bold">Pranešimai</h2>
        {pushSupported() ? (
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold">Pranešti telefone</p>
              <p className="hint">Kai kam nors šalia reikia pagalbos, kai kas nors atsiliepia į jūsų prašymą ar parašo žinutę.</p>
            </div>
            <button
              role="switch"
              aria-checked={!!push}
              aria-label="Pranešimai"
              disabled={busy || push === null}
              onClick={togglePush}
              className={`relative h-8 w-14 shrink-0 rounded-full transition ${push ? "bg-brand" : "bg-line"}`}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${push ? "left-7" : "left-1"}`} />
            </button>
          </div>
        ) : (
          <Note icon={push ? Bell : BellOff}>
            {api.mode === "demo"
              ? "Demonstracinėje versijoje pranešimai neveikia."
              : "Šioje naršyklėje pranešimai nepalaikomi. iPhone telefone pirmiausia pridėkite programėlę į pagrindinį ekraną."}
          </Note>
        )}
        {install && (
          <button className="btn-secondary w-full" onClick={() => install.prompt().then(() => setInstall(null))}>
            <Smartphone size={19} aria-hidden /> Įdiegti programėlę telefone
          </button>
        )}
      </section>

      {/* Data & account */}
      <section className="card space-y-2.5">
        <h2 className="mb-2 text-[22px] font-bold">Jūsų duomenys</h2>
        <button className="btn-ghost w-full justify-start" onClick={download} disabled={busy}>
          <Download size={19} aria-hidden /> Atsisiųsti mano duomenis
        </button>
        <Link href="/privatumas" className="btn-ghost w-full justify-start">
          <FileText size={19} aria-hidden /> Privatumo politika
        </Link>
        <button className="btn-ghost w-full justify-start" onClick={() => api.signOut().then(() => router.replace("/"))}>
          <LogOut size={19} aria-hidden /> Atsijungti
        </button>
        <button className="btn-ghost w-full justify-start text-danger hover:text-danger" onClick={() => setSheet("delete")}>
          <Trash2 size={19} aria-hidden /> Ištrinti paskyrą
        </button>
        {demo && (
          <button className="btn-ghost w-full justify-start" onClick={() => { demo.demoReset(); router.replace("/"); }}>
            Demo: pradėti iš naujo
          </button>
        )}
      </section>

      <Sheet open={sheet === "delete"} onClose={() => setSheet(null)} title="Ištrinti paskyrą?">
        <p className="text-muted">
          Ištrinsime jūsų profilį, prašymus, žinutes ir visus kitus duomenis. Aktyvūs prašymai bus atšaukti. To atšaukti nebus galima.
        </p>
        <button
          className="btn mt-5 w-full bg-danger text-white"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await api.deleteAccount();
              router.replace("/");
            }, "Paskyra ištrinta.")
          }
        >
          <Trash2 size={19} aria-hidden /> Taip, ištrinti viską
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          Atšaukti
        </button>
      </Sheet>
    </div>
  );
}

export default function MinePage() {
  return (
    <AppShell>
      <Mine />
    </AppShell>
  );
}
