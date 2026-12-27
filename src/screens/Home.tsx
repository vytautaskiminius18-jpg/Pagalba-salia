"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { PhotoCredit, PhotoScreen } from "@/components/TownPhoto";
import { usePager } from "@/components/Pager";
import { PushInvite, usePushInvite } from "@/components/PushInvite";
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
    <section className="card flex flex-col">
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
    <Link href={`/prasymas/${r.id}`} className="card block">
      <span className="min-w-0">
        <span className="block text-[19px] font-bold">{tr("Jūs padedate: {who}", { who })}</span>
        <span className="block truncate text-[16px] text-muted">{line}</span>
      </span>
    </Link>
  );
}

export function Home() {
  const { api, me, town, toast } = useApp();
  const pager = usePager();
  const [invite, setInvite] = usePushInvite();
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

  const big = "block min-h-11 text-left";
  // The two questions are the buttons; without a chosen town, the town is asked first, so its picture can appear.
  const now = mine.length + helping.length > 0 || (me.isMinor && !me.guardianConfirmed) || town === null || invite !== "hidden";
  return (
    <PhotoScreen
      full={!now}
      kicker={tr("Laba diena, {name}!", { name: vocative(me.name) })}
      title={
        <>
          <button type="button" className={big} onClick={() => pager?.go("/padeti")}>
            {tr("Ar gali padėti?")}
          </button>
          {!me.isMinor && (
            <button type="button" className={`${big} text-[25px]`} onClick={() => pager?.go("/reikia")}>
              {tr("O gal pagalbos reikia tau?")}
            </button>
          )}
        </>
      }
    >
      {mine.map((r) => (
        <StatusCard key={r.id} r={r} />
      ))}
      {helping.map((r) => (
        <HelperCard key={r.id} r={r} />
      ))}
      {me.isMinor && !me.guardianConfirmed && (
        <p className="card text-[18px] font-semibold">{tr("Laukiame tėvų ar globėjo sutikimo. Paprašykite jų pažiūrėti el. paštą.")}</p>
      )}
      {town !== null && <PushInvite state={invite} onDone={() => setInvite("hidden")} />}
      <CommunityTowns />
      <ShareApp />
      <p className="card py-3 text-center text-[16px]">
        {tr("Pavojus gyvybei?")}{" "}
        <a href="tel:112" className="font-bold text-danger underline">
          {tr("Skambinkite 112")}
        </a>
      </p>
      <div className="card py-2 empty:hidden">
        <PhotoCredit />
      </div>
    </PhotoScreen>
  );
}
