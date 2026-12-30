/**
 * Demo backend: runs entirely in the browser (localStorage) so the app can be tried without Supabase.
 * It mirrors the rules of supabase/schema.sql closely enough for UX testing. It is NOT a security
 * boundary; the real rules live in the database.
 */
import type { Api, Category, ChatMessage, LatLng, Me, MyRequest, NotificationPrefs, Radius, RequestDetail, Status, Trip } from "../types";
import { ageYears, metersBetween } from "../format";
import { decodeAvatar } from "../avatar";
import { DEFAULT_PREFS, KID_SAFE } from "../constants";

interface DUser { id: string; email: string; name: string; birth: string; guardianEmail: string | null; guardianConfirmed: boolean; skills: Category[]; helped: number; terms: string | null; privacy: string | null; prefs?: NotificationPrefs; avatar?: string | null; avatarVisible?: boolean; town?: string | null }
interface DRequest {
  id: string; authorId: string; helperId: string | null; declined: string[]; category: Category; urgency: MyRequest["urgency"]; body: string; radius: Radius;
  status: Status; exact: LatLng; approx: LatLng; place: string | null; note: string | null; dest: string | null; onBehalf: boolean; neededOn: string | null;
  publishAt: string; publishedAt: string | null; trip: Trip | null; createdAt: string; offeredAt: string | null; acceptedAt: string | null;
  checkAskedAt: string | null; deliveredAt: string | null; doneAt: string | null; thanks: string | null;
}
interface DMessage extends ChatMessage { requestId: string; helperId: string | null }
interface DState { v: 3; me: string | null; pendingEmail: string | null; users: Record<string, DUser>; requests: DRequest[]; messages: DMessage[]; blocks: [string, string][]; anchored: boolean }

const KEY = "ps_demo_v3";
const NEIGHBORS: [string, string, string][] = [
  ["n1", "Ona", "1947-03-02"],
  ["n2", "Jonas", "1979-06-11"],
  ["n3", "Rūta", "1994-09-30"],
  ["n4", "Elena", "1958-01-20"],
  ["n5", "Birutė", "1944-12-05"],
  ["n6", "Marius", "1988-04-17"],
];
/** Some demo neighbors show an avatar, the others an initial. */
const DEMO_AVATARS: Record<string, string> = { n1: "a3.0.0.7.6.2.0.1.1.4.4", n2: "a3.1.1.1.1.3.2.0.0.2.2", n4: "a3.2.1.6.3.3.0.0.4.1.1", n6: "a3.3.0.0.2.0.0.2.2.3.5" };
// [author, category, urgency, body, radius, east m, north m, minutes ago]
const SEED: [string, Category, MyRequest["urgency"], string, Radius, number, number, number][] = [
  ["n1", "shop", "now", "Susilaužiau koją, reikia duonos ir pieno iš parduotuvės. Pinigus atiduosiu prie durų.", 2000, 1200, 1150, 15],
  ["n2", "car", "now", "Ryte nepaleidžia automobilio, nusėdo akumuliatorius. Reikia kabelių užvedimui.", 2000, -250, 170, 12],
  ["n3", "fix", "today", "Rytoj šventė, o suknelė suplyšo per siūlę. Gal kas galėtų susiūti?", 1000, 330, -300, 40],
  ["n4", "carry", "today", "Padėkite užnešti pirkinius į 4 aukštą, sunku vienai.", 500, -60, 50, 55],
  ["n5", "pharmacy", "today", "Reikia vaistų iš vaistinės, pati nenueinu.", 10000, 4200, -5600, 70],
];

