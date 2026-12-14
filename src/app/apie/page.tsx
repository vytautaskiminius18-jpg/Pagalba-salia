"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { GIFT_AMOUNTS, GIFT_MONTHLY_MAX } from "@/lib/constants";

/**
 * About the app + a quiet, voluntary one-off gift. Never a subscription, never asked for elsewhere
 * (not after help, not in notifications). The payment page is external (NEXT_PUBLIC_GIFT_URL, e.g. a
 * Paysera or Stripe payment link of the operator's legal entity); without it the button stays disabled.
 */
const GIFT_URL = process.env.NEXT_PUBLIC_GIFT_URL ?? "";

function About() {
  const [amount, setAmount] = useState(3);
  const href = GIFT_URL ? GIFT_URL.replace("{amount}", String(amount)) : "";
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-[30px] font-bold">Apie programėlę</h1>
      <p className="text-[19px] leading-relaxed">„Pagalba šalia“ yra nemokama ir tokia liks. Iš pagalbos čia niekas neuždirba.</p>
      <p className="text-[19px] leading-relaxed text-muted">
        Serveriai ir žemėlapiai kainuoja kelias dešimtis eurų per mėnesį. Jei norite padėkoti, galite padovanoti – net ir 1 eurą.
      </p>

      <fieldset className="mt-2">
        <legend className="sr-only">Dovanos suma</legend>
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
        Tai vienkartinė dovana, ne prenumerata. Daugiausia {GIFT_MONTHLY_MAX} € per mėnesį. Dovanoti nebūtina – programėle naudositės lygiai taip pat.
      </p>

      <div className="mt-auto pt-6">
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="btn-primary btn-big w-full">
            <Heart size={22} aria-hidden /> Padovanoti {amount} €
          </a>
        ) : (
          <>
            <button type="button" disabled className="btn-primary btn-big w-full">
              <Heart size={22} aria-hidden /> Padovanoti {amount} €
            </button>
            <p className="mt-2 text-center text-[15px] text-muted">Dovanoti bus galima netrukus.</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <AppShell back={{ href: "/mano", label: "Atgal" }}>
      <About />
    </AppShell>
  );
}
