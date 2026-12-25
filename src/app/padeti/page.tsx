"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, DoorOpen, EyeOff, HandHeart, MailCheck, MapPin, Receipt, RefreshCw, Sprout, UsersRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { AreaMap } from "@/components/AreaMap";
import { VillageBanner } from "@/components/VillageBanner";
import { LocationGate } from "@/components/LocationGate";
import { ReportBlock } from "@/components/ReportBlock";
import { Translate } from "@/components/Translate";
import { Sheet } from "@/components/Sheet";
import { Avatar, CategoryTag, Note, PageTitle, Spinner, TransportTag, UrgencyTag } from "@/components/ui";
import { errorText } from "@/lib/constants";
import { agoLabel, distanceLabel, firstName, needsTransport } from "@/lib/format";
import { locationPreviouslyAllowed, useLocation } from "@/lib/useLocation";
import type { NearbyRequest, RequestAvatars } from "@/lib/types";
import { tr } from "@/lib/i18n";

function HelpList() {
  const { api, me, toast } = useApp();
  const router = useRouter();
  const { state: loc, ask } = useLocation();
  const [list, setList] = useState<NearbyRequest[] | null>(null);
  const [avatars, setAvatars] = useState<Record<string, RequestAvatars>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<NearbyRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const cards = useRef<Record<string, HTMLElement | null>>({});

  const at = loc.status === "ok" ? loc.at : null;
  const load = useCallback(async () => {
    if (!at) return;
    setList(null);
    try {
      const rows = await api.nearby(at);
      setList(rows);
      api.avatarsFor(rows.map((r) => r.id)).then(setAvatars, () => undefined);
    } catch (e) {
      setList([]);
      toast(errorText(e), "error");
    }
  }, [api, at, toast]);

  useEffect(() => {
    if (locationPreviouslyAllowed()) ask();
  }, [ask]);
  useEffect(() => {
    load();
  }, [load]);

  // Requests matching the user's skills first, within the server's urgency/distance order.
  const sorted = useMemo(() => {
    if (!list || !me?.skills.length) return list;
    const rank = { now: 0, today: 1, planned: 2, week: 3 } as const;
    return [...list].sort((a, b) => rank[a.urgency] - rank[b.urgency] || Number(!me.skills.includes(a.category)) - Number(!me.skills.includes(b.category)));
  }, [list, me]);

  const pick = (id: string) => {
    setSelected(id);
    cards.current[id]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const accept = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await api.accept(confirm.id);
      toast(tr("Ačiū! {authorName} gavo jūsų pasiūlymą. Pasikalbėkite pokalbyje.", { authorName: firstName(confirm.authorName) }));
      router.push(`/prasymas/${confirm.id}`);
    } catch (e) {
      toast(errorText(e), "error");
      setConfirm(null);
      load();
    } finally {
      setBusy(false);
    }
  };

  if (me?.isMinor && !me.guardianConfirmed)
    return (
      <>
        <PageTitle>{tr("Padėti kaimynams")}</PageTitle>
        <div className="card text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
            <MailCheck size={28} aria-hidden />
          </span>
          <p className="mt-4 text-[18px] font-semibold">{tr("Laukiame tėvų ar globėjo sutikimo")}</p>
          <p className="mt-2 text-muted">
            {tr("Išsiuntėme laišką į")}{" "}<b className="text-ink">{me.guardianEmail}</b>{tr(". Kai jie patvirtins, čia matysite, kam reikia pagalbos.")}
          </p>
          <button className="btn-ghost mt-4" onClick={() => router.push("/mano")}>
            {tr("Siųsti laišką dar kartą")}
          </button>
        </div>
      </>
    );

  return (
    <>
      <VillageBanner className="mb-4" />
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-[1.1] font-black tracking-tight text-poster-navy md:text-[34px]">{tr("Padėti kaimynams")}</h1>
          <p className="mt-1 text-[17px] font-bold text-poster-red">{tr("Kam šalia jūsų reikia rankos?")}</p>
        </div>
        {at && (
          <button onClick={load} className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface-2 hover:bg-line" aria-label={tr("Atnaujinti sąrašą")}>
            <RefreshCw size={22} aria-hidden />
          </button>
        )}
      </div>

      {me?.isMinor && (
        <div className="mb-4">
          <Note icon={UsersRound} tone="brand">
            {tr("Rodome tik paprastus darbus: nupirkti ir atnešti. Prieš eidami visada pasakykite tėvams.")}
          </Note>
        </div>
      )}

      {!at ? (
        <LocationGate state={loc} onAsk={ask} why={tr("Parodysime žmones, kuriems reikia pagalbos netoliese. Jūsų vietos niekam nerodome ir neišsaugome.")} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <div className="rounded-[27px] border-[3px] border-poster-yellow">
            <AreaMap
              center={at}
              areas={(sorted ?? []).map((r) => ({
                id: r.id,
                at: r.approx,
                urgent: r.urgency === "now",
                approxM: r.approxM,
                label: `${r.placeName ?? firstName(r.authorName)} · ${distanceLabel(r.approxDistance)}`,
              }))}
              selected={selected}
              onSelect={pick}
              label={tr("Žemėlapis su apytikslėmis prašymų vietomis")}
            />
            </div>
            <p className="mt-2 flex items-center gap-2 text-[14px] text-muted">
              <EyeOff size={15} aria-hidden />{" "}{tr("Ratai rodo apytikslę sritį (toliau – tik kaimą), ne tikslų adresą.")}
            </p>
          </div>

          <div>
            {!sorted ? (
              <Spinner label={tr("Ieškome šalia…")} />
            ) : !sorted.length ? (
              <div className="flex items-center gap-4 rounded-3xl bg-ok-soft p-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ok text-white">
                  <Sprout size={26} aria-hidden />
                </span>
                <div>
                  <p className="text-[18px] leading-snug font-bold">{tr("Šiuo metu šalia niekam nereikia pagalbos")}</p>
                  <p className="mt-0.5 text-[15px] text-muted">{tr("Puiku! Užsukite vėliau arba įjunkite pranešimus: Mano → Pranešimai.")}</p>
                </div>
              </div>
            ) : (
              <ul className="grid gap-3">
                {sorted.map((r) => (
                  <li key={r.id}>
                    <article
                      ref={(el) => {
                        cards.current[r.id] = el;
                      }}
                      onClick={() => setSelected(r.id)}
                      className={`card transition ${selected === r.id ? "border-brand ring-2 ring-brand/30" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-2">
                          <UrgencyTag u={r.urgency} date={r.neededOn} />
                          <CategoryTag c={r.category} />
                          {needsTransport(r.category, r.approxDistance) && <TransportTag />}
                        </div>
                        <ReportBlock userName={firstName(r.authorName)} requestId={r.id} />
                      </div>
                      <p className="mt-3 text-[20px] leading-snug font-bold">{r.body}</p>
                      <Translate text={r.body} />
                      {r.trip && (
                        <p className="mt-2 text-[17px]">
                          {tr("Į")}{" "}<b>{r.trip.city}</b>
                          {r.trip.area && ` · ${r.trip.area}`}
                          {r.trip.time && " " + tr("· būti iki {time}", { time: r.trip.time })}
                          {r.trip.returnTrip && " " + tr("· ir atgal")}
                        </p>
                      )}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={r.authorName} size={44} code={avatars[r.id]?.author} />
                          <div className="text-[14px] leading-tight">
                            <div className="text-[16px] font-semibold">
                              {firstName(r.authorName)}
                              {r.placeName && ` · ${r.placeName}`}
                              {r.onBehalf && <span className="font-normal text-muted">{" "}{tr("(už kitą žmogų)")}</span>}
                            </div>
                            <div className="flex items-center gap-2 text-muted">
                              <span className="inline-flex items-center gap-1">
                                <MapPin size={13} aria-hidden />
                                {distanceLabel(r.approxDistance)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock size={13} aria-hidden />
                                {agoLabel(r.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          className="btn-primary min-h-11 px-4 py-2 text-[16px]"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirm(r);
                          }}
                        >
                          <HandHeart size={19} aria-hidden />{" "}{tr("Galiu padėti")}
                        </button>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title={confirm ? tr("Ar padėsite? Prašo: {authorName}", { authorName: firstName(confirm.authorName) }) : ""}>
        {confirm && (
          <>
            <p className="rounded-2xl bg-surface-2 p-4 text-[17px]">{confirm.body}</p>
            <p className="mt-4 rounded-2xl border-2 border-wait-line bg-wait p-4 text-[17px]">
              {tr("{authorName} gaus jūsų pasiūlymą. Kol kalbatės, kiti šio prašymo nemato. Adresą pamatysite, kai {authorName} jus patvirtins.", { authorName: firstName(confirm.authorName) })}
            </p>
            <h3 className="mt-5 mb-2 font-semibold">{tr("Prieš eidami:")}</h3>
            <ul className="grid gap-2.5">
              {me?.isMinor ? (
                <>
                  <Tip icon={UsersRound}>{tr("Pasakykite tėvams, kur einate ir kam padedate.")}</Tip>
                  <Tip icon={DoorOpen}>{tr("Į butą neikite. Pagalbą palikite prie durų arba perduokite laiptinėje.")}</Tip>
                  <Tip icon={Receipt}>{tr("Už pirkinius atsiskaitoma pagal čekį. Savų pinigų neskolinkite.")}</Tip>
                </>
              ) : (
                <>
                  <Tip icon={DoorOpen}>{tr("Susitikite prie durų ar viešoje vietoje.")}</Tip>
                  <Tip icon={Receipt}>{tr("Už pirkinius atsiskaitoma pagal čekį. Pasilikite jį.")}</Tip>
                  <Tip icon={EyeOff}>{tr("Adresą matysite tik jūs ir tik kol padedate. Niekam jo neperduokite.")}</Tip>
                </>
              )}
            </ul>
            <button className="btn-primary mt-6 w-full" onClick={accept} disabled={busy}>
              <HandHeart size={20} aria-hidden /> {busy ? tr("Palaukite…") : tr("Pasiūlyti pagalbą")}
            </button>
            <button className="btn-ghost mt-2 w-full" onClick={() => setConfirm(null)}>
              {tr("Ne dabar")}
            </button>
          </>
        )}
      </Sheet>
    </>
  );
}

function Tip({ icon: Icon, children }: { icon: typeof DoorOpen; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
        <Icon size={18} aria-hidden />
      </span>
      <span className="pt-1.5">{children}</span>
    </li>
  );
}

export default function HelpPage() {
  return (
    <AppShell wide back={{ href: "/namai", label: tr("Pradžia") }}>
      <HelpList />
    </AppShell>
  );
}
