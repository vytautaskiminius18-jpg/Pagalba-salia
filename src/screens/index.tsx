"use client";

import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { Pager, type Page } from "@/components/Pager";
import { tr } from "@/lib/i18n";
import { Chats } from "./Chats";
import { HelpList } from "./HelpList";
import { Home } from "./Home";
import { Mine } from "./Mine";
import { NeedForm } from "./NeedForm";

function AllScreens() {
  const { me } = useApp();
  const pages: Page[] = [
    { path: "/namai", label: tr("Pradžia"), view: <Home /> },
    // Minors cannot post requests, so that screen is left out for them.
    ...(me?.isMinor ? [] : [{ path: "/reikia", label: tr("Man reikia pagalbos"), view: <Frame><NeedForm /></Frame> }]),
    { path: "/padeti", label: tr("Padėti kitiems"), view: <Frame wide><HelpList /></Frame> },
    { path: "/pokalbiai", label: tr("Pokalbiai"), view: <Chats /> },
    { path: "/mano", label: tr("Mano paskyra ir nustatymai"), view: <Mine /> },
  ];
  return <Pager pages={pages} />;
}

function Frame({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={`mx-auto flex min-h-full w-full flex-col pb-8 md:pt-6 ${wide ? "max-w-5xl" : "max-w-2xl"}`}>{children}</div>;
}

/** /namai, /reikia, /padeti, /pokalbiai and /mano are one swipeable view, opened on the screen of the address. */
export function Screens() {
  return (
    <AppShell bare>
      <AllScreens />
    </AppShell>
  );
}
