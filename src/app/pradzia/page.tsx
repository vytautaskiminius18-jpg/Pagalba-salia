"use client";
import { HelpingHeartArt } from "@/components/HelpingHeartArt";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, MailCheck, ShieldCheck, UsersRound } from "lucide-react";
import { TopBar } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { SkillPicker } from "@/components/SkillPicker";
import { Note, Spinner } from "@/components/ui";
import { KID_SAFE, PRIVACY_VERSION, TERMS_VERSION, errorText } from "@/lib/constants";
import { ageYears } from "@/lib/format";
import type { Category } from "@/lib/types";
import { tr } from "@/lib/i18n";

function Onboarding() {
  const { api, ready, userId, me, refreshMe } = useApp();
  const router = useRouter();
  const nextParam = useSearchParams().get("next");
  const next = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/namai";

  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [guardian, setGuardian] = useState("");
  const [skills, setSkills] = useState<Category[]>([]);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [waitingGuardian, setWaitingGuardian] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!userId) router.replace("/prisijungti");
    else if (me && !waitingGuardian) router.replace(next);
  }, [ready, userId, me, router, next, waitingGuardian]);

  const age = useMemo(() => (/^\d{4}-\d{2}-\d{2}$/.test(birth) ? ageYears(birth) : null), [birth]);
  const minor = age !== null && age >= 14 && age < 18;
  const tooYoung = age !== null && age < 14;
  const maxDate = new Date().toISOString().slice(0, 10);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    if (name.trim().length < 2) return setErr(tr("Įrašykite vardą (bent 2 raidės)."));
    if (age === null || age > 119) return setErr(tr("Įrašykite gimimo datą."));
    if (tooYoung) return;
    if (minor && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guardian.trim())) return setErr(tr("Įrašykite tėvų ar globėjo el. paštą."));
    if (!terms) return setErr(tr("Pažymėkite, kad sutinkate su sąlygomis ir privatumo politika."));
    setBusy(true);
    try {
      await api.completeOnboarding({
        name: name.trim(),
        birthDate: birth,
        skills: minor ? skills.filter((s) => KID_SAFE.includes(s)) : skills,
        guardianEmail: minor ? guardian.trim() : null,
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION,
      });
      if (minor) setWaitingGuardian(true);
      await refreshMe();
      if (!minor) router.replace(next);
    } catch (x) {
      setErr(errorText(x));
    } finally {
      setBusy(false);
    }
  };

  if (!ready || !userId) return <Spinner />;

  if (waitingGuardian)
    return (
      <div className="card mx-auto mt-8 max-w-md p-7 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-brand">
          <MailCheck size={32} aria-hidden />
        </span>
        <h1 className="mt-5 text-[26px] font-bold">{tr("Beveik baigta!")}</h1>
        <p className="mt-2 text-muted">
          {tr("Išsiuntėme laišką į")}{" "}<b className="text-ink">{guardian}</b>{tr(". Kai tėvai ar globėjas paspaus nuorodą laiške, galėsite padėti kaimynams.")}
        </p>
        <Note icon={UsersRound} tone="brand">
          {tr("Papasakokite tėvams apie programėlę ir paprašykite pažiūrėti el. paštą.")}
        </Note>
        <button className="btn-primary mt-6 w-full" onClick={() => router.replace("/namai")}>
          {tr("Gerai")}
        </button>
      </div>
    );

  return (
    <form onSubmit={submit} className="mx-auto mt-4 max-w-xl pb-16 md:mt-10" noValidate>
      <HelpingHeartArt title={tr("Susipažinkime")} sub={tr("Tai užtruks mažiau nei minutę.")} />

      <div className="card mt-6 space-y-6">
        <div>
          <label htmlFor="name" className="label">
            {tr("Jūsų vardas")}
          </label>
          <input id="name" className="field" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("Pvz., Ona")} />
          <p className="hint mt-1.5">{tr("Kaimynai matys tik vardą. Pavardės nereikia.")}</p>
        </div>

        <div>
          <label htmlFor="birth" className="label">
            {tr("Gimimo data")}
          </label>
          <input id="birth" type="date" className="field" max={maxDate} min="1900-01-01" value={birth} onChange={(e) => setBirth(e.target.value)} />
          <p className="hint mt-1.5">{tr("Niekam nerodoma. Reikia, kad jaunesniems pritaikytume saugumo taisykles. Vėliau pakeisti negalėsite.")}</p>
          {tooYoung && (
            <div className="mt-3">
              <Note icon={ShieldCheck} tone="urgent">
                {tr("Programėle galima naudotis nuo 14 metų. Ačiū, kad norite padėti! Paprašykite tėvų, gal galite padėti kartu su jais.")}
              </Note>
            </div>
          )}
        </div>

        {minor && (
          <div className="rounded-2xl border-[1.5px] border-brand/40 bg-brand-soft p-4">
            <label htmlFor="guardian" className="label">
              {tr("Tėvų ar globėjo el. paštas")}
            </label>
            <input id="guardian" type="email" inputMode="email" className="field" value={guardian} onChange={(e) => setGuardian(e.target.value)} placeholder="mama@pastas.lt" />
            <ul className="mt-3 space-y-1.5 text-[15px]">
              <li>{tr("• Išsiųsime jiems laišką, kad jie leistų jums padėti.")}</li>
              <li>{tr("• Galėsite padėti tik paprastais darbais: nupirkti, atnešti.")}</li>
              <li>{tr("• Visada pasakykite tėvams, kur einate. Į svetimus namus neikite.")}</li>
            </ul>
          </div>
        )}

        {!tooYoung && (
          <div>
            <span className="label">{tr("Kuo galite padėti? (nebūtina)")}</span>
            <SkillPicker value={skills} onChange={setSkills} minor={minor} />
            <p className="hint mt-2">{tr("Pirmiausia parodysime jums tinkamus prašymus.")}</p>
          </div>
        )}
      </div>

      {!tooYoung && (
        <>
          <label className="card mt-4 flex cursor-pointer items-start gap-3.5">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-[var(--brand)]" />
            <span>
              {tr("Sutinku su")}{" "}
              <Link href="/salygos" target="_blank" className="font-semibold text-brand underline">
                {tr("naudojimo sąlygomis")}
              </Link>{" "}{tr("ir susipažinau su")}{" "}
              <Link href="/privatumas" target="_blank" className="font-semibold text-brand underline">
                {tr("privatumo politika")}
              </Link>
              .
            </span>
          </label>
          {err && (
            <p role="alert" className="mt-4 font-medium text-danger">
              {err}
            </p>
          )}
          <button className="btn-primary mt-5 w-full" disabled={busy}>
            {busy ? tr("Saugome…") : (
              <>
                <CheckCircle2 size={20} aria-hidden />{" "}{tr("Baigti")}
              </>
            )}
          </button>
        </>
      )}
    </form>
  );
}

export default function OnboardingPage() {
  return (
    <div className="min-h-dvh">
      <TopBar />
      <main className="px-4">
        <Suspense>
          <Onboarding />
        </Suspense>
      </main>
    </div>
  );
}
