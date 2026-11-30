"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Lock, Send } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { timeLabel } from "@/lib/format";
import { useApp } from "./AppProvider";
import { errorText } from "@/lib/constants";

/** Must match preset_messages.text_lt in supabase/schema.sql exactly. */
export const PRESETS = ["Einu padėti", "Būsiu per 10 minučių", "Jau esu prie durų", "Palikau prie durų", "Ačiū!", "Nepavyko, atsiprašau"];

export function Chat({ requestId, messages, canWrite, freeText, otherName }: { requestId: string; messages: ChatMessage[]; canWrite: boolean; freeText: boolean; otherName: string }) {
  const { api, me, toast } = useApp();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  const send = async (kind: "text" | "preset", body: string) => {
    if (!body.trim() || busy) return;
    setBusy(true);
    try {
      await api.sendMessage(requestId, kind, body.trim());
      if (kind === "text") setText("");
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send("text", text);
  };

  return (
    <section className="card p-0" aria-label="Pokalbis">
      <div className="border-b border-line px-5 py-3.5">
        <h2 className="text-[18px] font-bold">Pokalbis <span className="font-normal text-muted">· {otherName}</span></h2>
      </div>
      <div className="max-h-[380px] min-h-32 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
        {!messages.length && <p className="py-6 text-center text-muted">Žinučių dar nėra. Parašykite, kada ateisite.</p>}
        {messages.map((m) => {
          const mine = m.senderId === me?.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-3xl px-4 py-2.5 ${mine ? "rounded-br-lg bg-brand text-on-brand" : "rounded-bl-lg bg-surface-2"}`}>
                <p className="text-[16px] break-words whitespace-pre-wrap">{m.body}</p>
                <p className={`mt-0.5 text-right text-[12px] ${mine ? "text-on-brand/75" : "text-muted"}`}>{timeLabel(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {canWrite && (
        <div className="border-t border-line px-4 py-4">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {PRESETS.map((p) => (
              <button key={p} className="chip min-h-10 shrink-0 py-1.5 text-[15px]" onClick={() => send("preset", p)} disabled={busy}>
                {p}
              </button>
            ))}
          </div>
          {freeText ? (
            <form onSubmit={submit} className="mt-3 flex gap-2">
              <label htmlFor="msg" className="sr-only">
                Žinutė
              </label>
              <input id="msg" className="field" maxLength={500} placeholder="Parašykite žinutę…" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
              <button className="btn-primary aspect-square shrink-0 px-0" aria-label="Siųsti" disabled={busy || !text.trim()}>
                <Send size={20} aria-hidden />
              </button>
            </form>
          ) : (
            <p className="mt-3 flex items-start gap-2 text-[14px] text-muted">
              <Lock size={15} className="mt-0.5 shrink-0" aria-hidden />
              Pokalbyje dalyvauja jaunesnis nei 18 metų žmogus, todėl galima siųsti tik paruoštas žinutes.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
