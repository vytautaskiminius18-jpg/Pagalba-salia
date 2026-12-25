"use client";

import { useState } from "react";
import { Ban, Flag, MoreHorizontal } from "lucide-react";
import { Sheet } from "./Sheet";
import { useApp } from "./AppProvider";
import { errorText } from "@/lib/constants";
import { tr } from "@/lib/i18n";

const REASONS = ["Įtartinas ar apgaulingas prašymas", "Įžeidžia ar grasina", "Prašo pinigų ar asmeninių duomenų", "Netinkamas elgesys su nepilnamečiu", "Kita"];

/** "…" menu available on every request and chat: report and/or block. */
export function ReportBlock({ userId, userName, requestId, onBlocked }: { userId?: string; userName: string; requestId?: string; onBlocked?: () => void }) {
  const { api, toast } = useApp();
  const [open, setOpen] = useState<null | "menu" | "report" | "block">(null);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const doReport = async () => {
    setBusy(true);
    try {
      const text = details.trim() ? `${reason}: ${details.trim()}` : reason;
      await api.report({ reason: text.slice(0, 500), userId, requestId });
      toast(tr("Ačiū. Pranešimą peržiūrėsime."));
      setOpen(null);
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const doBlock = async () => {
    if (!userId) return;
    setBusy(true);
    try {
      await api.block(userId);
      toast(tr("Užblokuota. Daugiau vienas kito nematysite."));
      setOpen(null);
      onBlocked?.();
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen("menu")} className="rounded-full p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label={tr("Pranešti arba užblokuoti")}>
        <MoreHorizontal size={22} />
      </button>
      <Sheet open={open === "menu"} onClose={() => setOpen(null)} title={tr("Kas negerai?")}>
        <div className="grid gap-2.5">
          <button className="btn-secondary justify-start" onClick={() => setOpen("report")}>
            <Flag size={20} aria-hidden />{" "}{tr("Pranešti apie problemą")}
          </button>
          {userId && (
            <button className="btn-danger justify-start" onClick={() => setOpen("block")}>
              <Ban size={20} aria-hidden />{" "}{tr("Užblokuoti: {userName}", { userName })}
            </button>
          )}
          <p className="mt-2 text-[14px] text-muted">{tr("Jei jaučiatės nesaugiai ar gresia pavojus, skambinkite 112.")}</p>
        </div>
      </Sheet>
      <Sheet open={open === "report"} onClose={() => setOpen(null)} title={tr("Pranešti apie problemą")}>
        <fieldset className="grid gap-2">
          <legend className="sr-only">{tr("Priežastis")}</legend>
          {REASONS.map((r) => (
            <label key={r} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] px-4 py-3 ${reason === r ? "border-brand bg-brand-soft" : "border-line"}`}>
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="h-5 w-5 accent-[var(--brand)]" />
              {tr(r)}
            </label>
          ))}
        </fieldset>
        <label htmlFor="rep-details" className="label mt-4">
          {tr("Papildoma informacija (nebūtina)")}
        </label>
        <textarea id="rep-details" className="field min-h-20" maxLength={400} value={details} onChange={(e) => setDetails(e.target.value)} />
        <button className="btn-primary mt-4 w-full" onClick={doReport} disabled={busy}>
          {tr("Siųsti pranešimą")}
        </button>
        <p className="mt-3 text-[14px] text-muted">{tr("Žmogus nesužinos, kas pranešė.")}</p>
      </Sheet>
      <Sheet open={open === "block"} onClose={() => setOpen(null)} title={tr("Užblokuoti šį žmogų?")}>
        <p className="text-muted">{tr("Nematysite vienas kito prašymų ir negalėsite susirašinėti. Jei šis žmogus dabar jums padeda, pagalba bus atšaukta.")}</p>
        <button className="btn mt-5 w-full bg-danger text-white" onClick={doBlock} disabled={busy}>
          <Ban size={20} aria-hidden />{" "}{tr("Užblokuoti")}
        </button>
        <button className="btn-ghost mt-2 w-full" onClick={() => setOpen(null)}>
          {tr("Atšaukti")}
        </button>
      </Sheet>
    </>
  );
}
