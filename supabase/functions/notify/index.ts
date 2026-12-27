// Called by database triggers (supabase/pranesimai.sql): requests INSERT/UPDATE, messages INSERT, push_subscriptions INSERT.
// Sends web push notifications and the guardian email when a minor offers to help.
// The shared secret and the VAPID key pair live in the push_config table (service role only); the pair is made here once.
//
// Flow (schema rev. 3): open -> offered -> accepted -> delivered -> done. Timers in tick_requests()
// (offer timeout, "did the helper come?", auto-close, planned publication) change rows, and those
// UPDATEs arrive here like any other change.
import webpush from "npm:web-push@3.6.7";
import { SITE_URL, admin, emailLayout, json, sendEmail } from "../_shared/util.ts";

const CATEGORY: Record<string, string> = {
  shop: "Parduotuvė", pharmacy: "Vaistinė", ride: "Nuvežti", carry: "Panešti", car: "Automobilis", fix: "Buitis", other: "Kita",
};
type Sub = { endpoint: string; p256dh: string; auth: string; sound?: boolean; vibrate?: boolean };
type Payload = { type: "INSERT" | "UPDATE" | "SETUP"; table: string; record: Record<string, unknown>; old_record: Record<string, unknown> | null };
type Msg = { title: string; body: string; url: string; tag?: string; urgent?: boolean; own?: boolean };

const db = admin();

type Config = { webhook_secret: string; vapid_public: string | null; vapid_private: string | null };
async function config(): Promise<Config | null> {
  const { data } = await db.from("push_config").select("webhook_secret, vapid_public, vapid_private").eq("id", true).maybeSingle();
  return data as Config | null;
}
/** Makes the key pair once. A second caller at the same moment changes nothing and reads the first one's keys. */
async function withKeys(c: Config): Promise<{ publicKey: string; privateKey: string }> {
  if (!c.vapid_public || !c.vapid_private) {
    const k = webpush.generateVAPIDKeys();
    const { error } = await db.from("push_config").update({ vapid_public: k.publicKey, vapid_private: k.privateKey }).eq("id", true).is("vapid_public", null);
    if (error) throw error;
    c = (await config())!;
  }
  return { publicKey: c.vapid_public!, privateKey: c.vapid_private! };
}
let vapid = { subject: "", publicKey: "", privateKey: "" };

/** Only the phone makers' own push services: a member must not be able to point the server at another address. */
const PUSH_HOSTS = /(^|\.)(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

async function push(subs: Sub[], msg: Msg) {
  await Promise.all(
    subs.map(async (s) => {
      try {
        if (!PUSH_HOSTS.test(new URL(s.endpoint).hostname)) return;
        const payload = { ...msg, sound: s.sound !== false, vibrate: s.vibrate !== false };
        const d = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
          TTL: msg.urgent ? 3600 : 6 * 3600,
          urgency: msg.urgent || msg.own ? "high" : "normal",
          vapidDetails: vapid,
        });
        const res = await fetch(d.endpoint, { method: d.method, headers: d.headers as Record<string, string>, body: d.body, redirect: "error", signal: AbortSignal.timeout(10000) });
        await res.body?.cancel();
        if (res.status === 404 || res.status === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        else if (!res.ok) console.error("push refused", new URL(s.endpoint).host, res.status);
      } catch (e) {
        console.error("push failed", (e as Error).message);
      }
    }),
  );
}
/** Devices of one user. kind "own" (their own request/help) always goes; "message" respects the switch. */
async function subsOf(userId: unknown, kind: "own" | "message" = "own"): Promise<Sub[]> {
  if (!userId) return [];
  const { data } = await db.rpc("push_targets_for_user", { p_user: userId, p_kind: kind });
  return (data ?? []) as Sub[];
}
async function nameOf(userId: unknown): Promise<string> {
  if (!userId) return "Kaimynas";
  const { data } = await db.from("profiles").select("display_name").eq("id", userId).maybeSingle();
  return (data?.display_name as string | undefined)?.split(/\s+/)[0] ?? "Kaimynas";
}
const isMinor = (birth: string) => {
  const b = new Date(birth + "T00:00:00Z"), n = new Date();
  let a = n.getUTCFullYear() - b.getUTCFullYear();
  if (n.getUTCMonth() < b.getUTCMonth() || (n.getUTCMonth() === b.getUTCMonth() && n.getUTCDate() < b.getUTCDate())) a--;
  return a < 18;
};

