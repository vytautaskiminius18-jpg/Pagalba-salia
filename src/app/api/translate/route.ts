import { createClient } from "@supabase/supabase-js";
import { LANGS } from "@/lib/i18n";

/**
 * Translates a request text with DeepL. Signed-in users only. The key (DEEPL_API_KEY, set in Vercel) stays
 * on the server. Without a key the app shows a Google Translate link instead and never calls this.
 * Texts are not logged or stored.
 */
const MAX_PER_10_MIN = 30; // best effort per server instance; DeepL's own monthly limit is the hard stop
const hits = new Map<string, number[]>();

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const key = process.env.DEEPL_API_KEY, url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key || !url || !anon) return fail("not_configured", 501);

  const jwt = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!jwt) return fail("not_authenticated", 401);
  const { data } = await createClient(url, anon, { auth: { persistSession: false } }).auth.getUser(jwt);
  if (!data.user) return fail("not_authenticated", 401);

  const body = (await req.json().catch(() => null)) as { text?: unknown; to?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 500 || !LANGS.some((l) => l.code === body?.to)) return fail("bad_request", 400);

  const now = Date.now();
  const mine = (hits.get(data.user.id) ?? []).filter((t) => now - t < 600_000);
  if (mine.length >= MAX_PER_10_MIN) return fail("rate_limited", 429);
  if (hits.size > 5000) hits.clear();
  hits.set(data.user.id, [...mine, now]);

  try {
    const res = await fetch(`https://${key.endsWith(":fx") ? "api-free" : "api"}.deepl.com/v2/translate`, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: [text], target_lang: body!.to === "en" ? "EN-GB" : String(body!.to).toUpperCase() }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return fail("translate_failed", 502);
    const out = (await res.json()) as { translations?: { text: string }[] };
    return out.translations?.[0] ? Response.json({ text: out.translations[0].text }) : fail("translate_failed", 502);
  } catch {
    return fail("translate_failed", 502);
  }
}
