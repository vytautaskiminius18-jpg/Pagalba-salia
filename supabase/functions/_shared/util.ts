// Shared helpers for Edge Functions (Deno).
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

export const SITE_URL = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");

export const cors = {
  "Access-Control-Allow-Origin": SITE_URL || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

/** Service-role client: bypasses RLS. Use only for the narrow calls below, never return raw rows. */
export function admin() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Sends an email via Resend (https://resend.com). Set RESEND_API_KEY and EMAIL_FROM. */
export async function sendEmail(to: string, subject: string, html: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!key || !from) throw new Error("email_not_configured");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!res.ok) throw new Error(`email_failed_${res.status}`);
}

export function emailLayout(title: string, body: string) {
  return `<!doctype html><html lang="lt"><body style="margin:0;background:#f7f5f0;font-family:Arial,sans-serif;color:#1b2620">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<div style="font-weight:bold;font-size:18px;color:#22704f;margin-bottom:20px">Pagalba šalia</div>
<div style="background:#fff;border:1px solid #e2ddd1;border-radius:20px;padding:28px">
<h1 style="font-size:22px;margin:0 0 14px">${title}</h1>${body}</div>
<p style="font-size:12px;color:#5c6a62;margin-top:18px">Gavote šį laišką, nes jūsų el. paštas nurodytas programėlėje „Pagalba šalia“.
Jei manote, kad tai klaida, tiesiog ignoruokite laišką.</p></div></body></html>`;
}
