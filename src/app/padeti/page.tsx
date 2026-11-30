"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, DoorOpen, EyeOff, HandHeart, MailCheck, MapPin, Receipt, RefreshCw, Sprout, UsersRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { AreaMap } from "@/components/AreaMap";
import { LocationGate } from "@/components/LocationGate";
import { ReportBlock } from "@/components/ReportBlock";
import { Sheet } from "@/components/Sheet";
import { Avatar, CategoryTag, Empty, Note, PageTitle, Spinner, UrgencyTag } from "@/components/ui";
import { errorText } from "@/lib/constants";
import { agoLabel, distanceLabel, firstName } from "@/lib/format";
import { locationPreviouslyAllowed, useLocation } from "@/lib/useLocation";
import type { NearbyRequest } from "@/lib/types";

function HelpList() {
  const { api, me, toast } = useApp();
  const router = useRouter();
  const { state: loc, ask } = useLocation();
  const [list, setList] = useState<NearbyRequest[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<NearbyRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const cards = useRef<Record<string, HTMLElement | null>>({});

  const at = loc.status === "ok" ? loc.at : null;
  const load = useCallback(async () => {
    if (!at) return;
    setList(null);
    try {
      setList(await api.nearby(at));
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
    const rank = { now: 0, today: 1, week: 2 } as const;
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
      toast(`Ačiū! ${firstName(confirm.authorName)} gavo žinią, kad einate padėti.`);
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
        <PageTitle>Galiu padėti</PageTitle>
        <div className="card text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
            <MailCheck size={28} aria-hidden />
          </span>
          <p className="mt-4 text-[18px] font-semibold">Laukiame tėvų ar globėjo sutikimo</p>
          <p className="mt-2 text-muted">
            Išsiuntėme laišką į <b className="text-ink">{me.guardianEmail}</b>. Kai jie patvirtins, čia matysite, kam reikia pagalbos.
          </p>
          <button className="btn-ghost mt-4" onClick={() => router.push("/mano")}>
            Siųsti laišką dar kartą
          </button>
        </div>
      </>
    );

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageTitle sub="Žmonės netoliese, kuriems reikia rankos.">Kam reikia pagalbos šalia</PageTitle>
        {at && (
          <button onClick={load} className="btn-ghost min-h-11 shrink-0 px-3" aria-label="Atnaujinti sąrašą">
            <RefreshCw size={20} aria-hidden /> <span className="hidden sm:inline">Atnaujinti</span>
          </button>
        )}
      </div>

      {me?.isMinor && (
        <div className="mb-4">
          <Note icon={UsersRound} tone="brand">
            Rodome tik paprastus darbus: nupirkti ir atnešti. Prieš eidami visada pasakykite tėvams.
          </Note>
        </div>
      )}

      {!at ? (
        <LocationGate state={loc} onAsk={ask} why="Parodysime žmones, kuriems reikia pagalbos netoliese. Jūsų vietos niekam nerodome ir neišsaugome." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <AreaMap
              center={at}
              areas={(sorted ?? []).map((r) => ({ id: r.id, at: r.approx, urgent: r.urgency === "now" }))}
              selected={selected}
              onSelect={pick}
              label="Žemėlapis su apytikslėmis prašymų vietomis"
            />
            <p className="mt-2 flex items-center gap-2 text-[14px] text-muted">
              <EyeOff size={15} aria-hidden /> Spalvoti ratai rodo apytikslę sritį, ne tikslų adresą.
            </p>
          </div>

          <div>
            {!sorted ? (
              <Spinner label="Ieškome šalia…" />
            ) : !sorted.length ? (
              <Empty icon={Sprout} title="Šiuo metu šalia niekam nereikia pagalbos">
                Puiku! Užsukite vėliau arba įjunkite pranešimus skiltyje „Mano“.
              </Empty>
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
                          <UrgencyTag u={r.urgency} />
                          <CategoryTag c={r.category} />
                        </div>
                        <ReportBlock userName={firstName(r.authorName)} requestId={r.id} />
                      </div>
                      <p className="mt-3 text-[17px] leading-relaxed">{r.body}</p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={r.authorName} size={36} />
                          <div className="text-[14px] leading-tight">
                            <div className="font-semibold">{firstName(r.authorName)}</div>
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
                          <HandHeart size={19} aria-hidden /> Galiu padėti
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

      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title={confirm ? `Ar padėsite? Prašo: ${firstName(confirm.authorName)}` : ""}>
        {confirm && (
          <>
            <p className="rounded-2xl bg-surface-2 p-4 text-[17px]">{confirm.body}</p>
            <h3 className="mt-5 mb-2 font-semibold">Prieš eidami:</h3>
            <ul className="grid gap-2.5">
              {me?.isMinor ? (
                <>
                  <Tip icon={UsersRound}>Pasakykite tėvams, kur einate ir kam padedate.</Tip>
                  <Tip icon={DoorOpen}>Į butą neikite. Pagalbą palikite prie durų arba perduokite laiptinėje.</Tip>
                  <Tip icon={Receipt}>Už pirkinius atsiskaitoma pagal čekį. Savų pinigų neskolinkite.</Tip>
                </>
              ) : (
                <>
                  <Tip icon={DoorOpen}>Susitikite prie durų ar viešoje vietoje.</Tip>
                  <Tip icon={Receipt}>Už pirkinius atsiskaitoma pagal čekį. Pasilikite jį.</Tip>
                  <Tip icon={EyeOff}>Adresą matysite tik jūs ir tik kol padedate.</Tip>
                </>
              )}
            </ul>
            <button className="btn-primary mt-6 w-full" onClick={accept} disabled={busy}>
              <HandHeart size={20} aria-hidden /> {busy ? "Palaukite…" : "Taip, padedu"}
            </button>
            <button className="btn-ghost mt-2 w-full" onClick={() => setConfirm(null)}>
              Ne dabar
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
    <AppShell wide>
      <HelpList />
    </AppShell>
  );
}
