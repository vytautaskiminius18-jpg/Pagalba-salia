"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EyeOff, Lock, Phone, Send, UsersRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { AreaMap } from "@/components/AreaMap";
import { LocationGate } from "@/components/LocationGate";
import { CategoryIcon } from "@/components/icons";
import { Note, PageTitle } from "@/components/ui";
import { CATEGORIES, CATEGORY_ORDER, RADII, URGENCY, URGENCY_ORDER, errorText } from "@/lib/constants";
import { locationPreviouslyAllowed, useLocation } from "@/lib/useLocation";
import type { Category, Radius, Urgency } from "@/lib/types";

const PLACEHOLDER: Record<Category, string> = {
  shop: "Pvz., susirgau, reikėtų duonos, pieno ir obuolių. Pinigus atiduosiu.",
  carry: "Pvz., reikia užnešti 2 maišus pirkinių į 4 aukštą.",
  car: "Pvz., nusėdo akumuliatorius, reikia kabelių užvesti automobilį.",
  fix: "Pvz., suplyšo suknelė per siūlę, gal kas galėtų susiūti?",
  other: "Trumpai parašykite, kas nutiko ir ko reikia.",
};

function NeedForm() {
  const { api, me, toast } = useApp();
  const router = useRouter();
  const { state: loc, ask } = useLocation();
  const [cat, setCat] = useState<Category>("shop");
  const [urg, setUrg] = useState<Urgency>("today");
  const [radius, setRadius] = useState<Radius>(1000);
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (locationPreviouslyAllowed()) ask();
  }, [ask]);

  if (me?.isMinor)
    return (
      <>
        <PageTitle>Man reikia pagalbos</PageTitle>
        <div className="card text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
            <UsersRound size={28} aria-hidden />
          </span>
          <p className="mt-4 text-[18px] font-semibold">Jaunesni nei 18 metų prašymų skelbti negali.</p>
          <p className="mt-2 text-muted">Jei jums ar šeimai reikia pagalbos, paprašykite tėvų ar globėjo. Jie gali paskelbti prašymą.</p>
          <Link href="/padeti" className="btn-primary mt-5">
            Noriu padėti kitiems
          </Link>
        </div>
      </>
    );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    if (body.trim().length < 5) return setErr("Parašykite bent kelis žodžius, ko reikia.");
    const at = loc.status === "ok" ? loc.at : await ask();
    if (!at) return setErr("Reikia jūsų vietos, kad kaimynai matytų prašymą.");
    setBusy(true);
    try {
      const id = await api.createRequest({ category: cat, urgency: urg, body: body.trim(), radius, location: at, addressNote: note.trim() || undefined });
      toast("Prašymas paskelbtas. Pranešime, kai kas nors atsilieps.");
      router.push(`/prasymas/${id}`);
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageTitle sub="Kaimynai netoliese pamatys jūsų prašymą.">Kuo galime padėti?</PageTitle>

      <section className="card space-y-6">
        <fieldset>
          <legend className="label">Kas nutiko?</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {CATEGORY_ORDER.map((c) => (
              <button
                type="button"
                key={c}
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
                className={`flex min-h-[76px] flex-col items-start justify-center gap-1 rounded-2xl border-[1.5px] px-4 py-3 text-left transition ${
                  cat === c ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/50"
                }`}
              >
                <CategoryIcon c={c} size={22} className={cat === c ? "text-brand" : "text-muted"} />
                <span className="text-[15px] leading-tight font-semibold">{CATEGORIES[c].label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="body" className="label">
            Ko reikia?
          </label>
          <textarea
            id="body"
            className="field min-h-28 resize-y"
            maxLength={500}
            placeholder={PLACEHOLDER[cat]}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <p className="hint mt-1.5 flex justify-between gap-3">
            <span>Nerašykite adreso ir telefono čia: šį tekstą mato visi netoliese.</span>
            <span className="shrink-0">{body.length}/500</span>
          </p>
        </div>

        <fieldset>
          <legend className="label">Kada?</legend>
          <div className="flex flex-wrap gap-2.5">
            {URGENCY_ORDER.map((u) => (
              <button type="button" key={u} aria-pressed={urg === u} className="chip" onClick={() => setUrg(u)}>
                {URGENCY[u]}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="card mt-4 space-y-4">
        <fieldset>
          <legend className="label">Kaip toli ieškoti?</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {RADII.map((r) => (
              <button
                type="button"
                key={r.value}
                aria-pressed={radius === r.value}
                onClick={() => setRadius(r.value)}
                className={`rounded-2xl border-[1.5px] px-3 py-3 text-center transition ${
                  radius === r.value ? "border-brand bg-brand text-on-brand" : "border-line bg-surface hover:border-brand/50"
                }`}
              >
                <span className="block text-[18px] font-bold">{r.label}</span>
              </button>
            ))}
          </div>
          <p className="hint mt-2">{RADII.find((r) => r.value === radius)?.hint}. Smulkiai problemai užtenka mažos srities.</p>
        </fieldset>
        {loc.status === "ok" ? (
          <AreaMap center={loc.at} previewRadius={radius} label="Sritis, kurią pasieks prašymas" />
        ) : (
          <LocationGate state={loc} onAsk={ask} why="Prašymą parodysime tik žmonėms jūsų pasirinktu atstumu. Kiti matys tik apytikslę sritį, ne jūsų adresą." />
        )}
        <Note icon={EyeOff} tone="brand">
          Kaimynai matys tik apytikslę ~300 m sritį. Tikslią vietą pamatys tik tas, kuris sutiks padėti.
        </Note>
      </section>

      <section className="card mt-4">
        <label htmlFor="note" className="label flex items-center gap-2">
          <Lock size={17} className="text-brand" aria-hidden /> Adreso patikslinimas (nebūtina)
        </label>
        <input
          id="note"
          className="field"
          maxLength={300}
          placeholder="Pvz., 3 laiptinė, 2 aukštas, durų kodas 1234"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <p className="hint mt-1.5">Bus parodyta tik žmogui, kuris sutiks padėti.</p>
      </section>

      {err && (
        <p role="alert" className="mt-4 font-medium text-danger">
          {err}
        </p>
      )}
      <button className="btn-primary mt-5 w-full text-[18px]" disabled={busy}>
        <Send size={20} aria-hidden /> {busy ? "Skelbiame…" : "Paprašyti pagalbos"}
      </button>
      <p className="mt-4 flex items-center justify-center gap-2 text-center text-[14px] text-muted">
        <Phone size={15} aria-hidden /> Jei gresia pavojus gyvybei, skambinkite 112.
      </p>
    </form>
  );
}

export default function NeedPage() {
  return (
    <AppShell>
      <NeedForm />
    </AppShell>
  );
}
