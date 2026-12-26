"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { BigCard, Hero } from "@/components/Hero";
import { LanguagePicker } from "@/components/LanguagePicker";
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
    <section className="rounded-[30px] border-[3px] border-brand bg-surface p-5">
      <p className="text-[16px] font-bold text-brand">{r.onBehalf ? tr("Jūsų prašymas (už kitą žmogų)") : tr("Jūsų prašymas")}</p>
      <p className="mt-1 text-[21px] leading-snug font-bold">{r.body}</p>
      <div className="mt-4">
        <Steps items={steps} />
      </div>
      <Link href={`/prasymas/${r.id}`} className={`${r.status === "delivered" ? "btn-ok" : "btn-primary"} mt-5 w-full text-[19px]`}>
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
    <Link href={`/prasymas/${r.id}`} className="block rounded-[30px] border-[3px] border-ok bg-surface p-5 hover:bg-ok-soft">
      <span className="min-w-0">
        <span className="block text-[19px] font-bold">{tr("Jūs padedate: {who}", { who })}</span>
        <span className="block truncate text-[16px] text-muted">{line}</span>
      </span>
    </Link>
  );
}

function Home() {
  const { api, me, toast } = useApp();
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
    <>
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
      <div className="flex flex-1 flex-col gap-5 px-4">
        {mine.map((r) => (
          <StatusCard key={r.id} r={r} />
        ))}
        {helping.map((r) => (
          <HelperCard key={r.id} r={r} />
        ))}

        {me.isMinor && !me.guardianConfirmed && (
          <p className="rounded-3xl border-2 border-wait-line bg-wait p-5 text-[18px] font-semibold">{tr("Laukiame tėvų ar globėjo sutikimo. Paprašykite jų pažiūrėti el. paštą.")}</p>
        )}

        {!me.isMinor && mine.length < 3 && (
          <BigCard
            href="/reikia"
            tone="teal"
            img="/home/reikia.jpg"
            pos="40% 70%"
            title={mine.length ? tr("Reikia dar pagalbos") : tr("Man reikia pagalbos")}
            sub={tr("Parašykite, ko reikia")}
          />
        )}
        <BigCard href="/padeti" tone="yellow" img="/home/padeti.jpg" pos="50% 85%" title={tr("Padėti kitiems")} sub={tr("Pažiūrėkite, kam šalia reikia pagalbos")} />
        {!me.isMinor && mine.length < 3 && (
          <BigCard href="/reikia?kam=kitam" tone="red" img="/home/mama.jpg" pos="50% 60%" title={tr("Pagalba mamai ar močiutei")} sub={tr("Paprašykite už tą, kas pats negali.")} />
        )}
        <BigCard href="/pokalbiai" tone="navy" title={tr("Pokalbiai")} sub={tr("Jūsų prašymai ir tie, kuriems padedate.")} />

        <CommunityTowns />

        <nav aria-label={tr("Nustatymai")} className="overflow-hidden rounded-[30px] bg-surface">
          <Link href="/mano" className="flex min-h-16 items-center px-5 text-[19px] font-bold hover:bg-surface-2">
            {tr("Mano paskyra ir nustatymai")}
          </Link>
          <div className="border-t border-line">
            <LanguagePicker row />
          </div>
        </nav>

        <p className="self-center rounded-full bg-poster-yellow px-4 py-2 text-center text-[14px] font-black tracking-wide text-on-poster-yellow">{tr("BENDRUOMENĖ PRASIDEDA NUO ŽMOGAUS")}</p>
        <p className="text-center text-[16px] text-muted">
          {tr("Pavojus gyvybei?")}{" "}
          <a href="tel:112" className="font-bold text-danger underline">
            {tr("Skambinkite 112")}
          </a>
        </p>
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <AppShell hero>
      <Home />
    </AppShell>
  );
}
