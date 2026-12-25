/* Pagalba šalia service worker: offline shell + web push. Never caches API or personal data. */
importScripts("/push-i18n.js");

const CACHE = "ps-shell-v5";
const PREFS = "ps-prefs"; // the chosen language, written by the app (src/lib/i18n/index.ts)
const SHELL = ["/offline", "/icons/icon-192.png", "/brand/logo-photo.jpg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== PREFS).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, map tiles: always network
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/offline")));
    return;
  }
  // Static build assets are content-hashed: cache-first is safe.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
  }
});

async function deviceLang() {
  try {
    const hit = await caches.match("/__lang", { cacheName: PREFS });
    return hit ? await hit.text() : "lt";
  } catch {
    return "lt";
  }
}

self.addEventListener("push", (e) => {
  let data = {};
  try {
    data = e.data ? e.data.json() : {};
  } catch {
    data = { body: e.data && e.data.text() };
  }
  // Sound and vibration follow the user's settings (Mano > Pranešimai), sent by the server in the payload.
  // Urgent news and news about the user's own request stay on screen until tapped.
  const sound = data.sound !== false;
  const vibrate = data.vibrate !== false;
  const urgent = data.urgent === true;
  e.waitUntil(
    deviceLang().then((lang) => {
      const shown = self.psPush(data.title || "Pagalba šalia", data.body || "", lang);
      return self.registration.showNotification(shown.title, {
        body: shown.body,
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-96.png",
        tag: data.tag,
        renotify: !!data.tag && sound, // a new message in the same chat rings again
        silent: !sound,
        vibrate: vibrate ? (urgent ? [300, 120, 300, 120, 300] : [180, 90, 180]) : [],
        requireInteraction: urgent || data.own === true,
        data: { url: data.url || "/namai" },
        lang,
      });
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/namai";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if ("focus" in c) return c.navigate(url).then((w) => (w || c).focus());
      return self.clients.openWindow(url);
    }),
  );
});
