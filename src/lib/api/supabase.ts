import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Api, ChatMessage, Me, MyRequest, NearbyRequest, RequestDetail, TownCount, Trip, VisitTotal } from "../types";
import { ageYears } from "../format";
import { DEFAULT_PREFS } from "../constants";
import { tr } from "../i18n";

const REQUEST_COLUMNS =
  "id, category, urgency, body, radius_m, status, created_at, offered_at, accepted_at, check_asked_at, delivered_at, done_at, thanks_note, " +
  "author_id, helper_id, on_behalf, needed_on, publish_at, published_at, place_name, trip_city, trip_area, trip_time, return_trip, " +
  "author:profiles!requests_author_id_fkey(display_name), helper:profiles!requests_helper_id_fkey(display_name, helped_count)";

type Row = Record<string, unknown> & {
  author?: { display_name: string } | null;
  helper?: { display_name: string; helped_count?: number } | null;
};

function toTrip(r: Row): Trip | null {
  if (!r.trip_city) return null;
  return { city: r.trip_city as string, area: (r.trip_area as string) ?? null, time: (r.trip_time as string) ?? null, returnTrip: Boolean(r.return_trip) };
}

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
    offeredAt: (r.offered_at as string) ?? null,
    acceptedAt: (r.accepted_at as string) ?? null,
    checkAskedAt: (r.check_asked_at as string) ?? null,
    deliveredAt: (r.delivered_at as string) ?? null,
    doneAt: (r.done_at as string) ?? null,
    thanksNote: (r.thanks_note as string) ?? null,
    authorId: r.author_id as string,
    authorName: r.author?.display_name ?? tr("Kaimynas"),
    helperId: (r.helper_id as string) ?? null,
    helperName: r.helper?.display_name ?? null,
    helperHelpedCount: r.helper?.helped_count ?? null,
    onBehalf: Boolean(r.on_behalf),
    neededOn: (r.needed_on as string) ?? null,
    publishAt: r.publish_at as string,
    published: Boolean(r.published_at),
    placeName: (r.place_name as string) ?? null,
    trip: toTrip(r),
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
      const [p, pp, c, av] = await Promise.all([
        sb.from("profiles").select("display_name, skills, helped_count").eq("id", user.id).maybeSingle(),
        sb.from("profile_private").select("birth_date, guardian_email, guardian_confirmed").eq("id", user.id).maybeSingle(),
        sb.from("consents").select("kind, version").order("accepted_at", { ascending: false }),
        // Missing until supabase/avatarai.sql has been run: then simply no avatar.
        sb.from("avatars").select("code, visible").eq("user_id", user.id).maybeSingle(),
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
        avatar: av.data?.code ?? null,
        avatarVisible: av.data?.visible ?? true,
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

    async setAvatar(code, visible) {
      check(await sb.rpc("set_avatar", { p_code: code, p_visible: visible }));
    },
    async countVisit(step, source) {
      check(await sb.rpc("count_visit", { p_step: step, p_source: source }));
    },
    async visitTotals() {
      return (check(await sb.rpc("visit_totals")) ?? []) as VisitTotal[];
    },
    async communityTowns() {
      // Missing until supabase/miestai.sql has been run: then the home screen simply shows nothing.
      const { data, error } = await sb.rpc("community_towns");
      return error ? null : (data as TownCount[]);
    },
    async setTown(town) {
      check(await sb.rpc("set_town", { p_town: town }));
    },
    async avatarsFor(requestIds) {
      if (!requestIds.length) return {};
      const { data } = await sb.rpc("request_avatars", { p_requests: requestIds.slice(0, 100) });
      const rows = (data ?? []) as { request_id: string; author_avatar: string | null; helper_avatar: string | null }[];
      return Object.fromEntries(rows.map((r) => [r.request_id, { author: r.author_avatar, helper: r.helper_avatar }]));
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
          p_on_behalf: !!i.onBehalf,
          p_needed_on: i.urgency === "planned" ? i.neededOn ?? null : null,
          p_publish_lead_days: i.publishLeadDays ?? 0,
          p_trip_city: i.trip?.city ?? null,
          p_trip_area: i.trip?.area ?? null,
          p_trip_time: i.trip?.time ?? null,
          p_return_trip: !!i.trip?.returnTrip,
          p_dest_address: i.trip?.destAddress ?? null,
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
        approxM: (r.approx_m as number) ?? 350,
        placeName: (r.place_name as string) ?? null,
        createdAt: r.created_at as string,
        authorName: r.author_name as string,
        onBehalf: Boolean(r.on_behalf),
        neededOn: (r.needed_on as string) ?? null,
        trip: toTrip(r),
      }));
    },
    async accept(id) {
      check(await sb.rpc("accept_request", { p_request: id }));
    },
    async confirmHelper(id) {
      check(await sb.rpc("confirm_helper", { p_request: id }));
    },
    async declineHelper(id) {
      check(await sb.rpc("decline_helper", { p_request: id }));
    },
    async markDelivered(id) {
      check(await sb.rpc("mark_delivered", { p_request: id }));
    },
    async expandRadius(id, radius) {
      check(await sb.rpc("expand_radius", { p_request: id, p_radius: radius }));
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
      const loc = check(await sb.rpc("request_location", { p_request: id })) as { lat: number; lng: number; address_note: string | null; dest_address: string | null }[];
      const l = loc?.[0];
      return { ...toMyRequest(row, me), exact: l ? { lat: l.lat, lng: l.lng } : null, addressNote: l?.address_note ?? null, destAddress: l?.dest_address ?? null };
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

    async translate(text, to) {
      const token = (await sb.auth.getSession()).data.session?.access_token;
      if (!token) throw new Error("not_authenticated");
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text, to }),
      });
      const out = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!res.ok || !out.text) throw new Error(out.error ?? "translate_failed");
      return out.text;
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

    async getNotificationPrefs() {
      const row = check(await sb.from("notification_prefs").select("*").maybeSingle()) as Record<string, unknown> | null;
      if (!row) return { ...DEFAULT_PREFS };
      const hm = (t: unknown, d: string) => (typeof t === "string" ? t.slice(0, 5) : d);
      return {
        sound: Boolean(row.sound), vibrate: Boolean(row.vibrate), quiet: Boolean(row.quiet),
        quietFrom: hm(row.quiet_from, DEFAULT_PREFS.quietFrom), quietTo: hm(row.quiet_to, DEFAULT_PREFS.quietTo),
        nearby: Boolean(row.notify_nearby), messages: Boolean(row.notify_messages),
      };
    },
    async setNotificationPrefs(p) {
      check(
        await sb.rpc("set_notification_prefs", {
          p_sound: p.sound, p_vibrate: p.vibrate, p_quiet: p.quiet, p_quiet_from: p.quietFrom, p_quiet_to: p.quietTo,
          p_nearby: p.nearby, p_messages: p.messages,
        }),
      );
    },
    async pushKey() {
      return (check(await sb.rpc("push_public_key")) as string | null) ?? null;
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
