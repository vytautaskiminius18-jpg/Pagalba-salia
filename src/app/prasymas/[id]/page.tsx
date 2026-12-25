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
import { Translate } from "@/components/Translate";
import { Sheet } from "@/components/Sheet";
import { Avatar, CategoryTag, Empty, Note, Spinner, StatusTag, TransportTag, UrgencyTag } from "@/components/ui";
import { asDemo } from "@/lib/api";
import { EXPAND_AFTER_MIN, EXPAND_STEPS, errorText } from "@/lib/constants";
import { agoLabel, firstName, radiusLabel, whenLabel } from "@/lib/format";
import { playChime } from "@/lib/sound";
import type { ChatMessage, Radius, RequestAvatars, RequestDetail } from "@/lib/types";
import { tr } from "@/lib/i18n";

const WITH_HELPER = ["offered", "accepted", "delivered"];

function Detail() {
  const { id } = useParams<{ id: string }>();
  const { api, me, toast } = useApp();
  const router = useRouter();
  const [req, setReq] = useState<RequestDetail | null | undefined>(undefined);
  const [avatars, setAvatars] = useState<RequestAvatars | null>(null);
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
      if (r) api.avatarsFor([id]).then((a) => setAvatars(a[id] ?? null), () => undefined);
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
      <Empty icon={SearchX} title={tr("Prašymas nerastas")}>
        {tr("Gal jis jau atšauktas arba pagalbą perėmė kitas kaimynas.")}
        <div className="mt-5">
          <Link href="/namai" className="btn-secondary">
            {tr("Į pradžią")}
          </Link>
        </div>
      </Empty>
    );

  const isAuthor = req.role === "author";
  const isHelper = !isAuthor && req.helperId === me?.id;
  const st = req.status;
  const otherId = isAuthor ? req.helperId : req.authorId;
  const otherName = firstName((isAuthor ? req.helperName : req.authorName) ?? tr("Kaimynas"));
  const helper = firstName(req.helperName ?? tr("Kaimynas"));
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
        {!isAuthor && <Translate text={req.body} />}
        {req.trip && (
          <p className="mt-2 text-[18px]">
            {tr("Į")}{" "}<b>{req.trip.city}</b>
            {req.trip.area && ` · ${req.trip.area}`}
            {req.trip.time && " " + tr("· būti iki {time}", { time: req.trip.time })}
            {req.trip.returnTrip && " " + tr("· ir atgal")}
          </p>
        )}
        <p className="mt-2 text-[16px] text-muted">
          {isAuthor ? (req.onBehalf ? tr("Jūsų prašymas už kitą žmogų") : tr("Jūsų prašymas")) : tr("Prašo {author}", { author })} · {agoLabel(req.createdAt)}
        </p>
      </article>

      {/* ---------- AUTHOR ---------- */}
      {isAuthor && st === "open" && !req.published && (
        <div className="card flex items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
            <CalendarClock size={24} aria-hidden />
          </span>
          <div>
            <p className="text-[19px] font-bold">{tr("Prašymas suplanuotas")}</p>
            <p className="text-muted">{tr("Kaimynai jį pamatys {publishAt}. Tada jiems ir pranešime.", { publishAt: whenLabel(req.publishAt) })}</p>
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
              <p className="text-[19px] font-bold">{tr("Ieškome kaimyno")}</p>
              <p className="text-muted">{tr("Prašymą mato žmonės iki {radius} atstumu. Pranešime, kai kas atsilieps.", { radius: radiusLabel(req.radius) })}</p>
            </div>
          </div>
        </div>
      )}

      {showExpand && nextRadius && (
        <section className="card space-y-4">
          <h2 className="text-[24px] leading-tight font-bold">
            {waitedMin >= EXPAND_AFTER_MIN ? tr("Per {EXPAND_AFTER_MIN} min. niekas šalia neatsiliepė.", { EXPAND_AFTER_MIN }) : tr("Niekas dar neatsiliepė.")}{" "}{tr("Ieškoti iki {nextRadius}?", { nextRadius: radiusLabel(nextRadius) })}
          </h2>
          <ul className="grid gap-2 text-[18px]">
            <li className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 shrink-0 text-ok" aria-hidden />{" "}{tr("Prašymą pamatys daugiau žmonių")}
            </li>
            {nextRadius > 2000 && (
              <li className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 shrink-0 text-ok" aria-hidden />{" "}{tr("Kiti matys tik jūsų kaimą ar vietovę, ne namus")}
              </li>
            )}
            <li className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 shrink-0 text-ok" aria-hidden />{" "}{tr("Adresą, kaip ir anksčiau, pamatys tik jūsų patvirtintas padėjėjas")}
            </li>
          </ul>
          <button className="btn-primary btn-big w-full" disabled={busy} onClick={() => act(() => api.expandRadius(req.id, nextRadius), tr("Dabar ieškome iki {nextRadius}.", { nextRadius: radiusLabel(nextRadius) }))}>
            {tr("Taip, ieškoti iki {nextRadius}", { nextRadius: radiusLabel(nextRadius) })}
          </button>
          <button className="btn-secondary w-full" onClick={() => setNoExpand(true)}>
            {tr("Ne, palaukti dar")}
          </button>
        </section>
      )}

      {demo && isAuthor && st === "open" && req.published && (
        <button className="btn-ghost w-full" onClick={() => demo.demoNeighborAccepts(req.id)}>
          {tr("Demo: kaimynas pasisiūlo padėti")}
        </button>
      )}

      {isAuthor && st === "offered" && (
        <section className="space-y-4">
          <h2 className="text-[26px] font-bold">{tr("{helper} siūlosi padėti", { helper })}</h2>
          <div className="flex items-center gap-4 rounded-3xl border-2 border-line bg-surface p-4">
            <Avatar name={req.helperName ?? "K"} size={64} code={avatars?.helper} />
            <div>
              <p className="text-[20px] font-bold">{helper}</p>
              <p className="text-[16px] text-muted">{req.helperHelpedCount ? tr("Kaimynams padėjo {helperHelpedCount} k.", { helperHelpedCount: req.helperHelpedCount }) : tr("Dar niekam nepadėjo per programėlę")}</p>
            </div>
          </div>
        </section>
      )}

      {isAuthor && st === "accepted" && (
        <div className="card flex items-center gap-3">
          <Avatar name={req.helperName ?? "K"} size={56} code={avatars?.helper} />
          <div>
            <p className="text-[19px] font-bold">{tr("{helper} padeda jums", { helper })}</p>
            <p className="text-[16px] text-muted">{tr("{helper} jau mato jūsų adresą. Susirašykite, kada jums patogu.", { helper })}</p>
          </div>
        </div>
      )}

      {isAuthor && st === "accepted" && req.checkAskedAt && (
        <section className="rounded-3xl border-2 border-wait-line bg-wait p-5">
          <h2 className="text-[22px] font-bold">{tr("Ar {helper} atėjo?", { helper })}</h2>
          <div className="mt-4 grid gap-2.5">
            <button className="btn-ok w-full" onClick={() => setSheet("thanks")}>
              {tr("Taip, pagalbą gavau")}
            </button>
            <button className="btn-secondary w-full" onClick={() => setSheet("decline")}>
              {tr("Ne, ieškoti kito")}
            </button>
          </div>
        </section>
      )}

      {isAuthor && st === "delivered" && (
        <section className="card space-y-4 text-center">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-ok-soft text-ok">
            <Heart size={40} aria-hidden />
          </span>
          <h2 className="text-[30px] leading-tight font-bold">{tr("Ar gavote pagalbą?")}</h2>
          <p className="text-[19px] text-muted">{tr("{helper} pažymėjo, kad jau padėjo.", { helper })}</p>
          <p className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4 text-left text-[17px]">
            <BellOff className="mt-0.5 shrink-0" aria-hidden />{" "}{tr("Patvirtinus prašymas užsidarys ir nebegausite apie jį pranešimų.")}
          </p>
          <button className="btn-ok btn-big w-full" onClick={() => setSheet("thanks")}>
            <CheckCircle2 size={24} aria-hidden />{" "}{tr("Taip, pagalbą gavau")}
          </button>
          <button className="btn-secondary w-full" onClick={() => setSheet("decline")}>
            {tr("Ne, ieškoti kito padėjėjo")}
          </button>
          <p className="text-[15px] text-muted">{tr("Jei neatsakysite, prašymas užsidarys savaime po 24 val.")}</p>
        </section>
      )}

      {/* ---------- HELPER ---------- */}
      {isHelper && st === "offered" && (
        <section className="flex gap-3 rounded-3xl border-2 border-wait-line bg-wait p-4">
          <Clock size={26} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="text-[19px] font-bold">{tr("Laukiama, kol {author} patvirtins", { author })}</p>
            <p className="text-[17px]">{tr("Adresą pamatysite, kai {author} patvirtins. Kol kalbatės, kiti šio prašymo nemato.", { author })}</p>
            {demo && req.authorId.startsWith("n") && (
              <button className="btn-secondary mt-3 w-full" onClick={() => demo.demoAuthorConfirms(req.id)}>
                {tr("Demo: {author} patvirtina", { author })}
              </button>
            )}
          </div>
        </section>
      )}

      {isHelper && (st === "accepted" || st === "delivered") && (
        <section className="space-y-3 rounded-3xl bg-brand-soft p-5">
          <h2 className="text-[22px] font-bold">{st === "accepted" ? tr("{author} patvirtino jūsų pagalbą", { author }) : tr("Ačiū! Laukiame, kol {author} patvirtins", { author })}</h2>
          {req.exact && (
            <>
              <AreaMap center={req.exact} exact={req.exact} showMe={false} label={tr("Tiksli vieta")} />
              <p className="text-[15px] font-bold text-brand">{tr("Adresas (matote tik jūs)")}</p>
              {req.addressNote && <p className="text-[19px] font-bold">{req.addressNote}</p>}
              {req.destAddress && (
                <p className="text-[18px]">
                  {tr("Kelionės tikslas:")}{" "}<b>{req.destAddress}</b>
                </p>
              )}
              <a href={navUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full bg-surface">
                <Navigation size={20} aria-hidden />{" "}{tr("Rodyti kelią")}
              </a>
            </>
          )}
          {me?.isMinor ? (
            <Note icon={UsersRound} tone="urgent">
              {tr("Pasakykite tėvams, kur einate. Į butą neikite: pagalbą palikite prie durų.")}
            </Note>
          ) : (
            <Note icon={DoorOpen}>{tr("Adresą matote tik jūs ir tik kol padedate. Niekam jo neperduokite.")}</Note>
          )}
        </section>
      )}

      {canChat && <Chat requestId={req.id} messages={msgs} canWrite freeText={freeText} otherName={otherName} otherAvatar={isAuthor ? avatars?.helper : avatars?.author} />}

      {isAuthor && st === "offered" && (
        <section className="space-y-2.5">
          <p className="flex items-start gap-2.5 text-[17px] text-muted">
            <Lock size={20} className="mt-0.5 shrink-0" aria-hidden />{" "}{tr("Patvirtinus {helper} pamatys jūsų adresą. Jei abejojate – nepatvirtinkite.", { helper })}
          </p>
          <button className="btn-ok btn-big w-full" disabled={busy} onClick={() => act(() => api.confirmHelper(req.id), tr("{helper} dabar mato jūsų adresą.", { helper }))}>
            <CheckCircle2 size={24} aria-hidden />{" "}{tr("Patvirtinti pagalbą")}
          </button>
          <button className="btn-secondary w-full" onClick={() => setSheet("decline")}>
            {tr("Atsisakyti, ieškoti kito")}
          </button>
        </section>
      )}

      {st === "done" && (
        <div className="card text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ok-soft text-ok">
            <PartyPopper size={28} aria-hidden />
          </span>
          <p className="mt-3 text-[21px] font-bold">{tr("Pagalba suteikta!")}</p>
          {req.thanksNote && <p className="mt-3 rounded-2xl bg-surface-2 p-4 text-[18px] italic">„{req.thanksNote}“</p>}
        </div>
      )}
      {st === "cancelled" && <Note icon={XCircle}>{tr("Prašymas atšauktas.")}</Note>}

      {/* Actions */}
      <div className="grid gap-2.5">
        {isAuthor && st === "accepted" && !req.checkAskedAt && (
          <button className="btn-ok w-full" onClick={() => setSheet("thanks")}>
            <CheckCircle2 size={20} aria-hidden />{" "}{tr("Pagalba gauta, padėkoti")}
          </button>
        )}
        {isAuthor && st === "accepted" && demo && req.helperId?.startsWith("n") && (
          <button className="btn-ghost w-full" onClick={() => demo.demoNeighborDelivers(req.id)}>
            {tr("Demo: {helper} pažymi, kad padėjo", { helper })}
          </button>
        )}
        {isHelper && st === "accepted" && (
          <button className="btn-ok btn-big w-full" disabled={busy} onClick={() => act(() => api.markDelivered(req.id), tr("Ačiū! Paklausėme {author}, ar pagalba gauta.", { author }))}>
            <CheckCircle2 size={24} aria-hidden />{" "}{tr("Pagalba suteikta")}
          </button>
        )}
        {isHelper && st === "offered" && (
          <button className="btn-ghost w-full" onClick={() => setSheet("release")}>
            {tr("Atšaukti pasiūlymą padėti")}
          </button>
        )}
        {isHelper && st === "accepted" && (
          <button className="btn-ghost w-full" onClick={() => setSheet("release")}>
            {tr("Negaliu padėti – grąžinti prašymą kitiems")}
          </button>
        )}
        {isAuthor && ["open", "offered", "accepted", "delivered"].includes(st) && (
          <button className="btn-ghost w-full" onClick={() => setSheet("cancel")}>
            {tr("Atšaukti prašymą")}
          </button>
        )}
      </div>

      <Sheet open={sheet === "thanks"} onClose={() => setSheet(null)} title={tr("Padėkoti: {helper}", { helper })}>
        <label htmlFor="thanks" className="label">
          {tr("Keli šilti žodžiai (nebūtina)")}
        </label>
        <textarea id="thanks" className="field min-h-24" maxLength={300} placeholder={tr("Labai ačiū, kad taip greitai atėjote!")} value={thanks} onChange={(e) => setThanks(e.target.value)} />
        <button className="btn-ok mt-4 w-full" disabled={busy} onClick={() => act(() => api.complete(req.id, thanks), tr("Ačiū! Prašymas uždarytas."))}>
          <CheckCircle2 size={20} aria-hidden />{" "}{tr("Pagalbą gavau")}
        </button>
      </Sheet>
      <Sheet open={sheet === "decline"} onClose={() => setSheet(null)} title={tr("Ieškoti kito padėjėjo?")}>
        <p className="text-muted">
          {tr("{helper} nebematys jūsų prašymo", { helper })}{st !== "offered" && " " + tr("ir adreso")}{tr(". Prašymas vėl bus matomas kitiems kaimynams.")}
        </p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.declineHelper(req.id), tr("Ieškome kito kaimyno."))}>
          {tr("Taip, ieškoti kito")}
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          {tr("Ne")}
        </button>
      </Sheet>
      <Sheet open={sheet === "cancel"} onClose={() => setSheet(null)} title={tr("Atšaukti prašymą?")}>
        <p className="text-muted">{tr("Prašymas išnyks kaimynams.")}{req.helperId && " " + tr("{helper} gaus pranešimą.", { helper })}</p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.cancel(req.id), tr("Prašymas atšauktas."))}>
          {tr("Taip, atšaukti")}
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          {tr("Ne")}
        </button>
      </Sheet>
      <Sheet open={sheet === "release"} onClose={() => setSheet(null)} title={st === "offered" ? tr("Atšaukti pasiūlymą?") : tr("Negalite padėti?")}>
        <p className="text-muted">{tr("Nieko tokio. Prašymas vėl bus matomas kitiems kaimynams")}{st === "accepted" && tr(", o adreso nebematysite")}.</p>
        <button className="btn-danger mt-5 w-full" disabled={busy} onClick={() => act(() => api.release(req.id), tr("Prašymas grąžintas kitiems kaimynams."), () => router.replace("/padeti"))}>
          {st === "offered" ? tr("Atšaukti pasiūlymą") : tr("Grąžinti prašymą")}
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>
          {tr("Vis tiek padėsiu")}
        </button>
      </Sheet>
    </div>
  );
}

export default function RequestPage() {
  return (
    <AppShell back={{ href: "/namai", label: tr("Pradžia") }}>
      <Detail />
    </AppShell>
  );
}
