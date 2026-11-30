// Guardian consent for 14-17 year olds.
//  POST {action:"send"}  (user JWT)            -> emails a one-time consent link to the caller's guardian
//  POST {action:"confirm", token, consent, version} -> records consent / refusal (from the email link page)
import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { SITE_URL, admin, cors, emailLayout, json, sendEmail } from "../_shared/util.ts";

const btn = (href: string, text: string) =>
  `<a href="${href}" style="display:inline-block;background:#22704f;color:#fff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:14px">${text}</a>`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: { action?: string; token?: string; consent?: boolean; version?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const db = admin();

  if (body.action === "send") {
    const jwt = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });
    const { data: u } = await userClient.auth.getUser(jwt);
    if (!u.user) return json({ error: "not_authenticated" }, 401);

    const { data: pp } = await db.from("profile_private").select("guardian_email, guardian_confirmed").eq("id", u.user.id).maybeSingle();
    const { data: p } = await db.from("profiles").select("display_name").eq("id", u.user.id).maybeSingle();
    if (!pp?.guardian_email || pp.guardian_confirmed) return json({ ok: true });

    const { data: token, error } = await db.rpc("issue_guardian_token", { p_user: u.user.id });
    if (error) return json({ error: error.message.includes("rate_limited") ? "rate_limited" : "failed" }, 429);

    const link = `${SITE_URL}/globejas?t=${encodeURIComponent(token as string)}`;
    const name = (p?.display_name ?? "Jūsų vaikas").replace(/[<>&"']/g, "");
    await sendEmail(
      pp.guardian_email,
      `${name} nori padėti kaimynams: reikia jūsų sutikimo`,
      emailLayout(
        "Reikia jūsų sutikimo",
        `<p style="line-height:1.55">${name} užsiregistravo programėlėje „Pagalba šalia“, kur kaimynai prašo nedidelės pagalbos (nupirkti, atnešti),
         ir nurodė jūsų el. paštą kaip tėvų ar globėjo.</p>
         <p style="line-height:1.55">Jaunesni nei 18 m. gali tik padėti paprastais darbais, pokalbyje siųsti tik paruoštas žinutes, o pagalbą palikti prie durų.
         Kai vaikas sutiks padėti, gausite laišką.</p>
         <p style="margin:24px 0">${btn(link, "Peržiūrėti ir atsakyti")}</p>
         <p style="font-size:13px;color:#5c6a62">Nuoroda galioja 72 valandas.</p>`,
      ),
    );
    return json({ ok: true });
  }

  if (body.action === "confirm") {
    if (!body.token || typeof body.consent !== "boolean") return json({ error: "bad_request" }, 400);
    const { error } = await db.rpc("confirm_guardian", { p_token: body.token, p_consent: body.consent, p_version: body.version ?? "unknown" });
    if (error) return json({ error: "invalid_token" }, 400);
    return json({ ok: true });
  }

  return json({ error: "unknown_action" }, 400);
});
