"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, EyeOff, Info, Lock, Mic, MicOff, Send, UsersRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { AreaMap } from "@/components/AreaMap";
import { LocationGate } from "@/components/LocationGate";
import { PlacePicker } from "@/components/PlacePicker";
import { CategoryIcon } from "@/components/icons";
import { Note } from "@/components/ui";
import { CATEGORIES, CATEGORY_ORDER, RADII, TRIP_RADIUS, URGENCY, URGENCY_ORDER, errorText } from "@/lib/constants";
import { dayLabel, radiusLabel, ymdPlus } from "@/lib/format";
import { locationPreviouslyAllowed, useLocation } from "@/lib/useLocation";
import type { Category, LatLng, Radius, Urgency } from "@/lib/types";
import { LOCALE, currentLang, tr } from "@/lib/i18n";

const PLACEHOLDER: Record<Category, string> = {
  shop: "Pvz., susirgau, reikėtų duonos, pieno ir obuolių. Pinigus atiduosiu.",
  pharmacy: "Pvz., reikia atsiimti vaistus vaistinėje, receptas elektroninis.",
  ride: "Pvz., reikia nuvežti į miestą ir parvežti atgal.",
  carry: "Pvz., reikia užnešti 2 maišus pirkinių į 4 aukštą.",
  car: "Pvz., nusėdo akumuliatorius, reikia kabelių užvesti automobilį.",
  fix: "Pvz., suplyšo suknelė per siūlę, gal kas galėtų susiūti?",
  other: "Trumpai parašykite, kas nutiko ir ko reikia.",
};

type Step = "what" | "trip" | "when";

