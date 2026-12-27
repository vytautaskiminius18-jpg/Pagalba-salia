"use client";

import { useApp } from "@/components/AppProvider";
import { tr } from "@/lib/i18n";

/** Send the app to a friend: the phone's own share sheet (Messenger, Viber, SMS...), or a copied link where there is none. */
export function ShareApp() {
  const { toast } = useApp();

  const share = async () => {
    const url = window.location.origin;
    const text = tr("Prisijunk prie „Pagalba šalia“: kaimynai padeda kaimynams. Nemokama, nieko diegti nereikia.");
    if (navigator.share) {
      try {
        await navigator.share({ title: tr("Pagalba šalia"), text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // closed without choosing anyone
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast(tr("Nuoroda nukopijuota. Įklijuokite ją žinutėje draugui."));
    } catch {
      toast(url);
    }
  };

  return (
    <button type="button" onClick={share} className="btn-yellow w-full text-[20px]">
      {tr("Pasidalinti su draugu")}
    </button>
  );
}
