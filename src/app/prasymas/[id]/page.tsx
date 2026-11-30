"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, DoorOpen, Hourglass, Navigation, PartyPopper, SearchX, UsersRound, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { AreaMap } from "@/components/AreaMap";
import { Chat } from "@/components/Chat";
import { ReportBlock } from "@/components/ReportBlock";
import { Sheet } from "@/components/Sheet";
import { Avatar, CategoryTag, Empty, Note, Spinner, StatusTag, UrgencyTag } from "@/components/ui";
import { asDemo } from "@/lib/api";
import { errorText } from "@/lib/constants";
import { agoLabel, firstName } from "@/lib/format";
import type { ChatMessage, RequestDetail } from "@/lib/types";

function Detail() {
  const { id } = useParams<{ id: string }>();
  const { api, me, toast } = useApp();
  const router = useRouter();
  const [req, setReq] = useState<RequestDetail | null | undefined>(undefined);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [freeText, setFreeText] = useState(false);
  const [sheet, setSheet] = useState<null | "thanks" | "cancel" | "release">(null);
  const [thanks, setThanks] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.requestDetail(id);
      setReq(r);
      if (r && r.status !== "open") {
        setMsgs(await api.messages(id));
        if (r.status === "accepted") setFreeText(await api.freeTextAllowed(id));
      } else setMsgs([]);
    } catch (e) {
      toast(errorText(e), "error");
      setReq(null);
    }
  }, [api, id, toast]);

  useEffect(() => {
    load();
    return api.subscribe(id, load);
  }, [api, id, load]);

  const act = async (fn: () => Promise<void>, msg: string, after?: () => void) => {
    setBusy(true);
    try {
      await fn();
      toast(msg);
      setSheet(null);
      after ? after() : load();
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  if (req === undefined) return <Spinner />;
  if (req === null)
    return (
      <Empty icon={SearchX} title="Prašymas nerastas">
        Gal jis jau atšauktas arba pagalbą perėmė kitas kaimynas.
        <div className="mt-5">
          <Link href="/padeti" className="btn-secondary">
            Grįžti
          </Link>
        </div>
      </Empty>
    );

  const isAuthor = req.role === "author";
  const isActiveHelper = req.role === "helper" && req.status === "accepted" && req.helperId === me?.id;
  const otherId = isAuthor ? req.helperId : req.authorId;
  const otherName = firstName((isAuthor ? req.helperName : req.authorName) ?? "Kaimynas");
  const demo = asDemo(api);
  const navUrl = req.exact ? `https://www.google.com/maps/dir/?api=1&destination=${req.exact.lat},${req.exact.lng}` : "";

  return (
    <div className="space-y-4">
      <button onClick={() => router.back()} className="-ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1.5 font-medium text-muted hover:text-ink">
        <ArrowLeft size={19} aria-hidden /> Atgal
      </button>

      <article className="card">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <StatusTag s={req.status} />
            <UrgencyTag u={req.urgency} />
            <CategoryTag c={req.category} />
          </div>
          {otherId && <ReportBlock userId={otherId} userName={otherName} requestId={req.id} onBlocked={() => router.replace("/mano")} />}
        </div>
        <p className="mt-3 text-[19px] leading-relaxed">{req.body}</p>
        <p className="mt-3 text-[14px] text-muted">
          {isAuthor ? "Jūsų prašymas" : `Prašo ${firstName(req.authorName)}`} · {agoLabel(req.createdAt)}
        </p>
      </article>

      {/* Author: waiting */}
      {isAuthor && req.status === "open" && (
        <div className="card">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
              <Hourglass size={24} aria-hidden />
            </span>
            <div>
              <p className="text-[18px] font-semibold">Ieškome kaimyno</p>
              <p className="text-muted">Prašymą mato žmonės iki {req.radius < 1000 ? `${req.radius} m` : `${req.radius / 1000} km`} atstumu. Pranešime, kai kas atsilieps.</p>
            </div>
          </div>
          {demo && (
            <button className="btn-secondary mt-4 w-full" onClick={() => demo.demoNeighborAccepts(req.id)}>
              Demo: parodyti, kaip atsilieps kaimynas
            </button>
          )}
        </div>
      )}

      {/* Helper or author: accepted */}
      {req.status === "accepted" && (
        <div className="card">
          <div className="flex items-center gap-3">
            <Avatar name={otherName} size={44} />
            <div>
              <p className="text-[18px] font-semibold">{isAuthor ? `${otherName} padeda jums` : `Jūs padedate · ${otherName}`}</p>
              <p className="text-[15px] text-muted">{isAuthor ? "Susirašykite žemiau, kada jums patogu." : "Ačiū, kad padedate!"}</p>
            </div>
          </div>
          {isActiveHelper && req.exact && (
            <div className="mt-4 space-y-3">
              <AreaMap center={req.exact} exact={req.exact} showMe={false} label="Tiksli vieta" />
              {req.addressNote && (
                <p className="rounded-2xl bg-surface-2 p-4">
                  <span className="block text-[14px] font-semibold text-muted">Adreso patikslinimas</span>
                  {req.addressNote}
                </p>
              )}
              <a href={navUrl} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
                <Navigation size={20} aria-hidden /> Rodyti kelią
              </a>
              {me?.isMinor ? (
                <Note icon={UsersRound} tone="urgent">
                  Pasakykite tėvams, kur einate. Į butą neikite: pagalbą palikite prie durų.
                </Note>
              ) : (
                <Note icon={DoorOpen}>Adresą matote tik jūs ir tik kol padedate. Niekam jo neperduokite.</Note>
              )}
            </div>
          )}
        </div>
      )}

      {req.status === "accepted" && (isAuthor || isActiveHelper) && (
        <Chat requestId={req.id} messages={msgs} canWrite freeText={freeText} otherName={otherName} />
      )}

      {req.status === "done" && (
        <div className="card text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
            <PartyPopper size={28} aria-hidden />
          </span>
          <p className="mt-3 text-[19px] font-bold">Pagalba suteikta!</p>
          {req.thanksNote && <p className="mt-3 rounded-2xl bg-surface-2 p-4 text-[17px] italic">„{req.thanksNote}“</p>}
        </div>
      )}
      {req.status === "cancelled" && <Note icon={XCircle}>Prašymas atšauktas.</Note>}

      {/* Actions */}
      <div className="grid gap-2.5">
        {isAuthor && req.status === "accepted" && (
          <button className="btn-primary w-full" onClick={() => setSheet("thanks")}>
            <CheckCircle2 size={20} aria-hidden /> Pagalba gauta, padėkoti
          </button>
        )}
        {isAuthor && (req.status === "open" || req.status === "accepted") && (
          <button className="btn-ghost w-full" onClick={() => setSheet("cancel")}>
            Atšaukti prašymą
          </button>
        )}
        {isActiveHelper && (
          <button className="btn-ghost w-full" onClick={() => setSheet("release")}>
            Atsisakau, negaliu padėti
          </button>
        )}
      </div>

      <Sheet open={sheet === "thanks"} onClose={() => setSheet(null)} title="Padėkoti kaimynui">
        <label htmlFor="thanks" className="label">
          Keli šilti žodžiai (nebūtina)
        </label>
        <textarea id="thanks" className="field min-h-24" maxLength={300} placeholder="Labai ačiū, kad taip greitai atėjote!" value={thanks} onChange={(e) => setThanks(e.target.value)} />
        <button className="btn-primary mt-4 w-full" disabled={busy} onClick={() => act(() => api.complete(req.id, thanks), "Ačiū! Prašymas pažymėtas kaip išspręstas.")}>
          <CheckCircle2 size={20} aria-hidden /> Pažymėti, kad išspręsta
        </button>
      </Sheet>
      <Sheet open={sheet === "cancel"} onClose={() => setSheet(null)} title="Atšaukti prašymą?">
        <p className="text-muted">Prašymas išnyks kaimynams.{req.status === "accepted" && ` ${otherName} gaus pranešimą.`}</p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.cancel(req.id), "Prašymas atšauktas.")}>
          Taip, atšaukti
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          Ne
        </button>
      </Sheet>
      <Sheet open={sheet === "release"} onClose={() => setSheet(null)} title="Negalite padėti?">
        <p className="text-muted">Nieko tokio. Prašymas vėl bus matomas kitiems kaimynams, o adreso nebematysite.</p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.release(req.id), "Prašymas grąžintas kitiems kaimynams.", () => router.replace("/padeti"))}>
          Atsisakau
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          Vis tiek padėsiu
        </button>
      </Sheet>
    </div>
  );
}

export default function RequestPage() {
  return (
    <AppShell>
      <Detail />
    </AppShell>
  );
}
