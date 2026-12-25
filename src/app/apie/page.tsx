"use client";

import { useState } from "react";
import { Check, Copy, Heart, Landmark } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { GIFT_AMOUNTS, GIFT_MONTHLY_MAX } from "@/lib/constants";
import { tr } from "@/lib/i18n";

/**
 * About the app + a quiet, voluntary one-off gift. Never a subscription, never asked for elsewhere
 * (not after help, not in notifications). The payment page is external (NEXT_PUBLIC_GIFT_URL, e.g. a
 * Paysera, PayPal.me or Stripe payment link; "{amount}" in it is replaced with the chosen sum).
 * A plain bank transfer can be offered too: NEXT_PUBLIC_GIFT_NAME (recipient) and NEXT_PUBLIC_GIFT_IBAN.
 * The owner sets these in Vercel; account numbers never live in the code.
 */
const GIFT_URL = process.env.NEXT_PUBLIC_GIFT_URL ?? "";
const GIFT_NAME = process.env.NEXT_PUBLIC_GIFT_NAME ?? "";
const GIFT_IBAN = process.env.NEXT_PUBLIC_GIFT_IBAN ?? "";
const GIFT_PURPOSE = "Parama programėlei Pagalba šalia";

function CopyRow({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
      <div className="min-w-0">
        <p className="text-[14px] text-muted">{label}</p>
        <p className="text-[18px] font-bold break-words">{value}</p>
      </div>
      <button
        type="button"
        className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface-2 hover:bg-line"
        aria-label={tr("Kopijuoti: {label}", { label })}
        onClick={() => navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
      >
        {done ? <Check size={20} aria-hidden /> : <Copy size={20} aria-hidden />}
      </button>
    </div>
  );
}

function About() {
  const [amount, setAmount] = useState(3);
  const href = GIFT_URL ? GIFT_URL.replace("{amount}", String(amount)) : "";
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-[30px] leading-[1.1] font-black tracking-tight text-poster-navy">{tr("Prisidėkite prie programėlės")}</h1>
        <p className="mt-1 text-[17px] font-bold text-poster-red">{tr("Parama programėlės kūrėjui")}</p>
      </div>
      <p className="text-[19px] leading-relaxed">{tr("„Pagalba šalia“ yra nemokama ir tokia liks. Iš pagalbos čia niekas neuždirba.")}</p>
      <p className="text-[19px] leading-relaxed text-muted">
        {tr("Serveriai, žemėlapiai ir laiškai kainuoja, o programėlę norisi nuolat tobulinti. Jei norite prisidėti prie jos išlaikymo ir tobulinimo, galite paremti – net ir 1 euru.")}
      </p>

      <fieldset className="mt-2">
        <legend className="sr-only">{tr("Dovanos suma")}</legend>
        <div className="grid grid-cols-4 gap-2">
          {GIFT_AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={amount === a}
              onClick={() => setAmount(a)}
              className={`min-h-14 rounded-2xl border-2 text-[21px] font-bold ${amount === a ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface"}`}
            >
              {a} €
            </button>
          ))}
        </div>
      </fieldset>
      <p className="text-[16px] text-muted">
        {tr("Tai vienkartinė parama, ne prenumerata. Daugiausia {GIFT_MONTHLY_MAX} € per mėnesį. Remti nebūtina – programėle naudositės lygiai taip pat.", { GIFT_MONTHLY_MAX })}
      </p>

      <div className="mt-auto pt-6">
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="btn-primary btn-big w-full">
            <Heart size={22} aria-hidden />{" "}{tr("Paremti {amount} €", { amount })}
          </a>
        ) : !GIFT_IBAN ? (
          <>
            <button type="button" disabled className="btn-primary btn-big w-full">
              <Heart size={22} aria-hidden />{" "}{tr("Paremti {amount} €", { amount })}
            </button>
            <p className="mt-2 text-center text-[15px] text-muted">{tr("Paremti bus galima netrukus.")}</p>
          </>
        ) : null}
        {GIFT_IBAN && (
          <section className={`card ${href ? "mt-4" : ""}`} aria-labelledby="bank">
            <h2 id="bank" className="mb-1 flex items-center gap-2 text-[20px] font-bold">
              <Landmark size={22} aria-hidden />{" "}{tr("Bankiniu pavedimu")}
            </h2>
            {GIFT_NAME && <CopyRow label={tr("Gavėjas")} value={GIFT_NAME} />}
            <CopyRow label={tr("Sąskaitos numeris")} value={GIFT_IBAN} />
            <CopyRow label={tr("Suma")} value={`${amount} €`} />
            <CopyRow label={tr("Paskirtis")} value={GIFT_PURPOSE} />
          </section>
        )}
      </div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <AppShell back={{ href: "/mano", label: tr("Atgal") }}>
      <About />
    </AppShell>
  );
}
