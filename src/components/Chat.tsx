"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Lock, Send } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { timeLabel } from "@/lib/format";
import { useApp } from "./AppProvider";
import { MeadowScene } from "./MeadowScene";
import { Avatar } from "./ui";
import { errorText } from "@/lib/constants";
import { tr } from "@/lib/i18n";

/** Must match preset_messages.text_lt in supabase/schema.sql exactly. */
export const PRESETS = ["Einu padėti", "Būsiu per 10 minučių", "Jau esu prie durų", "Palikau prie durų", "Ačiū!", "Nepavyko, atsiprašau"];

export function Chat({ requestId, messages, canWrite, freeText, otherName, otherAvatar }: { requestId: string; messages: ChatMessage[]; canWrite: boolean; freeText: boolean; otherName: string; otherAvatar?: string | null }) {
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
    <section className="card overflow-hidden p-0" aria-label={tr("Pokalbis")}>
      <div className="flex items-center gap-3 border-b border-line px-5 py-3">
        <Avatar name={otherName} size={40} code={otherAvatar} />
        <h2 className="text-[18px] font-bold">{tr("Pokalbis")}{" "}<span className="font-normal text-muted">· {otherName}</span></h2>
      </div>
      <div className="relative">
      <div className="absolute inset-0 overflow-hidden" aria-hidden>
        <MeadowScene backdrop className="h-full w-full opacity-60" />
      </div>
      <div className="relative max-h-[380px] min-h-64 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
        {!messages.length && <p className="mx-auto w-fit rounded-2xl bg-surface px-4 py-3 text-center text-ink shadow-sm">{tr("Žinučių dar nėra. Parašykite, kada ateisite.")}</p>}
        {messages.map((m) => {
          const mine = m.senderId === me?.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-3xl px-4 py-2.5 ${mine ? "rounded-br-lg bg-brand shadow-sm text-on-brand" : "rounded-bl-lg bg-surface shadow-sm"}`}>
                <p className="text-[16px] break-words whitespace-pre-wrap">{m.kind === "preset" ? tr(m.body) : m.body}</p>
                <p className={`mt-0.5 text-right text-[12px] ${mine ? "text-on-brand/75" : "text-muted"}`}>{timeLabel(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      </div>
      {canWrite && (
        <div className="border-t border-line px-4 py-4">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {PRESETS.map((p) => (
              <button key={p} className="chip min-h-10 shrink-0 py-1.5 text-[15px]" onClick={() => send("preset", p)} disabled={busy}>
                {tr(p)}
              </button>
            ))}
          </div>
          {freeText ? (
            <form onSubmit={submit} className="mt-3 flex gap-2">
              <label htmlFor="msg" className="sr-only">
                {tr("Žinutė")}
              </label>
              <input id="msg" className="field" maxLength={500} placeholder={tr("Parašykite žinutę…")} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
              <button className="btn-primary aspect-square shrink-0 px-0" aria-label={tr("Siųsti")} disabled={busy || !text.trim()}>
                <Send size={20} aria-hidden />
              </button>
            </form>
          ) : (
            <p className="mt-3 flex items-start gap-2 text-[14px] text-muted">
              <Lock size={15} className="mt-0.5 shrink-0" aria-hidden />
              {tr("Pokalbyje dalyvauja jaunesnis nei 18 metų žmogus, todėl galima siųsti tik paruoštas žinutes.")}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
