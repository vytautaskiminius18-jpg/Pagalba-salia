"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dices, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { AvatarArt } from "@/components/AvatarArt";
import { Switch } from "@/components/Switch";
import { Avatar, Spinner } from "@/components/ui";
import { AVATAR_PARTS, BACKGROUND, CLOTHES, DEFAULT_AVATAR, HAIR_COLOR, SKIN, decodeAvatar, encodeAvatar, randomAvatar } from "@/lib/avatar";
import { errorText } from "@/lib/constants";
import { firstName } from "@/lib/format";
import { tr } from "@/lib/i18n";

const SWATCHES: Record<string, string[]> = { skin: SKIN, hairColor: HAIR_COLOR, clothes: CLOTHES, background: BACKGROUND };

function Editor() {
  const { api, me, refreshMe, toast } = useApp();
  const router = useRouter();
  const [parts, setParts] = useState<number[]>(() => decodeAvatar(me?.avatar) ?? DEFAULT_AVATAR);
  const [visible, setVisible] = useState(me?.avatarVisible ?? true);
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
  const pick = (i: number, v: number) => setParts((p) => p.map((x, j) => (j === i ? v : x)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[30px] leading-tight font-bold">{tr("Mano avataras")}</h1>
        <p className="mt-1 text-[17px] text-muted">{tr("Susikurkite savo piešinuką. Nuotraukos nereikia.")}</p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <AvatarArt parts={parts} size={176} />
        <button type="button" className="btn-secondary" onClick={() => setParts(randomAvatar())}>
          <Dices size={22} aria-hidden /> {tr("Atsitiktinis")}
        </button>
      </div>

      {AVATAR_PARTS.map((part, i) => (
        <fieldset key={part.key}>
          <legend className="mb-2 text-[19px] font-bold">{tr(part.label)}</legend>
          <div className="flex flex-wrap gap-2.5">
            {Array.from({ length: part.count }, (_, v) => {
              const on = parts[i] === v;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${tr(part.label)} ${v + 1}`}
                  onClick={() => pick(i, v)}
                  className={`grid place-items-center rounded-full p-1 ${on ? "ring-4 ring-brand" : "ring-2 ring-line hover:ring-brand/50"}`}
                >
                  {SWATCHES[part.key] ? (
                    <span className="block h-11 w-11 rounded-full" style={{ background: SWATCHES[part.key][v] }} />
                  ) : (
                    <AvatarArt parts={parts.map((x, j) => (j === i ? v : x))} size={64} />
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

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
