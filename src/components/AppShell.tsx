"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { HandHeart, HandHelping, ShieldCheck, UserRound } from "lucide-react";
import { Logo } from "./Logo";
import { useApp } from "./AppProvider";
import { Spinner } from "./ui";

const TABS = [
  { href: "/reikia", label: "Man reikia", icon: HandHelping },
  { href: "/padeti", label: "Galiu padėti", icon: HandHeart },
  { href: "/mano", label: "Mano", icon: UserRound },
];

export function DemoBanner() {
  const { api } = useApp();
  if (api.mode !== "demo") return null;
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-[13px] font-medium text-bg">
      Demonstracinė versija: duomenys saugomi tik šiame įrenginyje. Prisijungimo kodas <b>123456</b>.
    </div>
  );
}

export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <DemoBanner />
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" aria-label="Pagalba šalia, pradžia">
          <Logo />
        </Link>
        {children}
      </div>
    </header>
  );
}

/** Signed-in app chrome: top bar with desktop nav, bottom tab bar on phones. Requires a finished profile. */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { ready, userId, me } = useApp();
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!userId) router.replace(`/prisijungti?next=${encodeURIComponent(path)}`);
    else if (!me) router.replace("/pradzia");
  }, [ready, userId, me, router, path]);

  const active = (href: string) => path === href || path.startsWith(href + "/") || (href === "/mano" && path.startsWith("/prasymas"));

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Pagrindinis meniu">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active(t.href) ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-semibold transition ${
                active(t.href) ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <t.icon size={20} aria-hidden /> {t.label}
            </Link>
          ))}
          <Link href="/saugumas" className="ml-2 inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[15px] text-muted hover:text-ink">
            <ShieldCheck size={18} aria-hidden /> Saugumas
          </Link>
        </nav>
        <Link href="/saugumas" className="inline-flex items-center gap-1.5 text-[15px] font-medium text-muted md:hidden">
          <ShieldCheck size={18} aria-hidden /> Saugumas
        </Link>
      </TopBar>

      <main className={`mx-auto w-full flex-1 px-4 pt-5 pb-28 md:px-6 md:pb-12 ${wide ? "max-w-5xl" : "max-w-2xl"}`}>
        {!ready || !userId || !me ? <Spinner /> : children}
      </main>

      <nav
        aria-label="Pagrindinis meniu"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto flex max-w-md">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active(t.href) ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 pt-2.5 pb-2 text-[13px] font-semibold ${active(t.href) ? "text-brand" : "text-muted"}`}
            >
              <span className={`grid h-8 w-14 place-items-center rounded-full transition ${active(t.href) ? "bg-brand-soft" : ""}`}>
                <t.icon size={22} aria-hidden />
              </span>
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
