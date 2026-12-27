"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useActive } from "@/components/Pager";
import { PhotoScreen } from "@/components/TownPhoto";
import { useApp } from "@/components/AppProvider";
import { CategoryTag, Spinner, StatusTag } from "@/components/ui";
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
      <Link href={`/prasymas/${r.id}`} className="card flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <StatusTag s={r.status} />
            <CategoryTag c={r.category} />
          </div>
          <p className="mt-2 truncate text-[20px] font-bold">{r.body}</p>
          <p className="mt-0.5 text-[16px] text-muted">{who}</p>
        </div>
      </Link>
    </li>
  );
}

export function Chats() {
  const { api, toast } = useApp();
  const [list, setList] = useState<MyRequest[] | null>(null);
  const load = useCallback(() => {
    api.myRequests().then(setList, (e) => {
      setList([]);
      toast(errorText(e), "error");
    });
  }, [api, toast]);
  const inView = useActive();
  useEffect(() => {
    if (inView) load();
  }, [inView, load]);

  if (!list) return <Spinner />;
  const active = list.filter((r) => !["done", "cancelled"].includes(r.status));
  const past = list.filter((r) => ["done", "cancelled"].includes(r.status));
  return (
    <PhotoScreen title={tr("Pokalbiai")}>
      {!active.length ? (
        <div className="card text-center">
          <p className="text-[22px] leading-tight font-black">{tr("Aktyvių pokalbių nėra")}</p>
          <p className="mt-1.5 font-semibold">{tr("Kai paprašysite pagalbos ar pasisiūlysite padėti, pokalbis atsiras čia.")}</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {active.map((r) => (
            <Row key={r.id} r={r} />
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <details>
          <summary className="card w-fit cursor-pointer px-5 py-2.5 text-[18px] font-bold">{tr("Ankstesni ({n})", { n: past.length })}</summary>
          <ul className="mt-3 grid gap-3">
            {past.map((r) => (
              <Row key={r.id} r={r} />
            ))}
          </ul>
        </details>
      )}
    </PhotoScreen>
  );
}