const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const now = () => new Date().toISOString();
const move = (p: LatLng, east: number, north: number): LatLng => ({
  lat: p.lat + north / 111320,
  lng: p.lng + east / (111320 * Math.cos((p.lat * Math.PI) / 180)),
});
/** Same idea as the SQL: snap to a grid (250 m, or 2 km for wide searches), then a stable per-user offset. */
function fuzz(p: LatLng, userId: string, radius: number): LatLng {
  const cell = radius > 2000 ? 2000 : 250;
  const dLat = cell / 111320;
  const lat = Math.round(p.lat / dLat) * dLat;
  const dLng = cell / (111320 * Math.cos((lat * Math.PI) / 180));
  const lng = Math.round(p.lng / dLng) * dLng;
  let h = 0;
  for (const c of userId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const az = (h % 360) * (Math.PI / 180), m = (150 + (h % 150)) * (radius > 2000 ? 3 : 1);
  return move({ lat, lng }, Math.sin(az) * m, Math.cos(az) * m);
}
const placeFor = (radius: number) => (radius > 2000 ? "Pavyzdžių k." : null);
const OFFER_TIMEOUT_MIN = (u: MyRequest["urgency"]) => (u === "now" ? 60 : 180);

function fresh(): DState {
  const users: Record<string, DUser> = {};
  for (const [id, name, birth] of NEIGHBORS)
    users[id] = { id, email: `${id}@demo.lt`, name, birth, guardianEmail: null, guardianConfirmed: false, skills: [], helped: 3, terms: "demo", privacy: "demo" };
  return { v: 3, me: null, pendingEmail: null, users, requests: [], messages: [], blocks: [], anchored: false };
}

export interface DemoApi extends Api {
  demoConfirmGuardian(): Promise<void>;
  /** A demo neighbor offers to help with the user's open request. */
  demoNeighborAccepts(requestId: string): Promise<void>;
  /** The confirmed demo neighbor says the help was given. */
  demoNeighborDelivers(requestId: string): Promise<void>;
  /** The demo author confirms the user as their helper. */
  demoAuthorConfirms(requestId: string): Promise<void>;
  demoReset(): void;
}

export function createDemoApi(storage: Storage | null = typeof window !== "undefined" ? window.localStorage : null): DemoApi {
  let mem: DState | null = null;
  const authListeners = new Set<(id: string | null) => void>();
  const reqListeners = new Map<string, Set<() => void>>();

  const load = (): DState => {
    if (mem) return mem;
    try {
      const raw = storage?.getItem(KEY);
      mem = raw ? (JSON.parse(raw) as DState) : fresh();
      if (mem.v !== 3) mem = fresh();
    } catch {
      mem = fresh();
    }
    tick(mem);
    return mem;
  };
  const save = (s: DState) => {
    mem = s;
    try {
      storage?.setItem(KEY, JSON.stringify(s));
    } catch {
      /* private mode: keep in memory */
    }
  };
  /** Same timers as tick_requests() in the SQL. */
  function tick(s: DState) {
    const t = Date.now();
    for (const r of s.requests) {
      if (!r.publishedAt && r.status === "open" && new Date(r.publishAt).getTime() <= t) r.publishedAt = now();
      if (r.status === "offered" && r.offeredAt && t - new Date(r.offeredAt).getTime() > OFFER_TIMEOUT_MIN(r.urgency) * 60000)
        Object.assign(r, { status: "open", helperId: null, offeredAt: null });
      if (r.status === "accepted" && !r.checkAskedAt && r.acceptedAt && t - new Date(r.acceptedAt).getTime() > 2 * 3600000) r.checkAskedAt = now();
      if (r.status === "delivered" && r.deliveredAt && t - new Date(r.deliveredAt).getTime() > 24 * 3600000)
        Object.assign(r, { status: "done", doneAt: now() });
    }
  }
  const fire = (requestId: string) => reqListeners.get(requestId)?.forEach((f) => f());
  const meUser = () => {
    const s = load();
    if (!s.me) throw new Error("not_authenticated");
    const u = s.users[s.me];
    if (!u?.birth) throw new Error("onboarding_required");
    return u;
  };
  const isMinor = (u: DUser) => ageYears(u.birth) < 18;
  const blocked = (s: DState, a: string, b: string) => s.blocks.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const ACTIVE: Status[] = ["open", "offered", "accepted", "delivered"];
  const visible = (r: DRequest) => {
    if (!r.publishedAt) return false;
    if (r.neededOn) return r.neededOn >= new Date().toISOString().slice(0, 10);
    return Date.now() - new Date(r.publishedAt).getTime() < 3 * 86400000;
  };
  const toMy = (s: DState, r: DRequest, me: string): MyRequest => ({
    id: r.id, role: r.authorId === me ? "author" : "helper", category: r.category, urgency: r.urgency, body: r.body,
    radius: r.radius, status: r.status, createdAt: r.createdAt, offeredAt: r.offeredAt, acceptedAt: r.acceptedAt, checkAskedAt: r.checkAskedAt,
    deliveredAt: r.deliveredAt, doneAt: r.doneAt, thanksNote: r.thanks, authorId: r.authorId, authorName: s.users[r.authorId]?.name ?? "Kaimynas",
    helperId: r.helperId, helperName: r.helperId ? (s.users[r.helperId]?.name ?? "Kaimynas") : null,
    helperHelpedCount: r.helperId ? (s.users[r.helperId]?.helped ?? 0) : null,
    onBehalf: r.onBehalf, neededOn: r.neededOn, publishAt: r.publishAt, published: !!r.publishedAt, placeName: r.place, trip: r.trip,
  });
  const find = (s: DState, id: string) => s.requests.find((x) => x.id === id);
  const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));
  const change = (s: DState, r: DRequest, patch: Partial<DRequest>) => {
    Object.assign(r, patch);
    save(s);
    fire(r.id);
  };

  const api: DemoApi = {
    mode: "demo",
    async getUserId() {
      return load().me;
    },
    onAuthChange(cb) {
      authListeners.add(cb);
      return () => authListeners.delete(cb);
    },
    async sendCode(email) {
      await delay();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("invalid email");
      save({ ...load(), pendingEmail: email.toLowerCase() });
    },
    async verifyCode(email, code) {
      await delay();
      const s = load();
      if (code !== "123456" || s.pendingEmail !== email.toLowerCase()) throw new Error("otp token invalid");
      let user = Object.values(s.users).find((u) => u.email === s.pendingEmail);
      if (!user) {
        user = { id: "me-" + rid(), email: s.pendingEmail!, name: "", birth: "", guardianEmail: null, guardianConfirmed: false, skills: [], helped: 0, terms: null, privacy: null };
        s.users[user.id] = user;
      }
      s.me = user.id;
      s.pendingEmail = null;
      save(s);
      authListeners.forEach((f) => f(user!.id));
    },
    async signOut() {
      save({ ...load(), me: null });
      authListeners.forEach((f) => f(null));
    },

    async getMe(): Promise<Me | null> {
      const s = load();
      const u = s.me ? s.users[s.me] : null;
      if (!u || !u.birth) return null;
      return {
        id: u.id, email: u.email, name: u.name, skills: u.skills, birthDate: u.birth, isMinor: isMinor(u),
        guardianEmail: u.guardianEmail, guardianConfirmed: u.guardianConfirmed, helpedCount: u.helped,
        acceptedTerms: u.terms, acceptedPrivacy: u.privacy,
        avatar: u.avatar ?? null, avatarVisible: u.avatarVisible ?? true,
      };
    },
    async completeOnboarding(i) {
      await delay();
      const s = load();
      if (!s.me) throw new Error("not_authenticated");
      const u = s.users[s.me];
      if (!i.termsVersion || !i.privacyVersion) throw new Error("consent_required");
      const birth = u.birth || i.birthDate;
      const a = ageYears(birth);
      if (!(a >= 14)) throw new Error("too_young");
      if (a >= 120) throw new Error("bad_birth_date");
      const g = i.guardianEmail?.trim().toLowerCase() || null;
      if (a < 18 && !g) throw new Error("guardian_required");
      if (g && g === u.email) throw new Error("guardian_email_is_own");
      const guardianSame = u.guardianEmail === (a < 18 ? g : null);
      Object.assign(u, {
        name: i.name.trim(), birth, skills: a < 18 ? i.skills.filter((k) => KID_SAFE.includes(k)) : i.skills,
        guardianEmail: a < 18 ? g : null, guardianConfirmed: u.guardianConfirmed && guardianSame,
        terms: i.termsVersion, privacy: i.privacyVersion,
      });
      save(s);
    },
    async acceptDocument(kind, version) {
      const s = load(), u = meUser();
      if (kind === "terms") u.terms = version;
      else u.privacy = version;
      save(s);
    },
    async resendGuardianEmail() {
      await delay();
    },
    async setAvatar(code, visible) {
      const s = load(), u = meUser();
      if (code && !decodeAvatar(code)) throw new Error("bad_avatar");
      Object.assign(u, { avatar: code, avatarVisible: visible });
      save(s);
    },
    async countVisit() {
      /* the demo counts nothing */
    },
    async visitTotals() {
      return [];
    },
    async communityTowns() {
      const own = meUser().town;
      const counts: Record<string, number> = { "Šiauliai": 65, "Naujoji Akmenė": 32, "Mažeikiai": 7, "Venta": 4, "Papilė": 1 };
      if (own) counts[own] = (counts[own] ?? 0) + 1;
      return Object.entries(counts)
        .map(([town, members]) => ({ town, members, mine: town === own }))
        .sort((a, b) => b.members - a.members || a.town.localeCompare(b.town, "lt"));
    },
    async setTown(town) {
      const s = load();
      Object.assign(meUser(), { town });
      save(s);
    },
    async avatarsFor(requestIds) {
      const s = load();
      const of = (id: string | null) => {
        const u = id ? s.users[id] : null;
        return u ? (u.avatar && u.avatarVisible !== false ? u.avatar : (DEMO_AVATARS[u.id] ?? null)) : null;
      };
      return Object.fromEntries(s.requests.filter((r) => requestIds.includes(r.id)).map((r) => [r.id, { author: of(r.authorId), helper: of(r.helperId) }]));
    },
    async demoConfirmGuardian() {
      const s = load(), u = meUser();
      u.guardianConfirmed = true;
      save(s);
    },

    async createRequest(i) {
      await delay();
      const s = load(), u = meUser();
      if (isMinor(u)) throw new Error("minors_cannot_request");
      if (!([500, 1000, 2000].includes(i.radius) || ([5000, 10000].includes(i.radius) && i.category === "ride"))) throw new Error("bad_radius");
      let publishAt = now();
      if (i.urgency === "planned") {
        const today = new Date().toISOString().slice(0, 10);
        const max = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);
        if (!i.neededOn || i.neededOn < today || i.neededOn > max) throw new Error("bad_date");
        const lead = i.publishLeadDays ?? 0;
        if (lead < 0 || lead > 7) throw new Error("bad_date");
        const at = new Date(i.neededOn + "T08:00:00");
        at.setDate(at.getDate() - lead);
        publishAt = new Date(Math.max(Date.now(), at.getTime())).toISOString();
      } else if (i.neededOn) throw new Error("bad_date");
      const trip = i.category === "ride" ? i.trip : null;
      if (i.category === "ride" && (!trip?.city || trip.city.trim().length < 2)) throw new Error("trip_city_required");
      if (trip?.time && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(trip.time)) throw new Error("bad_time");
      if (s.requests.filter((r) => r.authorId === u.id && ACTIVE.includes(r.status)).length >= 3) throw new Error("too_many_open");
      const published = new Date(publishAt).getTime() <= Date.now();
      const r: DRequest = {
        id: rid(), authorId: u.id, helperId: null, declined: [], category: i.category, urgency: i.urgency, body: i.body.trim(), radius: i.radius,
        status: "open", exact: i.location, approx: fuzz(i.location, u.id, i.radius), place: placeFor(i.radius), note: i.addressNote?.trim() || null,
        dest: trip?.destAddress?.trim() || null, onBehalf: !!i.onBehalf, neededOn: i.urgency === "planned" ? i.neededOn! : null,
        publishAt, publishedAt: published ? now() : null,
        trip: trip ? { city: trip.city.trim(), area: trip.area?.trim() || null, time: trip.time || null, returnTrip: !!trip.returnTrip } : null,
        createdAt: now(), offeredAt: null, acceptedAt: null, checkAskedAt: null, deliveredAt: null, doneAt: null, thanks: null,
      };
      s.requests.unshift(r);
      save(s);
      return r.id;
    },
    async nearby(at) {
      await delay(250);
      const s = load(), u = meUser();
      if (!s.anchored) {
        // Place the demo neighbors around wherever the user is.
        for (const [author, category, urgency, body, radius, e, n, ago] of SEED) {
          const exact = move(at, e, n);
          const created = new Date(Date.now() - ago * 60000).toISOString();
          s.requests.push({
            id: rid(), authorId: author, helperId: null, declined: [], category, urgency, body, radius, status: "open", exact,
            approx: fuzz(exact, author, radius), place: placeFor(radius), note: "Laiptinė iš kiemo pusės, 2 aukštas.", dest: null,
            onBehalf: false, neededOn: null, publishAt: created, publishedAt: created, trip: null,
            createdAt: created, offeredAt: null, acceptedAt: null, checkAskedAt: null, deliveredAt: null, doneAt: null, thanks: null,
          });
        }
        s.anchored = true;
        save(s);
      }
      const minor = isMinor(u);
      if (minor && !u.guardianConfirmed) return [];
      const rank = { now: 0, today: 1, planned: 2, week: 3 } as const;
      return s.requests
        .filter((r) => r.status === "open" && visible(r) && r.authorId !== u.id && !r.declined.includes(u.id) && !blocked(s, u.id, r.authorId))
        .filter((r) => !minor || KID_SAFE.includes(r.category))
        .map((r) => ({ r, d: metersBetween(r.approx, at) }))
        .filter(({ r, d }) => d <= r.radius)
        .sort((a, b) => rank[a.r.urgency] - rank[b.r.urgency] || (a.r.neededOn ?? "").localeCompare(b.r.neededOn ?? "") || a.d - b.d)
        .map(({ r, d }) => {
          const step = r.radius > 2000 ? 500 : 50;
          return {
            id: r.id, category: r.category, urgency: r.urgency, body: r.body, radius: r.radius,
            approxDistance: Math.round(d / step) * step, approx: r.approx, approxM: r.radius > 2000 ? 1500 : 350, placeName: r.place,
            createdAt: r.createdAt, authorName: s.users[r.authorId].name, onBehalf: r.onBehalf, neededOn: r.neededOn, trip: r.trip,
          };
        });
    },
    async accept(id) {
      await delay();
      const s = load(), u = meUser();
      const r = find(s, id);
      if (!r || r.status !== "open" || !visible(r) || blocked(s, u.id, r.authorId) || r.declined.includes(u.id)) throw new Error("not_available");
      if (r.authorId === u.id) throw new Error("own_request");
      if (isMinor(u)) {
        if (!u.guardianConfirmed) throw new Error("guardian_required");
        if (!KID_SAFE.includes(r.category)) throw new Error("not_allowed_for_minor");
      }
      change(s, r, { status: "offered", helperId: u.id, offeredAt: now() });
    },
    async confirmHelper(id) {
      const s = load(), u = meUser();
      const r = find(s, id);
      if (!r || r.authorId !== u.id || r.status !== "offered" || !r.helperId) throw new Error("not_allowed");
      change(s, r, { status: "accepted", acceptedAt: now() });
    },
    async declineHelper(id) {
      const s = load(), u = meUser();
      const r = find(s, id);
      if (!r || r.authorId !== u.id || !["offered", "accepted", "delivered"].includes(r.status) || !r.helperId) throw new Error("not_allowed");
      change(s, r, { status: "open", declined: [...r.declined, r.helperId], helperId: null, offeredAt: null, acceptedAt: null, checkAskedAt: null, deliveredAt: null });
    },
    async markDelivered(id) {
      const s = load(), u = meUser();
      const r = find(s, id);
      if (!r || r.helperId !== u.id || r.status !== "accepted") throw new Error("not_allowed");
      change(s, r, { status: "delivered", deliveredAt: now() });
    },
    async expandRadius(id, radius) {
      const s = load(), u = meUser();
      const r = find(s, id);
      if (!r || r.authorId !== u.id || r.status !== "open") throw new Error("not_allowed");
      if (![2000, 5000, 10000].includes(radius) || radius <= r.radius) throw new Error("bad_radius");
      change(s, r, { radius, approx: fuzz(r.exact, u.id, radius), place: placeFor(radius) });
    },
    async release(id) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && x.helperId === u.id && (x.status === "offered" || x.status === "accepted"));
      if (!r) throw new Error("not_allowed");
      change(s, r, { status: "open", helperId: null, offeredAt: null, acceptedAt: null, checkAskedAt: null });
    },
    async complete(id, thanks) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && x.authorId === u.id && (x.status === "accepted" || x.status === "delivered"));
      if (!r) throw new Error("not_allowed");
      if (r.helperId) s.users[r.helperId].helped++;
      change(s, r, { status: "done", doneAt: now(), thanks: thanks?.trim().slice(0, 300) || null });
    },
    async cancel(id) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && x.authorId === u.id && ACTIVE.includes(x.status));
      if (!r) throw new Error("not_allowed");
      change(s, r, { status: "cancelled" });
    },
    async myRequests() {
      const s = load(), u = meUser();
      return s.requests.filter((r) => r.authorId === u.id || r.helperId === u.id).map((r) => toMy(s, r, u.id));
    },
    async requestDetail(id): Promise<RequestDetail | null> {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && (x.authorId === u.id || x.helperId === u.id));
      if (!r) return null;
      const sees = r.authorId === u.id || (r.helperId === u.id && (r.status === "accepted" || r.status === "delivered"));
      return { ...toMy(s, r, u.id), exact: sees ? r.exact : null, addressNote: sees ? r.note : null, destAddress: sees ? r.dest : null };
    },
    async messages(requestId) {
      const s = load(), u = meUser();
      const r = find(s, requestId);
      if (!r) return [];
      return s.messages
        .filter((m) => m.requestId === requestId && (r.authorId === u.id ? !r.helperId || m.helperId === r.helperId : m.helperId === u.id))
        .map(({ id, senderId, kind, body, createdAt }) => ({ id, senderId, kind, body, createdAt }));
    },
    async sendMessage(requestId, kind, body) {
      const s = load(), u = meUser();
      const r = find(s, requestId);
      if (!r || !["offered", "accepted", "delivered"].includes(r.status) || (u.id !== r.authorId && u.id !== r.helperId)) throw new Error("not_allowed");
      if (kind === "text" && !(await api.freeTextAllowed(requestId))) throw new Error("not_allowed");
      s.messages.push({ id: rid(), requestId, helperId: r.helperId, senderId: u.id, kind, body, createdAt: now() });
      save(s);
      fire(requestId);
      // The demo neighbor answers politely.
      const other = u.id === r.authorId ? r.helperId : r.authorId;
      if (other && other.startsWith("n")) {
        setTimeout(() => {
          const s2 = load();
          s2.messages.push({ id: rid(), requestId, helperId: r.helperId, senderId: other, kind: "preset", body: "Ačiū!", createdAt: now() });
          save(s2);
          fire(requestId);
        }, 1800);
      }
    },
    subscribe(requestId, onChange) {
      if (!reqListeners.has(requestId)) reqListeners.set(requestId, new Set());
      reqListeners.get(requestId)!.add(onChange);
      return () => reqListeners.get(requestId)?.delete(onChange);
    },
    async freeTextAllowed(requestId) {
      const s = load(), u = meUser();
      const r = find(s, requestId);
      if (!r || (u.id !== r.authorId && u.id !== r.helperId)) return false;
      return [r.authorId, r.helperId].every((id) => !id || !isMinor(s.users[id]));
    },
    async block(userId) {
      const s = load(), u = meUser();
      if (userId === u.id) throw new Error("bad_user");
      s.blocks.push([u.id, userId]);
      for (const r of s.requests)
        if (["offered", "accepted", "delivered"].includes(r.status) && ((r.authorId === u.id && r.helperId === userId) || (r.authorId === userId && r.helperId === u.id)))
          Object.assign(r, { status: "open", helperId: null, offeredAt: null, acceptedAt: null, checkAskedAt: null, deliveredAt: null });
      save(s);
    },
    async translate() {
      throw new Error("translate_failed"); // the demo has no server; the UI shows a Google link instead
    },
    async report() {
      await delay();
      meUser();
    },
    async getNotificationPrefs() {
      return { ...DEFAULT_PREFS, ...(meUser().prefs ?? {}) };
    },
    async setNotificationPrefs(p) {
      const s = load(), u = meUser();
      u.prefs = { ...p };
      save(s);
    },
    async pushKey() {
      return null;
    },
    async savePush() {},
    async deletePush() {},
    async exportData() {
      const s = load(), u = meUser();
      return { exported_at: now(), demo: true, profile: u, my_requests: s.requests.filter((r) => r.authorId === u.id) };
    },
    async deleteAccount() {
      const s = load(), u = meUser();
      delete s.users[u.id];
      s.requests = s.requests
        .filter((r) => r.authorId !== u.id)
        .map((r) => (r.helperId === u.id ? { ...r, helperId: null, status: ACTIVE.includes(r.status) ? "open" : r.status } : r));
      s.me = null;
      save(s);
      authListeners.forEach((f) => f(null));
    },
    async demoNeighborAccepts(requestId) {
      const s = load();
      const r = s.requests.find((x) => x.id === requestId && x.status === "open");
      if (!r) return;
      Object.assign(r, { status: "offered", helperId: "n6", offeredAt: now() });
      s.messages.push({ id: rid(), requestId, helperId: "n6", senderId: "n6", kind: "text", body: "Laba diena! Galiu padėti, būčiau per 30 min.", createdAt: now() });
      save(s);
      fire(requestId);
    },
    async demoNeighborDelivers(requestId) {
      const s = load();
      const r = s.requests.find((x) => x.id === requestId && x.status === "accepted" && x.helperId?.startsWith("n"));
      if (!r) return;
      change(s, r, { status: "delivered", deliveredAt: now() });
    },
    async demoAuthorConfirms(requestId) {
      const s = load();
      const r = s.requests.find((x) => x.id === requestId && x.status === "offered" && x.authorId.startsWith("n"));
      if (!r) return;
      change(s, r, { status: "accepted", acceptedAt: now() });
    },
    demoReset() {
      try {
        storage?.removeItem(KEY);
      } catch {}
      mem = null;
      authListeners.forEach((f) => f(null));
    },
  };
  return api;
}
