import { WifiOff } from "lucide-react";
import { LogoMark } from "@/components/Logo";

export const metadata = { title: "Nėra ryšio" };

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <div className="mx-auto w-fit">
          <LogoMark size={56} />
        </div>
        <WifiOff size={34} className="mx-auto mt-8 text-muted" aria-hidden />
        <h1 className="mt-3 text-[26px] font-bold">Nėra interneto ryšio</h1>
        <p className="mt-2 text-muted">Patikrinkite ryšį ir bandykite dar kartą. Nelaimės atveju skambinkite 112.</p>
        {/* Static page shown without network, so the other languages are written out here. */}
        <p className="mx-auto mt-4 max-w-xs text-[14px] text-muted" lang="mul">
          No internet · Brak internetu · Nav interneta · Internet puudub · Немає інтернету · Нет интернета · Kein Internet · Pas d’internet · Sin internet · 112
        </p>
        <a href="/namai" className="btn-primary mt-6">
          Bandyti dar kartą
        </a>
      </div>
    </main>
  );
}
