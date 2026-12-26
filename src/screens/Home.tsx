"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { Hero } from "@/components/Hero";
import { usePager } from "@/components/Pager";
import { ShareApp } from "@/components/ShareApp";
import { CommunityTowns } from "@/components/CommunityTowns";
import { Spinner, Steps } from "@/components/ui";
import { errorText } from "@/lib/constants";
import { agoLabel, firstName, vocative, whenLabel } from "@/lib/format";
import type { MyRequest } from "@/lib/types";
import { tr } from "@/lib/i18n";

const ACTIVE = ["open", "offered", "accepted", "delivered"];

/** The author's own request: where it stands, and the one thing to do next. */
function StatusCard({ r }: { r: MyRequest }) {
  const helper = r.helperName ? firstName(r.helperName) : tr("Kaimynas");
  const steps: { label: React.ReactNode; state: "done" | "now" | "todo" }[] = [
    r.published
      ? { label: <>{tr("Paskelbta")}{" "}<span className="font-normal text-muted">· {agoLabel(r.createdAt)}</span></>, state: "done" }
      : { label: <>{tr("Bus paskelbta {publishAt}", { publishAt: whenLabel(r.publishAt) })}</>, state: "now" },
    {
      label: r.status === "open" ? tr("Laukiama, kas atsilieps") : tr("{helper} siūlosi padėti", { helper }),
      state: !r.published ? "todo" : r.status === "open" || r.status === "offered" ? "now" : "done",
    },
    { label: tr("Padėjėjas pakeliui"), state: r.status === "accepted" ? "now" : r.status === "delivered" ? "done" : "todo" },
    { label: tr("Pagalba gauta"), state: r.status === "delivered" ? "now" : "todo" },
  ];
  const action =
    r.status === "offered"
      ? tr("Žiūrėti, kas siūlosi")
      : r.status === "delivered"
        ? tr("Ar gavote pagalbą?")
        : r.status === "accepted" && r.checkAskedAt
          ? tr("Ar {helper} atėjo?", { helper })
          : r.status === "accepted"
            ? tr("Pokalbis su {helper}", { helper })
            : tr("Žiūrėti prašymą");
  return (
    <section className="flex flex-1 flex-col rounded-[32px] border-[3px] border-brand bg-surface p-6">
      <p className="text-[16px] font-bold text-brand">{r.onBehalf ? tr("Jūsų prašymas (už kitą žmogų)") : tr("Jūsų prašymas")}</p>
      <p className="mt-1 text-[24px] leading-snug font-extrabold">{r.body}</p>
      <div className="mt-4 mb-5">
        <Steps items={steps} />
      </div>
      <Link href={`/prasymas/${r.id}`} className={`${r.status === "delivered" ? "btn-ok" : "btn-primary"} mt-auto w-full text-[19px]`}>
        {action}
      </Link>
    </section>
  );
}

function HelperCard({ r }: { r: MyRequest }) {
  const who = firstName(r.authorName);
  const line =
    r.status === "offered"
      ? tr("Laukiama, kol {who} patvirtins", { who })
      : r.status === "accepted"
        ? tr("Galite eiti padėti")
        : tr("Laukiama, ar pagalba gauta");
  return (
    <Link href={`/prasymas/${r.id}`} className="block flex-1 rounded-[32px] border-[3px] border-ok bg-surface p-5 hover:bg-ok-soft">
      <span className="min-w-0">
        <span className="block text-[19px] font-bold">{tr("Jūs padedate: {who}", { who })}</span>
        <span className="block truncate text-[16px] text-muted">{line}</span>
      </span>
    </Link>
  );
}

export function Home() {
  const { api, me, toast } = useApp();
  const pager = usePager();
  const [list, setList] = useState<MyRequest[] | null>(null);

  const load = useCallback(() => {
    api.myRequests().then(setList, (e) => {
      setList([]);
      toast(errorText(e), "error");
    });
  }, [api, toast]);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  if (!me || !list) return <Spinner />;
  const mine = list.filter((r) => r.role === "author" && ACTIVE.includes(r.status));
  const helping = list.filter((r) => r.role === "helper" && ["offered", "accepted", "delivered"].includes(r.status));

  return (
    <div className="mx-auto max-w-2xl pb-6 md:pt-6">
      <Hero
        img="/home/hero.jpg"
        alt={tr("Dvi rankos tiesiasi viena į kitą saulėtame kaime")}
        pos="50% 45%"
        tall
        kicker={tr("Laba diena, {name}!", { name: vocative(me.name) })}
        title={
          <>
            {tr("Ar gali padėti?")}
            {!me.isMinor && <span className="block text-[25px] text-poster-red md:text-[34px]">{tr("O gal pagalbos reikia tau?")}</span>}
          </>
        }
      />
      <div className="flex flex-col gap-4 px-4">
        {mine.map((r) => (
          <StatusCard key={r.id} r={r} />
        ))}
        {helping.map((r) => (
          <HelperCard key={r.id} r={r} />
        ))}
        {me.isMinor && !me.guardianConfirmed && (
          <p className="rounded-[30px] border-2 border-wait-line bg-wait p-5 text-[18px] font-semibold">{tr("Laukiame tėvų ar globėjo sutikimo. Paprašykite jų pažiūrėti el. paštą.")}</p>
        )}
        <button type="button" onClick={() => pager?.go(me.isMinor ? "/padeti" : "/reikia")} className="flex min-h-20 items-center justify-between gap-4 rounded-[30px] bg-poster-yellow px-6 py-4 text-left text-[23px] leading-tight font-black text-on-poster-yellow">
          {tr("Braukite į šoną")}
          <svg width="46" height="24" viewBox="0 0 46 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
            <path d="M3 12h38M31 3l10 9-10 9" />
          </svg>
        </button>
        <CommunityTowns />
        <ShareApp />
        <p className="text-center text-[16px] text-muted">
          {tr("Pavojus gyvybei?")}{" "}
          <a href="tel:112" className="font-bold text-danger underline">
            {tr("Skambinkite 112")}
          </a>
        </p>
      </div>
    </div>
  );
}
