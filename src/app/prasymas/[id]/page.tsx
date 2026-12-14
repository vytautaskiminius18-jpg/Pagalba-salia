"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { BellOff, CalendarClock, CheckCircle2, Clock, DoorOpen, Heart, Hourglass, Lock, Navigation, PartyPopper, SearchX, UsersRound, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { AreaMap } from "@/components/AreaMap";
import { Chat } from "@/components/Chat";
import { ReportBlock } from "@/components/ReportBlock";
import { Sheet } from "@/components/Sheet";
import { Avatar, CategoryTag, Empty, Note, Spinner, StatusTag, TransportTag, UrgencyTag } from "@/components/ui";
import { asDemo } from "@/lib/api";
import { EXPAND_AFTER_MIN, EXPAND_STEPS, errorText } from "@/lib/constants";
import { agoLabel, firstName, radiusLabel, whenLabel } from "@/lib/format";
import { playChime } from "@/lib/sound";
import type { ChatMessage, Radius, RequestDetail } from "@/lib/types";

const WITH_HELPER = ["offered", "accepted", "delivered"];

function Detail() {
  const { id } = useParams<{ id: string }>();
  const { api, me, toast } = useApp();
  const router = useRouter();
  const [req, setReq] = useState<RequestDetail | null | undefined>(undefined);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [freeText, setFreeText] = useState(false);
  const [sheet, setSheet] = useState<null | "thanks" | "cancel" | "release" | "decline">(null);
  const [thanks, setThanks] = useState("");
  const [busy, setBusy] = useState(false);
  const [noExpand, setNoExpand] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const seen = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await api.requestDetail(id);
      setReq(r);
      if (r && WITH_HELPER.concat("done").includes(r.status)) {
        const m = await api.messages(id);
        // a soft chime when the other person writes while the app is open
        if (seen.current !== null && m.length > seen.current && m[m.length - 1].senderId !== me?.id) playChime();
        seen.current = m.length;
        setMsgs(m);
        if (WITH_HELPER.includes(r.status)) setFreeText(await api.freeTextAllowed(id));
      } else setMsgs([]);
    } catch (e) {
      toast(errorText(e), "error");
      setReq(null);
    }
  }, [api, id, toast, me?.id]);

  useEffect(() => {
    load();
    const off = api.subscribe(id, load);
    const t = setInterval(() => setNowTs(Date.now()), 30000);
    return () => {
      off();
      clearInterval(t);
    };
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
          <Link href="/namai" className="btn-secondary">
            Į pradžią
          </Link>
        </div>
      </Empty>
    );

  const isAuthor = req.role === "author";
  const isHelper = !isAuthor && req.helperId === me?.id;
  const st = req.status;
  const otherId = isAuthor ? req.helperId : req.authorId;
  const otherName = firstName((isAuthor ? req.helperName : req.authorName) ?? "Kaimynas");
  const helper = firstName(req.helperName ?? "Kaimynas");
  const author = firstName(req.authorName);
  const demo = asDemo(api);
  const navUrl = req.exact ? `https://www.google.com/maps/dir/?api=1&destination=${req.exact.lat},${req.exact.lng}` : "";
  const nextRadius = EXPAND_STEPS.find((r) => r > req.radius) as Radius | undefined;
  const waitedMin = (nowTs - new Date(req.createdAt).getTime()) / 60000;
  const showExpand = isAuthor && st === "open" && req.published && !!nextRadius && req.category !== "ride" && !noExpand && (waitedMin >= EXPAND_AFTER_MIN || !!demo);
  const canChat = WITH_HELPER.includes(st) && (isAuthor || isHelper);

  return (
    <div className="space-y-4">
      <article className="card">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <StatusTag s={st} />
            <UrgencyTag u={req.urgency} date={req.neededOn} />
            <CategoryTag c={req.category} />
            {req.category === "ride" && <TransportTag />}
          </div>
          {otherId && <ReportBlock userId={otherId} userName={otherName} requestId={req.id} onBlocked={() => router.replace("/namai")} />}
        </div>
        <h1 className="mt-3 text-[24px] leading-snug font-bold">{req.body}</h1>
        {req.trip && (
          <p className="mt-2 text-[18px]">
            Į <b>{req.trip.city}</b>
            {req.trip.area && ` · ${req.trip.area}`}
            {req.trip.time && ` · būti iki ${req.trip.time}`}
            {req.trip.returnTrip && " · ir atgal"}
          </p>
        )}
        <p className="mt-2 text-[16px] text-muted">
          {isAuthor ? (req.onBehalf ? "Jūsų prašymas už kitą žmogų" : "Jūsų prašymas") : `Prašo ${author}`} · {agoLabel(req.createdAt)}
        </p>
      </article>

      {/* ---------- AUTHOR ---------- */}
      {isAuthor && st === "open" && !req.published && (
        <div className="card flex items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
            <CalendarClock size={24} aria-hidden />
          </span>
          <div>
            <p className="text-[19px] font-bold">Prašymas suplanuotas</p>
            <p className="text-muted">Kaimynai jį pamatys {whenLabel(req.publishAt)}. Tada jiems ir pranešime.</p>
          </div>
        </div>
      )}

      {isAuthor && st === "open" && req.published && !showExpand && (
        <div className="card">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
              <Hourglass size={24} aria-hidden />
            </span>
            <div>
              <p className="text-[19px] font-bold">Ieškome kaimyno</p>
              <p className="text-muted">Prašymą mato žmonės iki {radiusLabel(req.radius)} atstumu. Pranešime, kai kas atsilieps.</p>
            </div>
          </div>
        </div>
      )}

      {showExpand && nextRadius && (
        <section className="card space-y-4">
          <h2 className="text-[24px] leading-tight font-bold">
            {waitedMin >= EXPAND_AFTER_MIN ? `Per ${EXPAND_AFTER_MIN} min. niekas šalia neatsiliepė.` : "Niekas dar neatsiliepė."} Ieškoti iki {radiusLabel(nextRadius)}?
          </h2>
          <ul className="grid gap-2 text-[18px]">
            <li className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 shrink-0 text-ok" aria-hidden /> Prašymą pamatys daugiau žmonių
            </li>
            {nextRadius > 2000 && (
              <li className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 shrink-0 text-ok" aria-hidden /> Kiti matys tik jūsų kaimą ar vietovę, ne namus
              </li>
            )}
            <li className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 shrink-0 text-ok" aria-hidden /> Adresą, kaip ir anksčiau, pamatys tik jūsų patvirtintas padėjėjas
            </li>
          </ul>
          <button className="btn-primary btn-big w-full" disabled={busy} onClick={() => act(() => api.expandRadius(req.id, nextRadius), `Dabar ieškome iki ${radiusLabel(nextRadius)}.`)}>
            Taip, ieškoti iki {radiusLabel(nextRadius)}
          </button>
          <button className="btn-secondary w-full" onClick={() => setNoExpand(true)}>
            Ne, palaukti dar
          </button>
        </section>
      )}

      {demo && isAuthor && st === "open" && req.published && (
        <button className="btn-ghost w-full" onClick={() => demo.demoNeighborAccepts(req.id)}>
          Demo: kaimynas pasisiūlo padėti
        </button>
      )}

      {isAuthor && st === "offered" && (
        <section className="space-y-4">
          <h2 className="text-[26px] font-bold">{helper} siūlosi padėti</h2>
          <div className="flex items-center gap-4 rounded-3xl border-2 border-line bg-surface p-4">
            <Avatar name={req.helperName ?? "K"} size={56} />
            <div>
              <p className="text-[20px] font-bold">{helper}</p>
              <p className="text-[16px] text-muted">{req.helperHelpedCount ? `Kaimynams padėjo ${req.helperHelpedCount} k.` : "Dar niekam nepadėjo per programėlę"}</p>
            </div>
          </div>
        </section>
      )}

      {isAuthor && st === "accepted" && (
        <div className="card flex items-center gap-3">
          <Avatar name={req.helperName ?? "K"} size={48} />
          <div>
            <p className="text-[19px] font-bold">{helper} padeda jums</p>
            <p className="text-[16px] text-muted">{helper} jau mato jūsų adresą. Susirašykite, kada jums patogu.</p>
          </div>
        </div>
      )}

      {isAuthor && st === "accepted" && req.checkAskedAt && (
        <section className="rounded-3xl border-2 border-wait-line bg-wait p-5">
          <h2 className="text-[22px] font-bold">Ar {helper} atėjo?</h2>
          <div className="mt-4 grid gap-2.5">
            <button className="btn-ok w-full" onClick={() => setSheet("thanks")}>
              Taip, pagalbą gavau
            </button>
            <button className="btn-secondary w-full" onClick={() => setSheet("decline")}>
              Ne, ieškoti kito
            </button>
          </div>
        </section>
      )}

      {isAuthor && st === "delivered" && (
        <section className="card space-y-4 text-center">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-ok-soft text-ok">
            <Heart size={40} aria-hidden />
          </span>
          <h2 className="text-[30px] leading-tight font-bold">Ar gavote pagalbą?</h2>
          <p className="text-[19px] text-muted">{helper} pažymėjo, kad jau padėjo.</p>
          <p className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4 text-left text-[17px]">
            <BellOff className="mt-0.5 shrink-0" aria-hidden /> Patvirtinus prašymas užsidarys ir nebegausite apie jį pranešimų.
          </p>
          <button className="btn-ok btn-big w-full" onClick={() => setSheet("thanks")}>
            <CheckCircle2 size={24} aria-hidden /> Taip, pagalbą gavau
          </button>
          <button className="btn-secondary w-full" onClick={() => setSheet("decline")}>
            Ne, ieškoti kito padėjėjo
          </button>
          <p className="text-[15px] text-muted">Jei neatsakysite, prašymas užsidarys savaime po 24 val.</p>
        </section>
      )}

      {/* ---------- HELPER ---------- */}
      {isHelper && st === "offered" && (
        <section className="flex gap-3 rounded-3xl border-2 border-wait-line bg-wait p-4">
          <Clock size={26} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="text-[19px] font-bold">Laukiama, kol {author} patvirtins</p>
            <p className="text-[17px]">Adresą pamatysite, kai {author} patvirtins. Kol kalbatės, kiti šio prašymo nemato.</p>
            {demo && req.authorId.startsWith("n") && (
              <button className="btn-secondary mt-3 w-full" onClick={() => demo.demoAuthorConfirms(req.id)}>
                Demo: {author} patvirtina
              </button>
            )}
          </div>
        </section>
      )}

      {isHelper && (st === "accepted" || st === "delivered") && (
        <section className="space-y-3 rounded-3xl bg-brand-soft p-5">
          <h2 className="text-[22px] font-bold">{st === "accepted" ? `${author} patvirtino jūsų pagalbą` : `Ačiū! Laukiame, kol ${author} patvirtins`}</h2>
          {req.exact && (
            <>
              <AreaMap center={req.exact} exact={req.exact} showMe={false} label="Tiksli vieta" />
              <p className="text-[15px] font-bold text-brand">Adresas (matote tik jūs)</p>
              {req.addressNote && <p className="text-[19px] font-bold">{req.addressNote}</p>}
              {req.destAddress && (
                <p className="text-[18px]">
                  Kelionės tikslas: <b>{req.destAddress}</b>
                </p>
              )}
              <a href={navUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full bg-surface">
                <Navigation size={20} aria-hidden /> Rodyti kelią
              </a>
            </>
          )}
          {me?.isMinor ? (
            <Note icon={UsersRound} tone="urgent">
              Pasakykite tėvams, kur einate. Į butą neikite: pagalbą palikite prie durų.
            </Note>
          ) : (
            <Note icon={DoorOpen}>Adresą matote tik jūs ir tik kol padedate. Niekam jo neperduokite.</Note>
          )}
        </section>
      )}

      {canChat && <Chat requestId={req.id} messages={msgs} canWrite freeText={freeText} otherName={otherName} />}

      {isAuthor && st === "offered" && (
        <section className="space-y-2.5">
          <p className="flex items-start gap-2.5 text-[17px] text-muted">
            <Lock size={20} className="mt-0.5 shrink-0" aria-hidden /> Patvirtinus {helper} pamatys jūsų adresą. Jei abejojate – nepatvirtinkite.
          </p>
          <button className="btn-ok btn-big w-full" disabled={busy} onClick={() => act(() => api.confirmHelper(req.id), `${helper} dabar mato jūsų adresą.`)}>
            <CheckCircle2 size={24} aria-hidden /> Patvirtinti pagalbą
          </button>
          <button className="btn-secondary w-full" onClick={() => setSheet("decline")}>
            Atsisakyti, ieškoti kito
          </button>
        </section>
      )}

      {st === "done" && (
        <div className="card text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ok-soft text-ok">
            <PartyPopper size={28} aria-hidden />
          </span>
          <p className="mt-3 text-[21px] font-bold">Pagalba suteikta!</p>
          {req.thanksNote && <p className="mt-3 rounded-2xl bg-surface-2 p-4 text-[18px] italic">„{req.thanksNote}“</p>}
        </div>
      )}
      {st === "cancelled" && <Note icon={XCircle}>Prašymas atšauktas.</Note>}

      {/* Actions */}
      <div className="grid gap-2.5">
        {isAuthor && st === "accepted" && !req.checkAskedAt && (
          <button className="btn-ok w-full" onClick={() => setSheet("thanks")}>
            <CheckCircle2 size={20} aria-hidden /> Pagalba gauta, padėkoti
          </button>
        )}
        {isAuthor && st === "accepted" && demo && req.helperId?.startsWith("n") && (
          <button className="btn-ghost w-full" onClick={() => demo.demoNeighborDelivers(req.id)}>
            Demo: {helper} pažymi, kad padėjo
          </button>
        )}
        {isHelper && st === "accepted" && (
          <button className="btn-ok btn-big w-full" disabled={busy} onClick={() => act(() => api.markDelivered(req.id), `Ačiū! Paklausėme ${author}, ar pagalba gauta.`)}>
            <CheckCircle2 size={24} aria-hidden /> Pagalba suteikta
          </button>
        )}
        {isHelper && st === "offered" && (
          <button className="btn-ghost w-full" onClick={() => setSheet("release")}>
            Atšaukti pasiūlymą padėti
          </button>
        )}
        {isHelper && st === "accepted" && (
          <button className="btn-ghost w-full" onClick={() => setSheet("release")}>
            Negaliu padėti – grąžinti prašymą kitiems
          </button>
        )}
        {isAuthor && ["open", "offered", "accepted", "delivered"].includes(st) && (
          <button className="btn-ghost w-full" onClick={() => setSheet("cancel")}>
            Atšaukti prašymą
          </button>
        )}
      </div>

      <Sheet open={sheet === "thanks"} onClose={() => setSheet(null)} title={`Padėkoti: ${helper}`}>
        <label htmlFor="thanks" className="label">
          Keli šilti žodžiai (nebūtina)
        </label>
        <textarea id="thanks" className="field min-h-24" maxLength={300} placeholder="Labai ačiū, kad taip greitai atėjote!" value={thanks} onChange={(e) => setThanks(e.target.value)} />
        <button className="btn-ok mt-4 w-full" disabled={busy} onClick={() => act(() => api.complete(req.id, thanks), "Ačiū! Prašymas uždarytas.")}>
          <CheckCircle2 size={20} aria-hidden /> Pagalbą gavau
        </button>
      </Sheet>
      <Sheet open={sheet === "decline"} onClose={() => setSheet(null)} title="Ieškoti kito padėjėjo?">
        <p className="text-muted">
          {helper} nebematys jūsų prašymo{st !== "offered" && " ir adreso"}. Prašymas vėl bus matomas kitiems kaimynams.
        </p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.declineHelper(req.id), "Ieškome kito kaimyno.")}>
          Taip, ieškoti kito
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          Ne
        </button>
      </Sheet>
      <Sheet open={sheet === "cancel"} onClose={() => setSheet(null)} title="Atšaukti prašymą?">
        <p className="text-muted">Prašymas išnyks kaimynams.{req.helperId && ` ${helper} gaus pranešimą.`}</p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.cancel(req.id), "Prašymas atšauktas.")}>
          Taip, atšaukti
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          Ne
        </button>
      </Sheet>
      <Sheet open={sheet === "release"} onClose={() => setSheet(null)} title={st === "offered" ? "Atšaukti pasiūlymą?" : "Negalite padėti?"}>
        <p className="text-muted">Nieko tokio. Prašymas vėl bus matomas kitiems kaimynams{st === "accepted" && ", o adreso nebematysite"}.</p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.release(req.id), "Prašymas grąžintas kitiems kaimynams.", () => router.replace("/padeti"))}>
          {st === "offered" ? "Atšaukti pasiūlymą" : "Grąžinti prašymą"}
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
    <AppShell back={{ href: "/namai", label: "Pradžia" }}>
      <Detail />
    </AppShell>
  );
}
