"use client";

import type { NotificationPrefs } from "./types";
import { DEFAULT_PREFS } from "./constants";

const KEY = "ps_prefs";

/** Last known notification preferences on this device (for in-app sounds while the app is open). */
export function localPrefs(): NotificationPrefs {
  try {
    return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<NotificationPrefs>) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
export function rememberPrefs(p: NotificationPrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode */
  }
}

let ctx: AudioContext | null = null;

/** A short, soft two-tone "din-don". Plays only while the app is open (the phone plays its own sound for push). */
export function playChime(urgent = false) {
  const p = localPrefs();
  try {
    if (p.vibrate && "vibrate" in navigator) navigator.vibrate(urgent ? [300, 120, 300, 120, 300] : [180, 90, 180]);
  } catch {
    /* not supported */
  }
  if (!p.sound) return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = ctx ?? new AC();
    const t0 = ctx.currentTime;
    for (const [i, f] of [880, 660].entries()) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = t0 + i * 0.28;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.65);
    }
  } catch {
    /* audio blocked */
  }
}
