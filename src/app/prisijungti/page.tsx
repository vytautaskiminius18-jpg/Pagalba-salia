"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { HelpingHeartArt } from "@/components/HelpingHeartArt";
import { TopBar } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { errorText } from "@/lib/constants";
import { tr } from "@/lib/i18n";

function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/namai";
}

function LoginForm() {
  const { api, userId, me, ready, refreshMe } = useApp();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (ready && userId) router.replace(me ? next : `/pradzia?next=${encodeURIComponent(next)}`);
  }, [ready, userId, me, next, router]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api.sendCode(email.trim());
      setStep("code");
    } catch (x) {
      setErr(/email/i.test(String(x)) ? tr("Patikrinkite el. pašto adresą.") : errorText(x));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api.verifyCode(email.trim(), code.trim());
      const m = await refreshMe();
      router.replace(m ? next : `/pradzia?next=${encodeURIComponent(next)}`);
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  };

  return (
    <div className="card mx-auto mt-6 max-w-md p-6 md:mt-14 md:p-8">
      {step === "email" ? (
        <form onSubmit={send} noValidate>
          <HelpingHeartArt className="mb-4" title={tr("Prisijunkite")} sub={tr("Kaimynai jau laukia šalia")} />
          <p className="mt-1.5 text-muted">{tr("Įrašykite el. paštą, atsiųsime 6 skaitmenų kodą. Slaptažodžio nereikia.")}</p>
          <label htmlFor="email" className="label mt-6">
            {tr("El. paštas")}
          </label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            className="field"
            placeholder="vardas@pastas.lt"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {err && (
            <p role="alert" className="mt-3 font-medium text-danger">
              {err}
            </p>
          )}
          <button className="btn-primary mt-5 w-full" disabled={busy || !email.includes("@")}>
            {busy ? tr("Siunčiame…") : tr("Gauti kodą")}
          </button>
          <p className="mt-5 flex items-start gap-2 text-[14px] text-muted">
            <Lock size={16} className="mt-0.5 shrink-0" aria-hidden />
            {tr("Jūsų el. paštas niekam nerodomas. Naudojame jį tik prisijungimui.")}
          </p>
        </form>
      ) : (
        <form onSubmit={verify}>
          <button type="button" onClick={() => setStep("email")} className="-ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-muted hover:text-ink">
            <ArrowLeft size={18} aria-hidden />{" "}{tr("Atgal")}
          </button>
          <h1 className="mt-3 text-[26px] font-bold tracking-tight">{tr("Įveskite kodą")}</h1>
          <p className="mt-1.5 text-muted">
            {tr("Išsiuntėme kodą į")}{" "}<b className="text-ink">{email}</b>{tr(". Jei nematote, pažiūrėkite į „Šlamšto“ aplanką.")}
          </p>
          <label htmlFor="code" className="label mt-6">
            {tr("6 skaitmenų kodas")}
          </label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            autoFocus
            className="field text-center text-[28px] font-bold tracking-[0.5em]"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          {err && (
            <p role="alert" className="mt-3 font-medium text-danger">
              {err}
            </p>
          )}
          <button className="btn-primary mt-5 w-full" disabled={busy || code.length < 6}>
            {busy ? tr("Tikriname…") : tr("Prisijungti")}
          </button>
          <button type="button" onClick={() => send()} className="btn-ghost mt-2 w-full" disabled={busy}>
            {tr("Atsiųsti kodą dar kartą")}
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-dvh">
      <TopBar>
        <Link href="/saugumas" className="text-[15px] font-medium text-muted hover:text-ink">
          {tr("Saugumas")}
        </Link>
      </TopBar>
      <main className="px-4">
        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
