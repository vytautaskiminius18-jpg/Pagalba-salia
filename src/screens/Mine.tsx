"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { LanguagePicker } from "@/components/LanguagePicker";
import { SkillPicker } from "@/components/SkillPicker";
import { PhotoScreen, TownSelect } from "@/components/TownPhoto";
import { ShareApp } from "@/components/ShareApp";
import { VisitTotals } from "@/components/VisitTotals";
import { Sheet } from "@/components/Sheet";
import { Avatar, Spinner } from "@/components/ui";
import { asDemo } from "@/lib/api";
import { PRIVACY_VERSION, TERMS_VERSION, errorText } from "@/lib/constants";
import { vocative } from "@/lib/format";
import type { Category } from "@/lib/types";
import { tr } from "@/lib/i18n";

export function Mine() {
  const { api, me, refreshMe, town, refreshTown, toast } = useApp();
  const router = useRouter();
  const [name, setName] = useState(me?.name ?? "");
  const [skills, setSkills] = useState<Category[]>(me?.skills ?? []);
  const [install, setInstall] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  const [sheet, setSheet] = useState<null | "delete">(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstall(e as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  if (!me) return <Spinner />;
  const demo = asDemo(api);
  const nameDirty = name.trim() !== me.name;
  const dirty = skills.slice().sort().join() !== me.skills.slice().sort().join();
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
    }, tr("Išsaugota."));

  const download = () =>
    run(async () => {
      const data = await api.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "pagalba-salia-mano-duomenys.json" });
      a.click();
      URL.revokeObjectURL(url);
    });

  const row = "flex min-h-12 w-full items-center justify-between gap-3 px-5 text-left text-[18px] font-bold";

  return (
    <PhotoScreen
      kicker={[town, me.helpedCount > 0 && tr("Padėjote {helpedCount} k.", { helpedCount: me.helpedCount })].filter(Boolean).join(" · ")}
      title={tr("Labas, {name}!", { name: vocative(me.name) })}
      lead={
        <Link href="/mano/avataras" aria-label={tr("Mano avataras")} className="shrink-0 rounded-full border-[3px] border-white">
          <Avatar name={me.name} size={68} code={me.avatar} />
        </Link>
      }
      full
      first={
        <>
      {docsOutdated && (
        <div className="card border-brand">
          <p className="font-semibold">{tr("Atnaujinome naudojimo sąlygas ir privatumo politiką.")}</p>
          <p className="mt-1 text-muted">
            {tr("Peržiūrėkite")}{" "}
            <Link href="/salygos" className="font-semibold text-brand underline">
              {tr("sąlygas")}
            </Link>{" "}{tr("ir")}{" "}
            <Link href="/privatumas" className="font-semibold text-brand underline">
              {tr("privatumo politiką")}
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
              }, tr("Ačiū!"))
            }
          >
            {tr("Sutinku")}
          </button>
        </div>
      )}

      {me.isMinor && !me.guardianConfirmed && (
        <div className="card">
          <div className="flex gap-3">
            <div>
              <p className="font-semibold">{tr("Laukiame tėvų ar globėjo sutikimo")}</p>
              <p className="mt-1 text-muted">{tr("Laiškas išsiųstas į {guardianEmail}. Paprašykite tėvų paspausti nuorodą laiške.", { guardianEmail: me.guardianEmail ?? "" })}</p>
              <button className="btn-secondary mt-3 min-h-11 py-2" disabled={busy} onClick={() => run(() => api.resendGuardianEmail(), tr("Laiškas išsiųstas dar kartą."))}>
                {tr("Siųsti dar kartą")}
              </button>
              {demo && (
                <button className="btn-ghost mt-2 min-h-11 py-2" onClick={() => run(async () => { await demo.demoConfirmGuardian(); await refreshMe(); }, tr("Demo: tėvai patvirtino."))}>
                  {tr("Demo: patvirtinti kaip tėvai")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <section className="card space-y-3">
        <h2 className="text-[21px] font-black">{tr("Kuo galiu padėti")}</h2>
        <SkillPicker value={skills} onChange={setSkills} minor={me.isMinor} />
        {dirty && (
          <button className="btn-yellow w-full" disabled={busy} onClick={saveProfile}>
            {tr("Išsaugoti")}
          </button>
        )}
      </section>
        </>
      }
    >
      {/* Settings: a view of their own, one swipe further down */}
      <section aria-labelledby="settings" className="flex min-h-[calc(100dvh-3rem)] flex-col justify-between gap-6 pt-8">
        <h2 id="settings" className="sky px-2.5 text-[33px] leading-[1.08] font-black tracking-tight">
          {tr("Nustatymai")}
        </h2>
        <div className="card divide-y divide-line p-0">
          <LanguagePicker row />
          <label className={row}>
            <span className="shrink-0">{tr("Mano miestas")}</span>
            <TownSelect
              id="mytown"
              className="min-h-11 min-w-0 cursor-pointer bg-transparent text-right text-[16px] font-semibold"
              value={town ?? ""}
              disabled={busy}
              onChange={(t) =>
                run(async () => {
                  await api.setTown(t);
                  await refreshTown();
                })
              }
            />
          </label>
          {[
            { href: "/mano/avataras", label: tr("Mano avataras") },
            { href: "/mano/pranesimai", label: tr("Pranešimai") },
            { href: "/saugumas", label: tr("Saugumo patarimai") },
            { href: "/privatumas", label: tr("Privatumas ir taisyklės") },
          ].map((l) => (
            <Link key={l.href} href={l.href} className={row}>
              {l.label}
            </Link>
          ))}
          <button className={row} onClick={download} disabled={busy}>
            {tr("Atsisiųsti mano duomenis")}
          </button>
          <button className={row} onClick={() => api.signOut().then(() => router.replace("/"))}>
            {tr("Atsijungti")}
          </button>
          <button className={`${row} text-danger`} onClick={() => setSheet("delete")}>
            {tr("Ištrinti paskyrą")}
          </button>
          {demo && (
            <button className={row} onClick={() => { demo.demoReset(); router.replace("/"); }}>
              {tr("Demo: pradėti iš naujo")}
            </button>
          )}
        </div>
      </section>

      <section className="card">
        <label htmlFor="pname" className="label">
          {tr("Vardas")}
        </label>
        <input id="pname" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        {nameDirty && (
          <button className="btn-yellow mt-3 w-full" disabled={busy} onClick={saveProfile}>
            {tr("Išsaugoti")}
          </button>
        )}
      </section>
      {install && (
        <button className="btn-secondary w-full" onClick={() => install.prompt().then(() => setInstall(null))}>
          {tr("Įdiegti programėlę telefone")}
        </button>
      )}

      <VisitTotals />

      <ShareApp />

      {/* Voluntary support for the app's upkeep: shown calmly here, never pushed elsewhere */}
      <Link href="/apie" className="card flex items-center gap-4">
        <span className="min-w-0 flex-1">
          <span className="block text-[19px] font-bold">{tr("Parama programėlės kūrėjui")}</span>
          <span className="block text-[16px] text-muted">{tr("Prisidėkite prie išlaikymo ir tobulinimo")}</span>
        </span>
      </Link>

      <div className="card py-3 text-center text-[16px]">
        <p>{tr("„Pagalba šalia“ nemokama ir be reklamų.")}</p>
        <Link href="/apie" className="inline-flex min-h-11 items-center underline">
          {tr("Apie programėlę ir paramą")}
        </Link>
      </div>

      <Sheet open={sheet === "delete"} onClose={() => setSheet(null)} title={tr("Ištrinti paskyrą?")}>
        <p className="text-muted">
          {tr("Ištrinsime jūsų profilį, prašymus, žinutes ir visus kitus duomenis. Aktyvūs prašymai bus atšaukti. To atšaukti nebus galima.")}
        </p>
        <button
          className="btn mt-5 w-full bg-danger text-white"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await api.deleteAccount();
              router.replace("/");
            }, tr("Paskyra ištrinta."))
          }
        >
          {tr("Taip, ištrinti viską")}
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          {tr("Atšaukti")}
        </button>
      </Sheet>
    </PhotoScreen>
  );
}
