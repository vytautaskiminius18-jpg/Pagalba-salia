"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { LanguagePicker } from "./LanguagePicker";
import { Logo } from "./Logo";
import { useApp } from "./AppProvider";
import { Spinner } from "./ui";
import { tr } from "@/lib/i18n";

export function DemoBanner() {
  const { api } = useApp();
  if (api.mode !== "demo") return null;
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-[13px] font-medium text-bg">
      {tr("Demonstracinė versija: duomenys saugomi tik šiame įrenginyje. Prisijungimo kodas")}{" "}<b>123456</b>.
    </div>
  );
}

/** Top of the plain text pages: scrolls away with the page. */
export function TopBar() {
  return (
    <header className="pt-[env(safe-area-inset-top)]">
      <DemoBanner />
      <div className="mx-auto flex h-18 max-w-5xl items-center justify-between gap-2 px-4 md:px-6">
        <Link href="/" aria-label={tr("Pagalba šalia, pradžia")}>
          <Logo />
        </Link>
        <LanguagePicker />
      </div>
    </header>
  );
}

export function BackLink({ href, label = tr("Atgal") }: { href?: string; label?: string }) {
  const router = useRouter();
  const cls = "inline-flex min-h-12 items-center rounded-full bg-surface px-5 text-[17px] font-bold text-ink shadow-md hover:bg-surface-2";
  const inner = (
    <>
      {label}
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
 * Frame of the signed-in screens. Requires a finished profile. Nothing is fixed at the top or bottom: a screen is one
 * scrolling page. `hero`: the screen starts with a <Hero>, which has its own way back; otherwise a back link is shown.
 */
export function AppShell({ children, wide = false, hero = false, back }: { children: ReactNode; wide?: boolean; hero?: boolean; back?: { href?: string; label?: string } }) {
  const { ready, userId, me } = useApp();
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!userId) router.replace(`/prisijungti?next=${encodeURIComponent(path)}`);
    else if (!me) router.replace("/pradzia");
  }, [ready, userId, me, router, path]);

  const ok = ready && userId && me;
  const width = wide ? "max-w-5xl" : "max-w-2xl";

  if (hero) return <main className={`mx-auto flex min-h-dvh w-full flex-col pb-14 md:pt-6 ${width}`}>{!ok ? <Spinner /> : children}</main>;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="pt-[env(safe-area-inset-top)]">
        <DemoBanner />
        <div className={`mx-auto flex h-18 w-full items-center px-4 md:px-6 ${width}`}>
          <BackLink href={back?.href ?? "/namai"} label={back?.label ?? tr("Pradžia")} />
        </div>
      </header>
      <main className={`mx-auto flex w-full flex-1 flex-col px-4 pb-14 md:px-6 ${width}`}>{!ok ? <Spinner /> : children}</main>
    </div>
  );
}