/** Browser speech recognition (Chrome/Android, Safari): dictate instead of typing. */
type Recognition = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
function speechCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function Choice({ on, onClick, children, className = "" }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-14 rounded-2xl text-[18px] font-bold transition ${on ? "border-[3px] border-brand bg-brand-soft text-brand" : "border-2 border-line bg-surface hover:border-brand/50"} ${className}`}
    >
      {children}
    </button>
  );
}

function NeedForm() {
  const { api, me, toast } = useApp();
  const router = useRouter();
  const { state: loc, ask } = useLocation();
  const [step, setStep] = useState<Step>("what");
  const [forOther, setForOther] = useState(false);
  const [place, setPlace] = useState<LatLng | null>(null); // the other person's home, marked on the map
  const [cat, setCat] = useState<Category>("shop");
  const [body, setBody] = useState("");
  const [city, setCity] = useState("");
  const [time, setTime] = useState("");
  const [area, setArea] = useState("");
  const [dest, setDest] = useState("");
  const [back, setBack] = useState(false);
  const [urg, setUrg] = useState<Urgency>("today");
  const [date, setDate] = useState(ymdPlus(7));
  const [lead, setLead] = useState(3);
  const [radius, setRadius] = useState<Radius>(1000);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const canDictate = !!speechCtor();
  const isTrip = cat === "ride";
  const total = isTrip ? 3 : 2;
  const num = step === "what" ? 1 : step === "trip" ? 2 : total;

  useEffect(() => {
    if (locationPreviouslyAllowed()) ask();
  }, [ask]);
  useEffect(() => () => rec.current?.stop(), []);

  if (me?.isMinor)
    return (
      <div className="card text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
          <UsersRound size={28} aria-hidden />
        </span>
        <p className="mt-4 text-[19px] font-bold">{tr("Jaunesni nei 18 metų prašymų skelbti negali.")}</p>
        <p className="mt-2 text-muted">{tr("Jei jums ar šeimai reikia pagalbos, paprašykite tėvų ar globėjo. Jie gali paskelbti prašymą.")}</p>
        <Link href="/padeti" className="btn-primary mt-5">
          {tr("Noriu padėti kitiems")}
        </Link>
      </div>
    );

  const dictate = () => {
    const C = speechCtor();
    if (!C) return;
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new C();
    r.lang = LOCALE[currentLang()];
    r.interimResults = false;
    r.continuous = false;
    const before = body.trim();
    r.onresult = (e) => {
      const text = Array.from(e.results).map((x) => x[0]?.transcript ?? "").join(" ").trim();
      if (text) setBody((before ? before + " " : "") + text.charAt(0).toUpperCase() + text.slice(1));
    };
    r.onend = () => setListening(false);
    r.onerror = () => {
      setListening(false);
      toast(tr("Nepavyko išgirsti. Pabandykite dar kartą arba parašykite."), "error");
    };
    rec.current = r;
    setListening(true);
    r.start();
  };

  const next = () => {
    setErr("");
    if (step === "what") {
      if (body.trim().length < 5) return setErr(tr("Parašykite bent kelis žodžius, ko reikia."));
      setStep(isTrip ? "trip" : "when");
      if (isTrip) setUrg("planned");
    } else if (step === "trip") {
      if (city.trim().length < 2) return setErr(tr("Įrašykite, į kurį miestą reikia nuvežti."));
      if (time && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(time)) return setErr(tr("Patikrinkite laiką (pvz., 10:00)."));
      setStep("when");
    }
    window.scrollTo({ top: 0 });
  };
  const prev = () => {
    setErr("");
    setStep(step === "when" && isTrip ? "trip" : "what");
    window.scrollTo({ top: 0 });
  };

  const submit = async () => {
    setErr("");
    if (urg === "planned" && (!date || date < ymdPlus(0) || date > ymdPlus(90))) return setErr(tr("Pasirinkite datą nuo šiandien iki 3 mėnesių."));
    if (forOther && !place) return setErr(tr("Pažymėkite žemėlapyje, kur to žmogaus namai."));
    const at = forOther ? place : loc.status === "ok" ? loc.at : await ask();
    if (!at) return setErr(tr("Reikia jūsų vietos, kad kaimynai matytų prašymą."));
    setBusy(true);
    try {
      const id = await api.createRequest({
        category: cat,
        urgency: urg,
        body: body.trim(),
        radius: isTrip ? TRIP_RADIUS : radius,
        location: at,
        addressNote: note.trim() || undefined,
        onBehalf: forOther,
        neededOn: urg === "planned" ? date : null,
        publishLeadDays: urg === "planned" ? lead : 0,
        trip: isTrip ? { city: city.trim(), area: area.trim() || null, time: time || null, returnTrip: back, destAddress: dest.trim() || null } : null,
      });
      toast(urg === "planned" && lead > 0 ? tr("Prašymas suplanuotas.") : tr("Prašymas paskelbtas. Pranešime, kai kas nors atsilieps."));
      router.push(`/prasymas/${id}`);
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  };

  const planned = urg === "planned";
  const publishDay = planned ? (lead === 0 ? null : ymdPlus(-lead, new Date(date + "T12:00:00"))) : null;

  return (
    <div className="flex flex-1 flex-col">
      <p className="mb-1 text-right text-[17px] font-bold text-muted">
        {tr("{num} iš {total}", { num, total })}
      </p>

      {step === "what" && (
        <div className="space-y-5">
          <h1 className="text-[30px] leading-tight font-bold">{tr("Ko jums reikia?")}</h1>
          <div role="group" aria-label={tr("Kam reikia pagalbos")} className="grid grid-cols-2 overflow-hidden rounded-2xl border-2 border-ink">
            {[
              [false, tr("Man")],
              [true, tr("Kitam žmogui")],
            ].map(([v, t]) => (
              <button key={String(v)} type="button" aria-pressed={forOther === v} onClick={() => setForOther(v as boolean)} className={`min-h-13 text-[18px] font-bold ${forOther === v ? "bg-ink text-bg" : "bg-surface text-ink"}`}>
                {t as string}
              </button>
            ))}
          </div>
          {forOther && <Note icon={Info}>{tr("Parašykite, kam reikia pagalbos (pvz., „mano močiutei“). Adresas – to žmogaus.")}</Note>}

          <fieldset>
            <legend className="sr-only">{tr("Kas nutiko?")}</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {CATEGORY_ORDER.map((c, i) => (
                <button
                  type="button"
                  key={c}
                  aria-pressed={cat === c}
                  onClick={() => setCat(c)}
                  className={`flex min-h-16 items-center gap-3 rounded-2xl px-4 text-left text-[19px] font-bold transition ${
                    cat === c ? "border-[3px] border-brand bg-brand-soft text-brand" : "border-2 border-line bg-surface hover:border-brand/50"
                  } ${i === CATEGORY_ORDER.length - 1 && CATEGORY_ORDER.length % 2 ? "col-span-2" : ""}`}
                >
                  <CategoryIcon c={c} size={26} />
                  {tr(CATEGORIES[c].label)}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="body" className="label text-[18px]">
              {tr("Parašykite arba pasakykite")}
            </label>
            <div className="relative">
              <textarea
                id="body"
                className={`field min-h-32 resize-y text-[19px] ${canDictate ? "pr-20" : ""}`}
                maxLength={500}
                placeholder={tr(PLACEHOLDER[cat])}
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              {canDictate && (
                <button
                  type="button"
                  onClick={dictate}
                  aria-label={listening ? tr("Baigti diktuoti") : tr("Pasakyti balsu")}
                  aria-pressed={listening}
                  className={`absolute top-2.5 right-2.5 grid h-14 w-14 place-items-center rounded-full text-on-brand ${listening ? "animate-pulse bg-urgent" : "bg-brand"}`}
                >
                  {listening ? <MicOff size={26} aria-hidden /> : <Mic size={26} aria-hidden />}
                </button>
              )}
            </div>
            <p className="hint mt-1.5 flex justify-between gap-3">
              <span>{listening ? tr("Klausomės… Kalbėkite.") : tr("Nerašykite čia adreso ir telefono: šį tekstą mato visi netoliese.")}</span>
              <span className="shrink-0">{body.length}/500</span>
            </p>
          </div>
        </div>
      )}

      {step === "trip" && (
        <div className="space-y-5">
          <h1 className="text-[30px] leading-tight font-bold">{tr("Kur nuvežti?")}</h1>
          <div className="grid grid-cols-[1.6fr_1fr] gap-3">
            <div>
              <label htmlFor="city" className="label text-[18px]">
                {tr("Miestas")}
              </label>
              <input id="city" className="field text-[19px]" maxLength={60} placeholder={tr("Pvz., Šiauliai")} value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div>
              <label htmlFor="time" className="label text-[18px]">
                {tr("Būti iki")}
              </label>
              <input id="time" type="time" className="field text-[19px]" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor="area" className="label text-[18px]">
              {tr("Kuri miesto dalis?")}
            </label>
            <input id="area" className="field text-[19px]" maxLength={60} placeholder={tr("Pvz., Centras, ligoninės rajonas")} value={area} onChange={(e) => setArea(e.target.value)} />
            <p className="hint mt-1.5">{tr("Vairuotojai matys miestą ir jo dalį, kad žinotų, ar jiems pakeliui.")}</p>
          </div>
          <div>
            <label htmlFor="dest" className="label flex items-center gap-2 text-[18px]">
              {tr("Tikslus adresas")}{" "}<span className="font-normal text-muted">{tr("(nebūtina)")}</span>
            </label>
            <input id="dest" className="field text-[19px]" maxLength={200} placeholder={tr("Gatvė ir namo numeris")} value={dest} onChange={(e) => setDest(e.target.value)} />
            <p className="hint mt-1.5 flex items-center gap-1.5">
              <Lock size={15} aria-hidden />{" "}{tr("Matys tik jūsų patvirtintas vairuotojas")}
            </p>
          </div>
          <label className="flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 text-[19px] font-bold">
            <input type="checkbox" checked={back} onChange={(e) => setBack(e.target.checked)} className="h-6 w-6 accent-[var(--brand)]" />
            {tr("Reikės ir parvežti atgal")}
          </label>
          <Note icon={Info}>{tr("Priežasties, kodėl važiuojate, nurodyti nebūtina.")}</Note>
        </div>
      )}

      {step === "when" && (
        <div className="space-y-6">
          <h1 className="text-[30px] leading-tight font-bold">{planned ? tr("Kurią dieną reikia?") : tr("Kada ir kaip toli?")}</h1>
          <section className="space-y-2.5">
            <h2 className="text-[19px] font-bold">{tr("Kada reikia?")}</h2>
            <div className="grid grid-cols-3 gap-2">
              {URGENCY_ORDER.map((u) => (
                <Choice key={u} on={urg === u} onClick={() => setUrg(u)} className={u === "now" && urg === u ? "!border-urgent !bg-urgent-soft !text-urgent" : ""}>
                  {u === "planned" ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={19} aria-hidden /> {tr(URGENCY[u])}
                    </span>
                  ) : (
                    tr(URGENCY[u])
                  )}
                </Choice>
              ))}
            </div>
            {urg === "now" && (
              <p className="text-[16px] text-muted">
                {tr("Jei gresia pavojus gyvybei –")}{" "}
                <a href="tel:112" className="font-bold text-danger underline">
                  {tr("skambinkite 112")}
                </a>
                .
              </p>
            )}
          </section>

          {planned && (
            <section className="space-y-3">
              <label htmlFor="date" className="block text-[19px] font-bold">
                {tr("Data")}
              </label>
              <input id="date" type="date" className="field text-[20px] font-bold" min={ymdPlus(0)} max={ymdPlus(90)} value={date} onChange={(e) => setDate(e.target.value)} />
              <h2 className="pt-2 text-[19px] font-bold">{tr("Kada paskelbti prašymą?")}</h2>
              <div className="grid grid-cols-3 gap-2">
                {[
                  [3, tr("Prieš 3 d.")],
                  [2, tr("Prieš 2 d.")],
                  [0, tr("Dabar")],
                ].map(([v, t]) => (
                  <Choice key={v} on={lead === v} onClick={() => setLead(v as number)}>
                    {t}
                  </Choice>
                ))}
              </div>
              <p className="text-[16px] text-muted">
                {publishDay && publishDay > ymdPlus(0) ? tr("Prašymas atsiras {publishDay} ryte. Kaimynams apie jį pranešime tada.", { publishDay: dayLabel(publishDay) }) : tr("Prašymas bus paskelbtas iš karto.")}
                {isTrip && " " + tr("Kelionės prašymą matys žmonės iki 10 km.")}
              </p>
            </section>
          )}

          {!isTrip && (
            <section className="space-y-2.5">
              <h2 className="text-[19px] font-bold">{tr("Kaip toli ieškoti?")}</h2>
              <div className="grid grid-cols-3 gap-2">
                {RADII.map((r) => (
                  <Choice key={r.value} on={radius === r.value} onClick={() => setRadius(r.value)}>
                    {radiusLabel(r.value)}
                  </Choice>
                ))}
              </div>
              <p className="text-[16px] text-muted">{tr("Jei niekas neatsilieps, pasiūlysime ieškoti toliau.")}</p>
            </section>
          )}

          {forOther ? (
            <>
              <PlacePicker
                value={place}
                onChange={(at) => {
                  setPlace(at);
                  setErr("");
                }}
                radius={isTrip ? TRIP_RADIUS : radius}
                onHere={async () => {
                  const at = await ask();
                  if (at) setPlace(at);
                  else setErr(tr("Nepavyko nustatyti vietos. Bandykite lauke arba prie lango."));
                }}
              />
              <Note icon={Info}>{tr("Prieš skelbdami paklauskite to žmogaus, ar jis sutinka.")}</Note>
            </>
          ) : loc.status === "ok" ? (
            <AreaMap center={loc.at} previewRadius={isTrip ? TRIP_RADIUS : radius} label={tr("Sritis, kurią pasieks prašymas")} />
          ) : (
            <LocationGate state={loc} onAsk={ask} why={tr("Prašymą parodysime tik žmonėms jūsų pasirinktu atstumu. Kiti matys tik apytikslę sritį, ne jūsų adresą.")} />
          )}
          <Note icon={EyeOff} tone="brand">
            {tr("Kaimynai matys tik apytikslę sritį. Tikslią vietą pamatys tik tas, kurį patvirtinsite.")}
          </Note>

          <div>
            <label htmlFor="note" className="label text-[18px]">
              {tr("Pastaba padėjėjui")}{" "}<span className="font-normal text-muted">{tr("(nebūtina)")}</span>
            </label>
            <input id="note" className="field text-[19px]" maxLength={300} placeholder={forOther ? tr("Pvz., Beržų g. 5, vardas Ona") : tr("Pvz., 2 aukštas, skambinkite į duris")} value={note} onChange={(e) => setNote(e.target.value)} />
            <p className="hint mt-1.5 flex items-center gap-1.5">
              <Lock size={15} aria-hidden />{" "}{tr("Matys tik jūsų patvirtintas padėjėjas")}
            </p>
          </div>
        </div>
      )}

      {err && (
        <p role="alert" className="mt-4 text-[17px] font-bold text-danger">
          {err}
        </p>
      )}
      <div className="mt-auto space-y-2 pt-6">
        {step === "when" ? (
          <button type="button" className="btn-primary btn-big w-full" disabled={busy} onClick={submit}>
            <Send size={22} aria-hidden /> {busy ? tr("Skelbiame…") : planned && lead > 0 ? tr("Suplanuoti prašymą") : tr("Paskelbti prašymą")}
          </button>
        ) : (
          <button type="button" className="btn-primary btn-big w-full" onClick={next}>
            {tr("Toliau")}{" "}<ChevronRight size={24} aria-hidden />
          </button>
        )}
        {step !== "what" && (
          <button type="button" className="btn-ghost w-full text-[18px]" onClick={prev}>
            <ChevronLeft size={20} aria-hidden />{" "}{tr("Ankstesnis žingsnis")}
          </button>
        )}
      </div>
    </div>
  );
}

export default function NeedPage() {
  return (
    <AppShell back={{ href: "/namai", label: tr("Pradžia") }}>
      <NeedForm />
    </AppShell>
  );
}
