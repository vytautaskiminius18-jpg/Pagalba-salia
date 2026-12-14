"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { HandHeart, Lock, MailCheck, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { Spinner, Steps } from "@/components/ui";
import { errorText } from "@/lib/constants";
import { agoLabel, firstName, whenLabel } from "@/lib/format";
import type { MyRequest } from "@/lib/types";

const ACTIVE = ["open", "offered", "accepted", "delivered"];

/** The author's own request: where it stands, and the one thing to do next. */
function StatusCard({ r }: { r: MyRequest }) {
  const helper = r.helperName ? firstName(r.helperName) : "Kaimynas";
  const steps: { label: React.ReactNode; state: "done" | "now" | "todo" }[] = [
    r.published
      ? { label: <>Paskelbta <span className="font-normal text-muted">· {agoLabel(r.createdAt)}</span></>, state: "done" }
      : { label: <>Bus paskelbta {whenLabel(r.publishAt)}</>, state: "now" },
    {
      label: r.status === "open" ? "Laukiama, kas atsilieps" : `${helper} siūlosi padėti`,
      state: !r.published ? "todo" : r.status === "open" || r.status === "offered" ? "now" : "done",
    },
    { label: "Padėjėjas pakeliui", state: r.status === "accepted" ? "now" : r.status === "delivered" ? "done" : "todo" },
    { label: "Pagalba gauta", state: r.status === "delivered" ? "now" : "todo" },
  ];
  const action =
    r.status === "offered"
      ? "Žiūrėti, kas siūlosi"
      : r.status === "delivered"
        ? "Ar gavote pagalbą?"
        : r.status === "accepted" && r.checkAskedAt
          ? `Ar ${helper} atėjo?`
          : r.status === "accepted"
            ? `Pokalbis su ${helper}`
            : "Žiūrėti prašymą";
  return (
    <section className="rounded-3xl border-[3px] border-brand bg-surface p-5">
      <p className="text-[16px] font-bold text-brand">{r.onBehalf ? "Jūsų prašymas (už kitą žmogų)" : "Jūsų prašymas"}</p>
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
      ? `Laukiama, kol ${who} patvirtins`
      : r.status === "accepted"
        ? "Galite eiti padėti"
        : "Laukiama, ar pagalba gauta";
  return (
    <Link href={`/prasymas/${r.id}`} className="flex items-center gap-4 rounded-3xl border-2 border-line bg-surface p-4 hover:border-brand">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
        <HandHeart size={24} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[19px] font-bold">Jūs padedate: {who}</span>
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
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-[34px] leading-tight font-bold">Labas, {firstName(me.name)}!</h1>

      {me.isMinor ? (
        <>
          {!me.guardianConfirmed && (
            <div className="flex gap-3 rounded-2xl border-2 border-wait-line bg-wait p-4">
              <MailCheck className="mt-0.5 shrink-0" aria-hidden />
              <p className="text-[17px]">Laukiame tėvų ar globėjo sutikimo. Paprašykite jų pažiūrėti el. paštą.</p>
            </div>
          )}
          <Link href="/padeti" className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-3xl bg-brand p-6 text-center text-on-brand">
            <HandHeart size={60} strokeWidth={2} aria-hidden />
            <span className="text-[32px] leading-tight font-bold">Padėti kitiems</span>
            <span className="text-[19px]">Pažiūrėkite, kam šalia reikia pagalbos</span>
          </Link>
        </>
      ) : mine.length === 0 ? (
        <Link href="/reikia" className="flex min-h-[300px] flex-col items-center justify-center gap-3.5 rounded-3xl bg-brand p-6 text-center text-on-brand shadow-sm hover:bg-brand-strong">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M7 11V6a2 2 0 0 1 4 0v5" />
            <path d="M11 10V4a2 2 0 0 1 4 0v6" />
            <path d="M15 10V6a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3.4L3 14.5a2 2 0 0 1 3.4-2L7 13" />
          </svg>
          <span className="text-[34px] leading-tight font-bold">Man reikia pagalbos</span>
          <span className="text-[20px]">Paspauskite ir parašykite, ko reikia</span>
        </Link>
      ) : (
        <>
          {mine.map((r) => (
            <StatusCard key={r.id} r={r} />
          ))}
          {mine.length < 3 && (
            <Link href="/reikia" className="btn-secondary btn-big w-full">
              <Plus size={24} aria-hidden /> Reikia dar pagalbos
            </Link>
          )}
        </>
      )}

      {helping.map((r) => (
        <HelperCard key={r.id} r={r} />
      ))}

      {!me.isMinor && mine.length === 0 && (
        <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4">
          <Lock size={24} className="mt-0.5 shrink-0" aria-hidden />
          <p className="text-[18px]">Jūsų adresą matys tik tas, kurį patvirtinsite kaip padėjėją.</p>
        </div>
      )}

      <p className="mt-auto pt-6 text-center text-[16px] text-muted">
        Pavojus gyvybei?{" "}
        <a href="tel:112" className="font-bold text-danger underline">
          Skambinkite 112
        </a>
      </p>
    </div>
  );
}

export default function HomePage() {
  return (
    <AppShell home>
      <Home />
    </AppShell>
  );
}
