"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, UsersRound } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LanguagePicker } from "@/components/LanguagePicker";
import { PhotoScreen, TownBackground, TownSelect } from "@/components/TownPhoto";
import { SkillPicker } from "@/components/SkillPicker";
import { Note, Spinner } from "@/components/ui";
import { KID_SAFE, PRIVACY_VERSION, TERMS_VERSION, errorText } from "@/lib/constants";
import { ageYears } from "@/lib/format";
import type { Category } from "@/lib/types";
import { tr } from "@/lib/i18n";
import { countVisit } from "@/lib/visits";

function Onboarding() {
  const { api, ready, userId, me, refreshMe, refreshTown } = useApp();
  const router = useRouter();
  const nextParam = useSearchParams().get("next");
  const next = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/namai";

  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [guardian, setGuardian] = useState("");
  const [skills, setSkills] = useState<Category[]>([]);
  const [town, setTown] = useState("");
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
      countVisit(api, "joined");
      // The town only picks the picture and the count: a failure here must not stop the registration.
      if (town) await api.setTown(town).then(refreshTown, () => undefined);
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
      <PhotoScreen title={tr("Beveik baigta!")}>
      <div className="card text-center">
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
      </PhotoScreen>
    );

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col" noValidate>
      <PhotoScreen title={tr("Susipažinkime")} kicker={tr("Tai užtruks mažiau nei minutę.")} corner={<span className="rounded-full bg-surface"><LanguagePicker /></span>}>
      <div className="card space-y-5">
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

        <div>
          <label htmlFor="town" className="label">
            {tr("Iš kur jūs?")}
          </label>
          <TownSelect id="town" value={town} onChange={setTown} />
          <p className="hint mt-1.5">{tr("Kiti mato tik skaičių, ne jūsų vardą.")}</p>
        </div>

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
          <label className="card flex cursor-pointer items-start gap-3.5">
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
            <p role="alert" className="card font-bold text-danger">
              {err}
            </p>
          )}
          <button className="btn-yellow btn-big w-full" disabled={busy}>
            {busy ? tr("Saugome…") : (
              <>
                {tr("Baigti")}
              </>
            )}
          </button>
        </>
      )}
      </PhotoScreen>
    </form>
  );
}

export default function OnboardingPage() {
  return (
    <div className="min-h-dvh">
      <main className="flex min-h-dvh flex-col">
        <TownBackground plain />
        <Suspense>
          <Onboarding />
        </Suspense>
      </main>
    </div>
  );
}
