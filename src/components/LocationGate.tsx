"use client";

import { Loader2, LocateFixed, MapPinOff } from "lucide-react";
import type { LocState } from "@/lib/useLocation";
import { tr } from "@/lib/i18n";

/** Polite explanation before the browser's location prompt, plus friendly handling of refusal. */
export function LocationGate({ state, onAsk, why }: { state: LocState; onAsk: () => void; why: string }) {
  if (state.status === "denied")
    return (
      <div className="card text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-urgent-soft text-urgent">
          <MapPinOff size={28} aria-hidden />
        </span>
        <h2 className="mt-4 text-[20px] font-bold">{tr("Vietos nustatymas išjungtas")}</h2>
        <p className="mt-2 text-muted">
          {tr("Be vietos negalime parodyti, kas yra šalia. Naršyklės nustatymuose leiskite šiai svetainei naudoti vietą (dažniausiai paspaudus 🔒 šalia adreso) ir bandykite dar kartą.")}
        </p>
        <button className="btn-secondary mt-5" onClick={onAsk}>
          {tr("Bandyti dar kartą")}
        </button>
      </div>
    );
  return (
    <div className="card text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
        <LocateFixed size={28} aria-hidden />
      </span>
      <h2 className="mt-4 text-[20px] font-bold">{tr("Kur jūs esate?")}</h2>
      <p className="mx-auto mt-2 max-w-sm text-muted">{why}</p>
      {state.status === "error" && (
        <p role="alert" className="mt-3 font-medium text-danger">
          {state.message}
        </p>
      )}
      <button className="btn-primary mt-5" onClick={onAsk} disabled={state.status === "asking"}>
        {state.status === "asking" ? (
          <>
            <Loader2 size={20} className="animate-spin" aria-hidden />{" "}{tr("Nustatome…")}
          </>
        ) : (
          <>
            <LocateFixed size={20} aria-hidden />{" "}{tr("Nustatyti mano vietą")}
          </>
        )}
      </button>
      <p className="mt-3 text-[14px] text-muted">{tr("Jūsų vietos niekam nerodome ir neišsaugome.")}</p>
    </div>
  );
}
