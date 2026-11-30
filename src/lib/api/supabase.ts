import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Api, ChatMessage, Me, MyRequest, NearbyRequest, RequestDetail } from "../types";
import { ageYears } from "../format";

const REQUEST_COLUMNS =
  "id, category, urgency, body, radius_m, status, created_at, accepted_at, done_at, thanks_note, author_id, helper_id, " +
  "author:profiles!requests_author_id_fkey(display_name), helper:profiles!requests_helper_id_fkey(display_name)";

type Row = Record<string, unknown> & {
  author?: { display_name: string } | null;
  helper?: { display_name: string } | null;
};

function toMyRequest(r: Row, uid: string): MyRequest {
  return {
    id: r.id as string,
    role: r.author_id === uid ? "author" : "helper",
    category: r.category as MyRequest["category"],
    urgency: r.urgency as MyRequest["urgency"],
    body: r.body as string,
    radius: r.radius_m as MyRequest["radius"],
    status: r.status as MyRequest["status"],
    createdAt: r.created_at as string,
    acceptedAt: (r.accepted_at as string) ?? null,
    doneAt: (r.done_at as string) ?? null,
    thanksNote: (r.thanks_note as string) ?? null,
    authorId: r.author_id as string,
    authorName: r.author?.display_name ?? "Kaimynas",
    helperId: (r.helper_id as string) ?? null,
    helperName: r.helper?.display_name ?? null,
  };
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function createSupabaseApi(url: string, anonKey: string): Api {
  const sb: SupabaseClient = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  const uid = async () => (await sb.auth.getSession()).data.session?.user.id ?? null;
  const requireUid = async () => {
    const id = await uid();
    if (!id) throw new Error("not_authenticated");
    return id;
  };

  return {
    mode: "live",
    getUserId: uid,
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s?.user.id ?? null));
      return () => data.subscription.unsubscribe();
    },
    async sendCode(email) {
      check(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } }));
    },
    async verifyCode(email, code) {
      check(await sb.auth.verifyOtp({ email, token: code, type: "email" }));
    },
    async signOut() {
      await sb.auth.signOut();
    },

    async getMe(): Promise<Me | null> {
      const { data: s } = await sb.auth.getSession();
      const user = s.session?.user;
      if (!user) return null;
      const [p, pp, c] = await Promise.all([
        sb.from("profiles").select("display_name, skills, helped_count").eq("id", user.id).maybeSingle(),
        sb.from("profile_private").select("birth_date, guardian_email, guardian_confirmed").eq("id", user.id).maybeSingle(),
        sb.from("consents").select("kind, version").order("accepted_at", { ascending: false }),
      ]);
      if (!p.data || !pp.data) return null;
      const consents = (c.data ?? []) as { kind: string; version: string }[];
      return {
        id: user.id,
        email: user.email ?? "",
        name: p.data.display_name,
        skills: p.data.skills ?? [],
        helpedCount: p.data.helped_count ?? 0,
        birthDate: pp.data.birth_date,
        isMinor: ageYears(pp.data.birth_date) < 18,
        guardianEmail: pp.data.guardian_email,
        guardianConfirmed: pp.data.guardian_confirmed,
        acceptedTerms: consents.find((x) => x.kind === "terms")?.version ?? null,
        acceptedPrivacy: consents.find((x) => x.kind === "privacy")?.version ?? null,
      };
    },
    async completeOnboarding(i) {
      check(
        await sb.rpc("complete_onboarding", {
          p_name: i.name,
          p_birth: i.birthDate,
          p_skills: i.skills,
          p_terms_version: i.termsVersion,
          p_privacy_version: i.privacyVersion,
          p_guardian_email: i.guardianEmail || null,
        }),
      );
      const me = await this.getMe();
      if (me?.isMinor && !me.guardianConfirmed) await this.resendGuardianEmail().catch(() => undefined);
    },
    async acceptDocument(kind, version) {
      check(await sb.rpc("accept_document", { p_kind: kind, p_version: version }));
    },
    async resendGuardianEmail() {
      const { error } = await sb.functions.invoke("guardian", { body: { action: "send" } });
      if (error) throw new Error(error.message);
    },

    async createRequest(i) {
      return check(
        await sb.rpc("create_request", {
          p_category: i.category,
          p_urgency: i.urgency,
          p_body: i.body,
          p_radius: i.radius,
          p_lat: i.location.lat,
          p_lng: i.location.lng,
          p_address_note: i.addressNote || null,
        }),
      ) as string;
    },
    async nearby(at): Promise<NearbyRequest[]> {
      const rows = check(await sb.rpc("nearby_requests", { p_lat: at.lat, p_lng: at.lng })) as Row[];
      return (rows ?? []).map((r) => ({
        id: r.id as string,
        category: r.category as NearbyRequest["category"],
        urgency: r.urgency as NearbyRequest["urgency"],
        body: r.body as string,
        radius: r.radius_m as NearbyRequest["radius"],
        approxDistance: r.approx_distance_m as number,
        approx: { lat: r.public_lat as number, lng: r.public_lng as number },
        createdAt: r.created_at as string,
        authorName: r.author_name as string,
      }));
    },
    async accept(id) {
      check(await sb.rpc("accept_request", { p_request: id }));
    },
    async release(id) {
      check(await sb.rpc("release_request", { p_request: id }));
    },
    async complete(id, thanks) {
      check(await sb.rpc("complete_request", { p_request: id, p_thanks: thanks ?? null }));
    },
    async cancel(id) {
      check(await sb.rpc("cancel_request", { p_request: id }));
    },
    async myRequests() {
      const me = await requireUid();
      const rows = check(await sb.from("requests").select(REQUEST_COLUMNS).order("created_at", { ascending: false }).limit(50)) as unknown as Row[];
      return rows.map((r) => toMyRequest(r, me));
    },
    async requestDetail(id): Promise<RequestDetail | null> {
      const me = await requireUid();
      const row = check(await sb.from("requests").select(REQUEST_COLUMNS).eq("id", id).maybeSingle()) as unknown as Row | null;
      if (!row) return null;
      const loc = check(await sb.rpc("request_location", { p_request: id })) as { lat: number; lng: number; address_note: string | null }[];
      const l = loc?.[0];
      return { ...toMyRequest(row, me), exact: l ? { lat: l.lat, lng: l.lng } : null, addressNote: l?.address_note ?? null };
    },

    async messages(requestId): Promise<ChatMessage[]> {
      const rows = check(
        await sb.from("messages").select("id, sender_id, kind, body, created_at, helper_id").eq("request_id", requestId).order("created_at"),
      ) as Row[];
      // The author sees threads with every past helper; show only the current one.
      const req = check(await sb.from("requests").select("helper_id").eq("id", requestId).maybeSingle()) as { helper_id: string | null } | null;
      return rows
        .filter((m) => !req?.helper_id || m.helper_id === req.helper_id)
        .map((m) => ({ id: String(m.id), senderId: m.sender_id as string, kind: m.kind as ChatMessage["kind"], body: m.body as string, createdAt: m.created_at as string }));
    },
    async sendMessage(requestId, kind, body) {
      const me = await requireUid();
      check(await sb.from("messages").insert({ request_id: requestId, sender_id: me, kind, body }));
    },
    subscribe(requestId, onChange) {
      const ch = sb
        .channel(`req-${requestId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `request_id=eq.${requestId}` }, onChange)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "requests", filter: `id=eq.${requestId}` }, onChange)
        .subscribe();
      return () => {
        sb.removeChannel(ch);
      };
    },
    async freeTextAllowed(requestId) {
      return Boolean(check(await sb.rpc("free_text_allowed", { p_request: requestId })));
    },

    async block(userId) {
      check(await sb.rpc("block_user", { p_user: userId }));
    },
    async report(i) {
      check(
        await sb.rpc("report", {
          p_reason: i.reason,
          p_user: i.userId ?? null,
          p_request: i.requestId ?? null,
          p_message: i.messageId ? Number(i.messageId) : null,
        }),
      );
    },

    async savePush(sub, area) {
      check(
        await sb.rpc("save_push_subscription", {
          p_endpoint: sub.endpoint,
          p_p256dh: sub.keys?.p256dh,
          p_auth: sub.keys?.auth,
          p_lat: area?.lat ?? null,
          p_lng: area?.lng ?? null,
        }),
      );
    },
    async deletePush(endpoint) {
      check(await sb.rpc("delete_push_subscription", { p_endpoint: endpoint }));
    },
    async exportData() {
      return check(await sb.rpc("export_my_data"));
    },
    async deleteAccount() {
      check(await sb.rpc("delete_my_account"));
      await sb.auth.signOut();
    },
  };
}
