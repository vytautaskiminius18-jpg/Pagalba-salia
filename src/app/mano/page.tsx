"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Download, HandHeart, Heart, LogOut, MailCheck, Save, Smartphone, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { SkillPicker } from "@/components/SkillPicker";
import { Sheet } from "@/components/Sheet";
import { Avatar, Spinner } from "@/components/ui";
import { asDemo } from "@/lib/api";
import { PRIVACY_VERSION, TERMS_VERSION, errorText } from "@/lib/constants";
import { vocative } from "@/lib/format";
import type { Category } from "@/lib/types";

function Mine() {
  const { api, me, refreshMe, toast } = useApp();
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
          <h1 className="truncate text-[24px] font-bold">Labas, {vocative(me.name)}!</h1>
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

      {/* Settings */}
      <nav aria-label="Nustatymai" className="overflow-hidden rounded-3xl border-2 border-line bg-surface">
        {[
          { href: "/mano/pranesimai", label: "Pranešimai" },
          { href: "/saugumas", label: "Saugumo patarimai" },
          { href: "/privatumas", label: "Privatumas ir taisyklės" },
        ].map((l, i) => (
          <Link key={l.href} href={l.href} className={`flex min-h-16 items-center justify-between px-5 text-[19px] font-bold ${i ? "border-t border-line" : ""} hover:bg-surface-2`}>
            {l.label} <ChevronRight className="text-muted" aria-hidden />
          </Link>
        ))}
      </nav>
      {install && (
        <button className="btn-secondary w-full" onClick={() => install.prompt().then(() => setInstall(null))}>
          <Smartphone size={19} aria-hidden /> Įdiegti programėlę telefone
        </button>
      )}

      {/* Voluntary support for the app's upkeep: shown calmly here, never pushed elsewhere */}
      <Link href="/apie" className="card flex items-center gap-4 hover:bg-surface-2">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-poster-yellow text-[#d93a2b]">
          <Heart size={28} fill="currentColor" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[19px] font-bold">Parama programėlės kūrėjui</span>
          <span className="block text-[16px] text-muted">Prisidėkite prie išlaikymo ir tobulinimo</span>
        </span>
        <ChevronRight className="shrink-0 text-muted" aria-hidden />
      </Link>

      {/* Data & account */}
      <section className="card space-y-2.5">
        <h2 className="mb-2 text-[22px] font-bold">Jūsų duomenys</h2>
        <button className="btn-ghost w-full justify-start" onClick={download} disabled={busy}>
          <Download size={19} aria-hidden /> Atsisiųsti mano duomenis
        </button>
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

      <div className="pt-4 text-center text-[16px] text-muted">
        <p>„Pagalba šalia“ nemokama ir be reklamų.</p>
        <Link href="/apie" className="inline-flex min-h-11 items-center underline">
          Apie programėlę ir paramą
        </Link>
      </div>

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
    <AppShell back={{ href: "/namai", label: "Pradžia" }}>
      <Mine />
    </AppShell>
  );
}
