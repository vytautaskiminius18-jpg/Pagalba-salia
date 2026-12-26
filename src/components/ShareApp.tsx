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
    <button type="button" onClick={share} className="block w-full rounded-[30px] bg-brand px-6 pt-5 pb-6 text-left text-on-brand hover:bg-brand-strong">
      <span className="block text-[27px] leading-[1.1] font-black tracking-tight">{tr("Pasidalinti su draugu")}</span>
      <span className="mt-1.5 block text-[18px] leading-snug font-semibold">{tr("Kuo daugiau mūsų, tuo greičiau ateina pagalba.")}</span>
    </button>
  );
}
