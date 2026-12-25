"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Inbox } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MeadowPage } from "@/components/MeadowScene";
import { useApp } from "@/components/AppProvider";
import { CategoryTag, Empty, PageTitle, Spinner, StatusTag } from "@/components/ui";
import { errorText } from "@/lib/constants";
import { agoLabel, firstName } from "@/lib/format";
import type { MyRequest } from "@/lib/types";
import { tr } from "@/lib/i18n";

function Row({ r }: { r: MyRequest }) {
  const who =
    r.role === "helper"
      ? tr("Padedate: {authorName}", { authorName: firstName(r.authorName) })
      : r.helperName
        ? `${r.status === "offered" ? tr("Siūlosi") : tr("Padeda")}: ${firstName(r.helperName)}`
        : agoLabel(r.createdAt);
  return (
    <li className="min-w-0">
      <Link href={`/prasymas/${r.id}`} className="card flex items-center gap-4 p-4 transition hover:border-brand/50">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <StatusTag s={r.status} />
            <CategoryTag c={r.category} />
          </div>
          <p className="mt-2 truncate text-[18px]">{r.body}</p>
          <p className="mt-0.5 text-[16px] text-muted">{who}</p>
        </div>
        <ChevronRight className="shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}

function Chats() {
  const { api, toast } = useApp();
  const [list, setList] = useState<MyRequest[] | null>(null);
  const load = useCallback(() => {
    api.myRequests().then(setList, (e) => {
      setList([]);
      toast(errorText(e), "error");
    });
  }, [api, toast]);
  useEffect(load, [load]);

  if (!list) return <Spinner />;
  const active = list.filter((r) => !["done", "cancelled"].includes(r.status));
  const past = list.filter((r) => ["done", "cancelled"].includes(r.status));
  return (
    <>
      <MeadowPage />
      <PageTitle sub={<span className="text-ink">{tr("Jūsų prašymai ir tie, kuriems padedate.")}</span>}>{tr("Pokalbiai")}</PageTitle>
      {!active.length ? (
        <div className="card">
          <Empty icon={Inbox} title={tr("Aktyvių pokalbių nėra")}>
            {tr("Kai paprašysite pagalbos ar pasisiūlysite padėti, pokalbis atsiras čia.")}
          </Empty>
        </div>
      ) : (
        <ul className="grid gap-3">
          {active.map((r) => (
            <Row key={r.id} r={r} />
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <details className="mt-5">
          <summary className="w-fit cursor-pointer rounded-full bg-surface px-4 py-2 text-[18px] font-bold text-ink shadow-sm">{tr("Ankstesni ({n})", { n: past.length })}</summary>
          <ul className="mt-3 grid gap-3">
            {past.map((r) => (
              <Row key={r.id} r={r} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

export default function ChatsPage() {
  return (
    <AppShell>
      <Chats />
    </AppShell>
  );
}
