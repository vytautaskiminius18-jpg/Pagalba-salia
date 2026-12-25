"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Dices, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { SelfieSheet } from "@/components/SelfieSheet";
import { AvatarArt } from "@/components/AvatarArt";
import { Switch } from "@/components/Switch";
import { Avatar, Spinner } from "@/components/ui";
import { AVATAR_PARTS, BACKGROUND, CLOTHES, DEFAULT_AVATAR, EYES, HAIRS, SKINS, avatarFromPhoto, decodeAvatar, encodeAvatar, randomAvatar } from "@/lib/avatar";
import { errorText } from "@/lib/constants";
import { firstName } from "@/lib/format";
import { tr } from "@/lib/i18n";

const SWATCHES: Record<string, string[]> = { skin: SKINS, hairColor: HAIRS, eyes: EYES, outfitColor: CLOTHES, background: BACKGROUND };

const choose = (parts: number[], i: number, v: number) => parts.map((x, j) => (j === i ? v : x));

function Editor() {
  const { api, me, refreshMe, toast } = useApp();
  const router = useRouter();
  const [parts, setParts] = useState<number[]>(() => decodeAvatar(me?.avatar) ?? DEFAULT_AVATAR);
  const [visible, setVisible] = useState(me?.avatarVisible ?? true);
  const [tab, setTab] = useState(0);
  const [selfie, setSelfie] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!me) return <Spinner />;

  const store = async (code: string | null, ok: string) => {
    setBusy(true);
    try {
      await api.setAvatar(code, visible);
      await refreshMe();
      toast(ok);
      router.push("/mano");
    } catch (e) {
      toast(errorText(e), "error");
      setBusy(false);
    }
  };
  const part = AVATAR_PARTS[tab];
  const pick = (i: number, v: number) => setParts((p) => choose(p, i, v));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[30px] leading-tight font-bold">{tr("Mano avataras")}</h1>
        <p className="mt-1 text-[17px] text-muted">{tr("Susikurkite į save panašų portretą.")}</p>
      </div>

      <div className="flex items-center justify-center gap-4">
        <AvatarArt parts={parts} size={148} />
        <div className="grid gap-2.5">
          <button type="button" className="btn-secondary px-4" onClick={() => setSelfie(true)}>
            <Camera size={22} className="shrink-0" aria-hidden /> {tr("Pagal asmenukę")}
          </button>
          <button type="button" className="btn-secondary px-4" onClick={() => setParts(randomAvatar())}>
            <Dices size={22} className="shrink-0" aria-hidden /> {tr("Atsitiktinis")}
          </button>
        </div>
      </div>

      <div>
        <div role="tablist" aria-label={tr("Mano avataras")} className="flex flex-wrap gap-2">
          {AVATAR_PARTS.map((p, i) => (
            <button key={p.key} type="button" role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`min-h-11 rounded-full px-4 text-[16px] font-bold ${tab === i ? "bg-ink text-bg" : "bg-surface-2 text-ink"}`}>
              {tr(p.label)}
            </button>
          ))}
        </div>
        <div role="tabpanel" aria-label={tr(part.label)} className="mt-4 flex min-h-[164px] flex-wrap content-start gap-3">
          {Array.from({ length: part.count }, (_, v) => (
            <button
              key={`${part.key}${v}`}
              type="button"
              aria-pressed={parts[tab] === v}
              aria-label={`${tr(part.label)} ${v + 1}`}
              onClick={() => pick(tab, v)}
              className={`grid h-fit place-items-center rounded-full p-1 ${parts[tab] === v ? "ring-4 ring-brand" : "ring-2 ring-line hover:ring-brand/50"}`}
            >
              {SWATCHES[part.key] ? (
                <span className="block h-12 w-12 rounded-full" style={{ background: SWATCHES[part.key][v] }} />
              ) : (
                <AvatarArt parts={choose(parts, tab, v)} size={68} />
              )}
            </button>
          ))}
        </div>
      </div>

      <SelfieSheet
        open={selfie}
        onClose={() => setSelfie(false)}
        onPhoto={(px) => {
          setParts((p) => avatarFromPhoto(px, p));
          setTab(0);
          setSelfie(false);
          toast(tr("Spalvos parinktos. Dabar pasirinkite veidą ir šukuoseną."));
        }}
      />

      <section className="overflow-hidden rounded-3xl border-2 border-line bg-surface">
        <Switch on={visible} label={tr("Rodyti avatarą kitiems")} sub={tr("Išjungus avatarą matysite tik jūs")} onChange={setVisible} />
        <div className="flex items-center gap-3 border-t border-line px-4 py-3">
          <Avatar name={me.name} size={44} code={visible ? encodeAvatar(parts) : null} />
          <p className="text-[16px]">
            <span className="block text-muted">{tr("Kaimynai matys taip:")}</span>
            <b>{firstName(me.name)}</b>
          </p>
        </div>
      </section>

      <div className="space-y-2">
        <button type="button" className="btn-primary btn-big w-full" disabled={busy} onClick={() => store(encodeAvatar(parts), tr("Avataras išsaugotas."))}>
          <Save size={22} aria-hidden /> {tr("Išsaugoti")}
        </button>
        {me.avatar && (
          <button type="button" className="btn-ghost w-full" disabled={busy} onClick={() => store(null, tr("Avataras ištrintas."))}>
            <Trash2 size={19} aria-hidden /> {tr("Ištrinti avatarą")}
          </button>
        )}
      </div>

      <p className="text-center text-[14px] text-muted">
        {tr("Piešinių autorius")}:{" "}
        <a className="underline" href="https://www.johanmelin.com" target="_blank" rel="noopener noreferrer">Johan Melin</a>, ToonHead,{" "}
        <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>{" "}
        ({tr("pakeista")})
      </p>
    </div>
  );
}

export default function AvatarPage() {
  return (
    <AppShell back={{ href: "/mano", label: tr("Atgal") }}>
      <Editor />
    </AppShell>
  );
}
