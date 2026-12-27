"use client";

import type { Api, LatLng } from "./types";
import { tr } from "@/lib/i18n";

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

function whereAmI(): Promise<LatLng | null> {
  return new Promise((res) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition((x) => res({ lat: x.coords.latitude, lng: x.coords.longitude }), () => res(null), { timeout: 15000, maximumAge: 600000 })
      : res(null),
  );
}

export type PushResult = "ok" | "denied" | "no-place";

export function pushResultText(r: PushResult): string {
  if (r === "ok") return tr("Pranešimai įjungti. Tuoj gausite pirmąjį.");
  if (r === "denied") return tr("Pranešimai neleisti naršyklės nustatymuose.");
  return tr("Įjungta, bet nežinome, kur esate, todėl apie prašymus šalia nepranešime. Leiskite vietą ir įjunkite dar kartą.");
}

/**
 * Subscribe this device. Must start from a tap, and the permission is asked before anything slow: phones refuse the
 * question once too much time has passed since the tap. The place (stored snapped to ~250 m) decides which requests
 * nearby are announced; without it only news about the member's own requests arrives.
 */
export async function enablePush(api: Api): Promise<PushResult> {
  if (!pushSupported()) return "denied";
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const [area, key] = await Promise.all([whereAmI(), api.pushKey()]);
  if (!key) throw new Error("push_not_configured");
  if (!(await navigator.serviceWorker.getRegistration())) await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  // A leftover subscription may belong to an older key; start clean.
  const old = await reg.pushManager.getSubscription();
  if (old) {
    await api.deletePush(old.endpoint).catch(() => undefined);
    await old.unsubscribe();
  }
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
  try {
    await api.savePush(sub.toJSON(), area);
  } catch (e) {
    await sub.unsubscribe(); // never look switched on when the server does not know this phone
    throw e;
  }
  return area ? "ok" : "no-place";
}

export async function disablePush(api: Api): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await api.deletePush(sub.endpoint).catch(() => undefined);
  await sub.unsubscribe();
}