async function notifyNearby(r: Record<string, unknown>) {
  const { data } = await db.rpc("push_targets_for_request", { p_request: r.id });
  const text = String(r.body ?? "");
  const where = r.trip_city ? ` · į ${r.trip_city}` : "";
  await push((data ?? []) as Sub[], {
    title: `${r.urgency === "now" ? "Skubu: " : ""}kaimynui šalia reikia pagalbos`,
    body: `${CATEGORY[String(r.category)] ?? ""}${where}: ${text.length > 90 ? text.slice(0, 90) + "…" : text}`,
    url: "/padeti",
    tag: `req-${r.id}`,
    urgent: r.urgency === "now",
  });
}

Deno.serve(async (req) => {
  const given = req.headers.get("x-webhook-secret");
  const c = given ? await config() : null;
  if (!c || given !== c.webhook_secret) return json({ error: "forbidden" }, 403);
  vapid = { subject: SITE_URL || "https://pagalba-salia-k1w2.vercel.app", ...(await withKeys(c)) };
  const p = (await req.json()) as Payload;
  const r = p.record;

  if (p.table === "requests" && p.type === "INSERT" && r.published_at) await notifyNearby(r);

  if (p.table === "requests" && p.type === "UPDATE" && p.old_record) {
    const o = p.old_record;
    const before = o.status, after = r.status;
    const url = `/prasymas/${r.id}`;
    const tag = `req-${r.id}`;

    // planned request became visible, or the author widened the search
    if (after === "open" && ((!o.published_at && r.published_at) || Number(r.radius_m) > Number(o.radius_m))) await notifyNearby(r);

    if (before === "open" && after === "offered") {
      const helper = await nameOf(r.helper_id);
      await push(await subsOf(r.author_id), { title: `${helper} siūlosi padėti`, body: "Pasikalbėkite ir patvirtinkite, jei tinka. Tik tada jis pamatys jūsų adresą.", url, tag, own: true });
      // Guardian email when a minor offers to help.
      const { data: pp } = await db.from("profile_private").select("birth_date, guardian_email").eq("id", r.helper_id).maybeSingle();
      if (pp?.guardian_email && isMinor(pp.birth_date)) {
        const when = new Date().toLocaleString("lt-LT", { timeZone: "Europe/Vilnius" });
        await sendEmail(
          pp.guardian_email,
          "Jūsų vaikas pasisiūlė padėti kaimynui",
          emailLayout(
            "Jūsų vaikas pasisiūlė padėti",
            `<p style="line-height:1.55">${when} ${helper} programėlėje „Pagalba šalia“ pasisiūlė padėti:
             <b>${CATEGORY[String(r.category)] ?? ""}</b>.</p>
             <p style="line-height:1.55">Primename: pagalbą reikia palikti prie durų, į butą neiti. Pasiteiraukite vaiko, kur jis eina.</p>
             <p style="font-size:13px;color:#62594f">Sutikimą galite atšaukti parašę mums arba per nuorodą pirmame laiške. ${SITE_URL ? `${SITE_URL}/saugumas` : ""}</p>`,
          ),
        ).catch(() => undefined);
      }
    } else if (before === "offered" && after === "accepted") {
      await push(await subsOf(r.helper_id), { title: `${await nameOf(r.author_id)} patvirtino jūsų pagalbą`, body: "Dabar matote adresą. Ačiū, kad padedate!", url, tag, own: true });
    } else if (before === "offered" && after === "open") {
      // declined by the author, or the offer timed out (the helper released it themselves otherwise)
      const declined = Array.isArray(r.declined_helpers) && (r.declined_helpers as string[]).includes(String(o.helper_id));
      const timedOut = !declined && o.offered_at && Date.now() - new Date(String(o.offered_at)).getTime() > 55 * 60000;
      if (declined || timedOut)
        await push(await subsOf(o.helper_id), {
          title: "Pasiūlymas nebegalioja",
          body: declined ? "Šį kartą kaimynas pasirinko kitą padėjėją. Ačiū, kad norėjote padėti!" : "Kaimynas laiku nepatvirtino. Ačiū, kad norėjote padėti!",
          url: "/padeti",
          own: true,
        });
      else await push(await subsOf(r.author_id), { title: "Kaimynas atšaukė pasiūlymą", body: "Jūsų prašymas vėl matomas kitiems kaimynams.", url, own: true });
    } else if ((before === "accepted" || before === "delivered") && after === "open") {
      const declined = Array.isArray(r.declined_helpers) && (r.declined_helpers as string[]).includes(String(o.helper_id));
      if (declined) await push(await subsOf(o.helper_id), { title: "Pagalbos nebereikia", body: "Kaimynas ieško kito padėjėjo. Adreso nebematote.", url: "/padeti", own: true });
      else await push(await subsOf(r.author_id), { title: "Kaimynas negalės padėti", body: "Jūsų prašymas vėl matomas kitiems kaimynams.", url, own: true });
    } else if (before === "accepted" && after === "delivered") {
      await push(await subsOf(r.author_id), { title: "Ar gavote pagalbą?", body: `${await nameOf(r.helper_id)} pažymėjo, kad jau padėjo. Patvirtinkite, ir prašymas užsidarys.`, url, tag, own: true });
    } else if (after === "accepted" && !o.check_asked_at && r.check_asked_at) {
      await push(await subsOf(r.author_id), { title: `Ar ${await nameOf(r.helper_id)} atėjo?`, body: "Atsakykite programėlėje: jei ne, paieškosime kito kaimyno.", url, tag, own: true });
    } else if (after === "cancelled" && o.helper_id && ["offered", "accepted", "delivered"].includes(String(before))) {
      await push(await subsOf(o.helper_id), { title: "Prašymas atšauktas", body: "Pagalbos nebereikia. Ačiū, kad norėjote padėti!", url: "/padeti", own: true });
    } else if (after === "done" && before !== "done") {
      await push(await subsOf(r.helper_id), { title: r.thanks_note ? "Jums padėkojo!" : "Pagalba baigta", body: String(r.thanks_note ?? "Ačiū, kad padėjote."), url, own: true });
    }
  }

  if (p.table === "push_subscriptions" && p.type === "INSERT") {
    const { data: sub } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").eq("id", r.id).maybeSingle();
    if (sub) await push([sub as Sub], { title: "Pranešimai veikia", body: "Pranešime, kai kaimynui šalia reikės pagalbos.", url: "/namai", tag: "welcome" });
  }

  if (p.table === "messages" && p.type === "INSERT") {
    const { data: rq } = await db.from("requests").select("author_id, helper_id").eq("id", r.request_id).maybeSingle();
    if (rq) {
      const to = r.sender_id === rq.author_id ? rq.helper_id : rq.author_id;
      // Free text is not shown on the lock screen; presets are harmless.
      await push(await subsOf(to, "message"), {
        title: `Žinutė nuo ${await nameOf(r.sender_id)}`,
        body: r.kind === "preset" ? String(r.body) : "Atidarykite, kad perskaitytumėte.",
        url: `/prasymas/${r.request_id}`,
        tag: `chat-${r.request_id}`,
      });
    }
  }

  return json({ ok: true });
});
