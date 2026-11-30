// Database Webhook target (tables: requests INSERT/UPDATE, messages INSERT).
// Sends web push notifications and the guardian email when a minor accepts a request.
// Protect with header  x-webhook-secret: <WEBHOOK_SECRET>  (set it in the webhook config).
import webpush from "npm:web-push@3.6.7";
import { SITE_URL, admin, emailLayout, json, sendEmail } from "../_shared/util.ts";

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:info@example.com",
  Deno.env.get("NEXT_PUBLIC_VAPID_PUBLIC_KEY") ?? Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

const CATEGORY: Record<string, string> = { shop: "Parduotuvė / vaistinė", carry: "Nunešti / atnešti", car: "Automobilis", fix: "Remontas / siuvimas", other: "Kita" };
type Sub = { endpoint: string; p256dh: string; auth: string };
type Payload = { type: "INSERT" | "UPDATE" | "DELETE"; table: string; record: Record<string, unknown>; old_record: Record<string, unknown> | null };

const db = admin();

async function push(subs: Sub[], msg: { title: string; body: string; url: string; tag?: string }) {
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 3600 });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      }
    }),
  );
}
async function subsOf(userId: string | null): Promise<Sub[]> {
  if (!userId) return [];
  const { data } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").eq("user_id", userId);
  return data ?? [];
}
const isMinor = (birth: string) => {
  const b = new Date(birth + "T00:00:00Z"), n = new Date();
  let a = n.getUTCFullYear() - b.getUTCFullYear();
  if (n.getUTCMonth() < b.getUTCMonth() || (n.getUTCMonth() === b.getUTCMonth() && n.getUTCDate() < b.getUTCDate())) a--;
  return a < 18;
};

Deno.serve(async (req) => {
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) return json({ error: "forbidden" }, 403);
  const p = (await req.json()) as Payload;
  const r = p.record;

  if (p.table === "requests" && p.type === "INSERT") {
    const { data } = await db.rpc("push_targets_for_request", { p_request: r.id });
    const text = String(r.body ?? "");
    await push((data ?? []) as Sub[], {
      title: `${r.urgency === "now" ? "Skubu: " : ""}kaimynui šalia reikia pagalbos`,
      body: `${CATEGORY[String(r.category)] ?? ""}: ${text.length > 90 ? text.slice(0, 90) + "…" : text}`,
      url: "/padeti",
      tag: `req-${r.id}`,
    });
  }

  if (p.table === "requests" && p.type === "UPDATE" && p.old_record) {
    const before = p.old_record.status, after = r.status;
    const url = `/prasymas/${r.id}`;
    if (before === "open" && after === "accepted") {
      const { data: helper } = await db.from("profiles").select("display_name").eq("id", r.helper_id).maybeSingle();
      await push(await subsOf(r.author_id as string), { title: "Kaimynas atsiliepė!", body: `${helper?.display_name ?? "Kaimynas"} ateina padėti.`, url, tag: `req-${r.id}` });
      // Guardian email when a minor accepts.
      const { data: pp } = await db.from("profile_private").select("birth_date, guardian_email").eq("id", r.helper_id).maybeSingle();
      if (pp?.guardian_email && isMinor(pp.birth_date)) {
        const when = new Date().toLocaleString("lt-LT", { timeZone: "Europe/Vilnius" });
        await sendEmail(
          pp.guardian_email,
          "Jūsų vaikas sutiko padėti kaimynui",
          emailLayout(
            "Jūsų vaikas sutiko padėti",
            `<p style="line-height:1.55">${when} ${helper?.display_name ?? "jūsų vaikas"} programėlėje „Pagalba šalia“ sutiko padėti:
             <b>${CATEGORY[String(r.category)] ?? ""}</b>.</p>
             <p style="line-height:1.55">Primename: pagalbą reikia palikti prie durų, į butą neiti. Pasiteiraukite vaiko, kur jis eina.</p>
             <p style="font-size:13px;color:#5c6a62">Sutikimą galite atšaukti parašę mums arba per nuorodą pirmame laiške. ${SITE_URL ? `${SITE_URL}/saugumas` : ""}</p>`,
          ),
        ).catch(() => undefined);
      }
    } else if (before === "accepted" && after === "open") {
      await push(await subsOf(r.author_id as string), { title: "Kaimynas negalės padėti", body: "Jūsų prašymas vėl matomas kitiems kaimynams.", url });
    } else if (before === "accepted" && after === "cancelled") {
      await push(await subsOf(p.old_record.helper_id as string), { title: "Prašymas atšauktas", body: "Pagalbos nebereikia. Ačiū, kad norėjote padėti!", url: "/padeti" });
    } else if (before === "accepted" && after === "done") {
      await push(await subsOf(r.helper_id as string), { title: "Jums padėkojo! 💚", body: String(r.thanks_note ?? "Ačiū, kad padėjote."), url });
    }
  }

  if (p.table === "messages" && p.type === "INSERT") {
    const { data: rq } = await db.from("requests").select("author_id, helper_id").eq("id", r.request_id).maybeSingle();
    if (rq) {
      const to = r.sender_id === rq.author_id ? rq.helper_id : rq.author_id;
      // Free text is not shown on the lock screen; presets are harmless.
      await push(await subsOf(to), { title: "Nauja žinutė", body: r.kind === "preset" ? String(r.body) : "Atidarykite, kad perskaitytumėte.", url: `/prasymas/${r.request_id}`, tag: `chat-${r.request_id}` });
    }
  }

  return json({ ok: true });
});
