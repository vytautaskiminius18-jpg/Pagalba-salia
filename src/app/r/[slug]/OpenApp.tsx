"use client";

import { useEffect } from "react";
import { tr } from "@/lib/i18n";

/** Sends the visitor on to the app at once; the picture and button remain if that is slow. */
export function OpenApp({ image, alt }: { image: string; alt: string }) {
  useEffect(() => {
    window.location.replace("/");
  }, []);
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 p-4">
      <a href="/">
        <img src={image} alt={alt} width={1200} height={630} className="h-auto w-full rounded-3xl" />
      </a>
      <a href="/" className="btn-primary w-full text-[19px]">
        {tr("Atidaryti")}
      </a>
    </main>
  );
}
