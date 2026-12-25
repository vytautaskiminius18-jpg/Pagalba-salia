"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ChevronLeft, HandHeart, House, MessageCircle } from "lucide-react";
import { LanguagePicker } from "./LanguagePicker";
import { Logo } from "./Logo";
import { useApp } from "./AppProvider";
import { Spinner } from "./ui";
import { tr } from "@/lib/i18n";

/** Main menu: shown ONLY on the home screen. Every other screen has a single "back" link. */
const TABS = [
  { href: "/namai", label: "Pradžia", icon: House },
  { href: "/padeti", label: "Padėti kitiems", icon: HandHeart },
  { href: "/pokalbiai", label: "Pokalbiai", icon: MessageCircle },
];

export function DemoBanner() {
  const { api } = useApp();
  if (api.mode !== "demo") return null;
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-[13px] font-medium text-bg">
      {tr("Demonstracinė versija: duomenys saugomi tik šiame įrenginyje. Prisijungimo kodas")}{" "}<b>123456</b>.
    </div>
  );
}

export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <DemoBanner />
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 md:px-6">
        <Link href="/" aria-label={tr("Pagalba šalia, pradžia")}>
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-1.5">
          <LanguagePicker />
          {children}
        </div>
      </div>
    </header>
  );
}

export function BackLink({ href, label = tr("Atgal") }: { href?: string; label?: string }) {
  const router = useRouter();
  const cls = "-ml-2 inline-flex min-h-12 items-center gap-1 rounded-full px-2 text-[18px] font-bold text-ink hover:bg-surface-2";
  const inner = (
    <>
      <ChevronLeft size={26} strokeWidth={2.6} aria-hidden /> {label}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={() => router.back()} className={cls}>
      {inner}
    </button>
  );
}

/**
 * Signed-in app chrome. Requires a finished profile.
 * `home`: the title screen with "Mano" at the top and the main menu at the bottom.
 * Otherwise: only a back link (default: back to the home screen).
 */
export function AppShell({ children, wide = false, home = false, back }: { children: ReactNode; wide?: boolean; home?: boolean; back?: { href?: string; label?: string } }) {
  const { ready, userId, me } = useApp();
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!userId) router.replace(`/prisijungti?next=${encodeURIComponent(path)}`);
    else if (!me) router.replace("/pradzia");
  }, [ready, userId, me, router, path]);

  const ok = ready && userId && me;

  return (
    <div className="flex min-h-dvh flex-col">
      {home ? (
        <TopBar>
          <Link href="/mano" className="inline-flex min-h-12 items-center rounded-xl border-2 border-ink px-4 text-[18px] font-bold text-ink hover:bg-surface-2">
            {tr("Mano")}
          </Link>
        </TopBar>
      ) : (
        <header className="sticky top-0 z-30 bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
          <DemoBanner />
          <div className={`mx-auto flex h-16 w-full items-center px-4 md:px-6 ${wide ? "max-w-5xl" : "max-w-2xl"}`}>
            <BackLink href={back?.href ?? "/namai"} label={back?.label ?? tr("Pradžia")} />
          </div>
        </header>
      )}

      <main className={`mx-auto flex w-full flex-1 flex-col px-4 pt-3 md:px-6 ${home ? "pb-32" : "pb-12"} ${wide ? "max-w-5xl" : "max-w-2xl"}`}>
        {!ok ? <Spinner /> : children}
      </main>

      {home && (
        <nav aria-label={tr("Pagrindinis meniu")} className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-line bg-surface pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-xl">
            {TABS.map((t) => {
              const active = path === t.href;
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 px-1 pt-2 pb-2 text-center text-[16px] leading-tight font-bold ${active ? "text-brand" : "text-muted hover:text-ink"}`}
                >
                  <t.icon size={26} strokeWidth={2.2} aria-hidden />
                  {tr(t.label)}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
