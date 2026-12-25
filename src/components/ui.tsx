"use client";

import type { ReactNode } from "react";
import { CalendarDays, CarFront, Loader2, type LucideIcon } from "lucide-react";
import { dayLabel } from "@/lib/format";
import type { Category, Status, Urgency } from "@/lib/types";
import { CATEGORIES, URGENCY } from "@/lib/constants";
import { decodeAvatar } from "@/lib/avatar";
import { AvatarArt } from "./AvatarArt";
import { CategoryIcon } from "./icons";
import { tr } from "@/lib/i18n";

export function Spinner({ label = tr("Kraunama…") }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-14 text-muted" role="status">
      <Loader2 className="animate-spin" size={22} /> {label}
    </div>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-[28px] leading-tight font-bold tracking-tight md:text-[32px]">{children}</h1>
      {sub && <p className="mt-1.5 text-[16px] text-muted">{sub}</p>}
    </div>
  );
}

export function Note({ icon: Icon, children, tone = "neutral" }: { icon: LucideIcon; children: ReactNode; tone?: "neutral" | "brand" | "urgent" }) {
  const cls = tone === "brand" ? "bg-brand-soft text-ink" : tone === "urgent" ? "bg-urgent-soft text-ink" : "";
  const ic = tone === "brand" ? "text-brand" : tone === "urgent" ? "text-urgent" : "text-muted";
  return (
    <div className={`note ${cls}`}>
      <Icon size={20} className={`mt-0.5 shrink-0 ${ic}`} aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function UrgencyTag({ u, date }: { u: Urgency; date?: string | null }) {
  if (u === "planned")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-[14px] font-bold text-brand">
        <CalendarDays size={14} aria-hidden /> {date ? dayLabel(date) : tr(URGENCY[u])}
      </span>
    );
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
        u === "now" ? "bg-urgent-soft text-urgent" : "bg-surface-2 text-muted"
      } text-[14px] font-bold`}
    >
      {u === "now" && <span className="h-2 w-2 animate-pulse rounded-full bg-urgent" />}
      {tr(URGENCY[u])}
    </span>
  );
}

export function CategoryTag({ c }: { c: Category }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-0.5 text-[13px] font-semibold text-muted">
      <CategoryIcon c={c} size={14} /> {tr(CATEGORIES[c].label)}
    </span>
  );
}

const STATUS: Record<Status, { text: string; cls: string }> = {
  open: { text: "Ieškome kaimyno", cls: "bg-surface-2 text-muted" },
  offered: { text: "Laukiama patvirtinimo", cls: "bg-wait text-ink" },
  accepted: { text: "Kaimynas padeda", cls: "bg-brand-soft text-brand" },
  delivered: { text: "Laukiama, ar gauta", cls: "bg-wait text-ink" },
  done: { text: "Išspręsta", cls: "bg-ok-soft text-ok" },
  cancelled: { text: "Atšaukta", cls: "bg-surface-2 text-muted" },
};
export function StatusTag({ s }: { s: Status }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${STATUS[s].cls}`}>{tr(STATUS[s].text)}</span>;
}

export function TransportTag() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-[14px] font-bold text-brand">
      <CarFront size={14} aria-hidden />{" "}{tr("Reikės transporto")}
    </span>
  );
}

/** Big step list used on the author's status card. */
export function Steps({ items }: { items: { label: ReactNode; state: "done" | "now" | "todo" }[] }) {
  return (
    <ol className="grid gap-2.5 text-[18px]">
      {items.map((it, i) => (
        <li key={i} aria-current={it.state === "now" ? "step" : undefined} className={`flex items-center gap-3 ${it.state === "todo" ? "text-muted" : ""} ${it.state === "now" ? "font-bold" : ""}`}>
          <span
            aria-hidden
            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
              it.state === "done" ? "bg-ok text-on-brand" : it.state === "now" ? "border-[7px] border-brand" : "border-2 border-line"
            }`}
          >
            {it.state === "done" && (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            )}
          </span>
          <span>{it.label}</span>
        </li>
      ))}
    </ol>
  );
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-brand">
        <Icon size={30} aria-hidden />
      </div>
      <p className="text-[19px] font-semibold">{title}</p>
      {children && <div className="mt-2 max-w-sm text-muted">{children}</div>}
    </div>
  );
}

/** The person's drawn avatar if they made one and show it, otherwise the first letter of the name. */
export function Avatar({ name, size = 40, code }: { name: string; size?: number; code?: string | null }) {
  const parts = decodeAvatar(code);
  if (parts) return <AvatarArt parts={parts} size={size} />;
  const ch = (name.trim()[0] ?? "?").toUpperCase();
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center rounded-full font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${h} 38% 42%)` }}
    >
      {ch}
    </span>
  );
}
