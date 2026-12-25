"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Lock } from "lucide-react";
import { tr } from "@/lib/i18n";
import { Sheet } from "./Sheet";

/** Live front camera with an oval guide. Hands a small 200x200 picture to `onPhoto`; nothing is stored or sent. */
export function SelfieSheet({ open, onClose, onPhoto }: { open: boolean; onClose: () => void; onPhoto: (px: Uint8ClampedArray) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"wait" | "on" | "error">("wait");
  const latest = useRef(onClose);
  latest.current = onClose;
  const close = useCallback(() => latest.current(), []);

  useEffect(() => {
    if (!open) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    setState("wait");
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        stream = s;
        if (stopped || !video.current) return s.getTracks().forEach((t) => t.stop());
        video.current.srcObject = s;
        await video.current.play();
        setState("on");
      } catch {
        if (!stopped) setState("error");
      }
    })();
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  const shoot = () => {
    const v = video.current;
    const c = document.createElement("canvas");
    c.width = c.height = 200;
    const g = c.getContext("2d");
    if (!v || !g || !v.videoWidth) return;
    const side = Math.min(v.videoWidth, v.videoHeight);
    g.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, 200, 200);
    onPhoto(g.getImageData(0, 0, 200, 200).data);
  };

  return (
    <Sheet open={open} onClose={close} title={tr("Nusifotografuokite")}>
      <p className="text-[16px] text-muted">{tr("Veidą laikykite ovale. Parinksime odos, plaukų ir drabužių spalvas, o kitką pakeisite patys.")}</p>
      {state === "error" ? (
        <p role="alert" className="mt-4 font-bold text-danger">
          {tr("Nepavyko įjungti kameros. Leiskite ją naršyklės nustatymuose.")}
        </p>
      ) : (
        <div className="relative mx-auto mt-4 aspect-square w-full max-w-[300px] overflow-hidden rounded-3xl bg-ink">
          <video ref={video} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden>
            <path d="M0 0h200v200H0zM62 88a38 57 0 0 0 76 0 38 57 0 0 0-76 0z" fill="#000" fillOpacity=".35" fillRule="evenodd" />
            <ellipse cx="100" cy="88" rx="38" ry="57" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="6 5" />
          </svg>
        </div>
      )}
      <p className="mt-3 flex items-center gap-2 text-[15px] text-muted">
        <Lock size={17} className="shrink-0" aria-hidden /> {tr("Nuotrauka neišsaugoma ir niekur nesiunčiama.")}
      </p>
      <button type="button" className="btn-primary btn-big mt-4 w-full" disabled={state !== "on"} onClick={shoot}>
        <Camera size={22} aria-hidden /> {tr("Fotografuoti")}
      </button>
    </Sheet>
  );
}
