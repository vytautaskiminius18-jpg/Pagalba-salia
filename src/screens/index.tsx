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
    ...(me?.isMinor ? [] : [{ path: "/reikia", label: tr("Man reikia pagalbos"), view: <NeedForm /> }]),
    { path: "/padeti", label: tr("Padėti kitiems"), view: <HelpList /> },
    { path: "/pokalbiai", label: tr("Pokalbiai"), view: <Chats /> },
    { path: "/mano", label: tr("Mano paskyra ir nustatymai"), view: <Mine /> },
  ];
  return <Pager pages={pages} />;
}

/** /namai, /reikia, /padeti, /pokalbiai and /mano are one swipeable view, opened on the screen of the address. */
export function Screens() {
  return (
    <AppShell bare>
      <AllScreens />
    </AppShell>
  );
}
