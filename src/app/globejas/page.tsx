"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, DoorOpen, HeartHandshake, MessageSquareLock, ShoppingBasket, XCircle } from "lucide-react";
import { TopBar } from "@/components/AppShell";
import { Footer } from "@/components/Footer";
import { tr } from "@/lib/i18n";

const GUARDIAN_CONSENT_VERSION = "2026-11-30";

/** Landing page of the link in the guardian's email. Calls the `guardian` Edge Function (service role). */
function Guardian() {
  const token = useSearchParams().get("t") ?? "";
  const [state, setState] = useState<"ask" | "busy" | "yes" | "no" | "error">("ask");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const answer = async (consent: boolean) => {
    setState("busy");
    try {
      const res = await fetch(`${url}/functions/v1/guardian`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: key ?? "", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ action: "confirm", token, consent, version: GUARDIAN_CONSENT_VERSION }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState(consent ? "yes" : "no");
    } catch {
      setState("error");
    }
  };

  if (!token || !url) return <p className="card mt-8 text-center">{tr("Nuoroda neteisinga. Atidarykite ją tiesiai iš laiško.")}</p>;
  if (state === "yes")
    return (
      <div className="card mt-8 text-center">
        <CheckCircle2 size={44} className="mx-auto text-brand" aria-hidden />
        <h1 className="mt-3 text-[26px] font-bold">{tr("Ačiū, sutikimas užregistruotas")}</h1>
        <p className="mt-2 text-muted">{tr("Kai jūsų vaikas sutiks kam nors padėti, gausite laišką. Sutikimą galite bet kada atšaukti per šią pačią laiško nuorodą arba parašę mums.")}</p>
      </div>
    );
  if (state === "no")
    return (
      <div className="card mt-8 text-center">
        <XCircle size={44} className="mx-auto text-muted" aria-hidden />
        <h1 className="mt-3 text-[26px] font-bold">{tr("Sutikimas nesuteiktas")}</h1>
        <p className="mt-2 text-muted">{tr("Jūsų vaikas negalės priimti prašymų. Jei paskyra nebus patvirtinta per 30 dienų, ji bus ištrinta.")}</p>
      </div>
    );
  return (
    <div className="card mt-8 p-6 md:p-8">
      <HeartHandshake size={40} className="text-brand" aria-hidden />
      <h1 className="mt-3 text-[28px] leading-tight font-bold">{tr("Jūsų vaikas nori padėti kaimynams")}</h1>
      <p className="mt-3 text-muted">
        {tr("„Pagalba šalia“ yra nemokama programėlė, kur kaimynai prašo nedidelės pagalbos. Jūsų vaikas užsiregistravo ir nurodė jūsų el. paštą. Be jūsų sutikimo jis negalės priimti prašymų.")}
      </p>
      <h2 className="mt-6 mb-3 text-[19px] font-bold">{tr("Jaunesniems nei 18 m. taikome griežtas taisykles:")}</h2>
      <ul className="grid gap-3">
        <li className="flex gap-3">
          <ShoppingBasket className="shrink-0 text-brand" aria-hidden />{" "}{tr("Tik paprasti darbai: nupirkti ir atnešti. Jokio remonto, automobilių ar darbo namuose.")}
        </li>
        <li className="flex gap-3">
          <DoorOpen className="shrink-0 text-brand" aria-hidden />{" "}{tr("Pagalba paliekama prie durų. Programėlė primena neiti į vidų ir pasakyti tėvams.")}
        </li>
        <li className="flex gap-3">
          <MessageSquareLock className="shrink-0 text-brand" aria-hidden />{" "}{tr("Pokalbyje tik iš anksto paruoštos žinutės, be laisvo teksto.")}
        </li>
      </ul>
      <p className="mt-5 text-[15px] text-muted">
        {tr("Kiekvieną kartą, kai vaikas sutiks padėti, gausite laišką. Daugiau:")}{" "}<Link href="/saugumas" className="font-semibold text-brand underline">{tr("saugumo patarimai")}</Link>,{" "}
        <Link href="/privatumas" className="font-semibold text-brand underline">{tr("Privatumo politika")}</Link>.
      </p>
      {state === "error" && (
        <p role="alert" className="mt-4 font-medium text-danger">
          {tr("Nepavyko. Gal nuoroda nebegalioja (galioja 72 val.)? Paprašykite vaiko atsiųsti naują laišką.")}
        </p>
      )}
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        <button className="btn-primary" disabled={state === "busy"} onClick={() => answer(true)}>
          {tr("Sutinku")}
        </button>
        <button className="btn-secondary" disabled={state === "busy"} onClick={() => answer(false)}>
          {tr("Nesutinku / atšaukiu")}
        </button>
      </div>
    </div>
  );
}

export default function GuardianPage() {
  return (
    <div className="min-h-dvh">
      <TopBar />
      <main className="mx-auto max-w-xl px-4">
        <Suspense>
          <Guardian />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
