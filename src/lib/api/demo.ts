/**
 * Demo backend: runs entirely in the browser (localStorage) so the app can be tried without Supabase.
 * It mirrors the rules of supabase/schema.sql closely enough for UX testing. It is NOT a security
 * boundary; the real rules live in the database.
 */
import type { Api, Category, ChatMessage, LatLng, Me, MyRequest, RequestDetail, Status } from "../types";
import { ageYears, metersBetween } from "../format";
import { KID_SAFE } from "../constants";

interface DUser { id: string; email: string; name: string; birth: string; guardianEmail: string | null; guardianConfirmed: boolean; skills: Category[]; helped: number; terms: string | null; privacy: string | null }
interface DRequest { id: string; authorId: string; helperId: string | null; category: Category; urgency: MyRequest["urgency"]; body: string; radius: MyRequest["radius"]; status: Status; exact: LatLng; approx: LatLng; note: string | null; createdAt: string; acceptedAt: string | null; doneAt: string | null; thanks: string | null }
interface DMessage extends ChatMessage { requestId: string; helperId: string | null }
interface DState { v: 2; me: string | null; pendingEmail: string | null; users: Record<string, DUser>; requests: DRequest[]; messages: DMessage[]; blocks: [string, string][]; anchored: boolean }

const KEY = "ps_demo_v2";
const NEIGHBORS: [string, string, string][] = [
  ["n1", "Ona", "1947-03-02"],
  ["n2", "Jonas", "1979-06-11"],
  ["n3", "Rūta", "1994-09-30"],
  ["n4", "Elena", "1958-01-20"],
  ["n5", "Birutė", "1944-12-05"],
  ["n6", "Marius", "1988-04-17"],
];
// [author, category, urgency, body, radius, east m, north m, minutes ago]
const SEED: [string, Category, MyRequest["urgency"], string, MyRequest["radius"], number, number, number][] = [
  ["n1", "shop", "now", "Susilaužiau koją, prireikė duonos ir pieno iš parduotuvės. Pinigus atiduosiu iškart.", 1000, 110, -100, 5],
  ["n2", "car", "now", "Ryte nepaleidžia automobilio, nusėdo akumuliatorius. Reikia kabelių užvedimui.", 2000, -250, 170, 12],
  ["n3", "fix", "today", "Rytoj šventė, o suknelė suplyšo per siūlę. Gal kas galėtų susiūti?", 1000, 330, -300, 40],
  ["n4", "carry", "today", "Padėkite užnešti pirkinius į 4 aukštą, sunku vienai.", 500, -60, 50, 55],
  ["n5", "shop", "week", "Reikia vaistų iš vaistinės kitame miesto gale, pati nenueinu.", 2000, 900, -800, 70],
];

const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const move = (p: LatLng, east: number, north: number): LatLng => ({
  lat: p.lat + north / 111320,
  lng: p.lng + east / (111320 * Math.cos((p.lat * Math.PI) / 180)),
});
/** Same idea as the SQL: snap to a 250 m grid, then a stable per-user offset. */
function fuzz(p: LatLng, userId: string): LatLng {
  const dLat = 250 / 111320;
  const lat = Math.round(p.lat / dLat) * dLat;
  const dLng = 250 / (111320 * Math.cos((lat * Math.PI) / 180));
  const lng = Math.round(p.lng / dLng) * dLng;
  let h = 0;
  for (const c of userId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const az = (h % 360) * (Math.PI / 180), m = 150 + (h % 150);
  return move({ lat, lng }, Math.sin(az) * m, Math.cos(az) * m);
}

function fresh(): DState {
  const users: Record<string, DUser> = {};
  for (const [id, name, birth] of NEIGHBORS)
    users[id] = { id, email: `${id}@demo.lt`, name, birth, guardianEmail: null, guardianConfirmed: false, skills: [], helped: 3, terms: "demo", privacy: "demo" };
  return { v: 2, me: null, pendingEmail: null, users, requests: [], messages: [], blocks: [], anchored: false };
}

export interface DemoApi extends Api {
  demoConfirmGuardian(): Promise<void>;
  demoNeighborAccepts(requestId: string): Promise<void>;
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
      if (mem.v !== 2) mem = fresh();
    } catch {
      mem = fresh();
    }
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
  const toMy = (s: DState, r: DRequest, me: string): MyRequest => ({
    id: r.id, role: r.authorId === me ? "author" : "helper", category: r.category, urgency: r.urgency, body: r.body,
    radius: r.radius, status: r.status, createdAt: r.createdAt, acceptedAt: r.acceptedAt, doneAt: r.doneAt,
    thanksNote: r.thanks, authorId: r.authorId, authorName: s.users[r.authorId]?.name ?? "Kaimynas",
    helperId: r.helperId, helperName: r.helperId ? (s.users[r.helperId]?.name ?? "Kaimynas") : null,
  });
  const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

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
    async demoConfirmGuardian() {
      const s = load(), u = meUser();
      u.guardianConfirmed = true;
      save(s);
    },

    async createRequest(i) {
      await delay();
      const s = load(), u = meUser();
      if (isMinor(u)) throw new Error("minors_cannot_request");
      if (![500, 1000, 2000].includes(i.radius)) throw new Error("bad_radius");
      if (s.requests.filter((r) => r.authorId === u.id && (r.status === "open" || r.status === "accepted")).length >= 3) throw new Error("too_many_open");
      const r: DRequest = {
        id: rid(), authorId: u.id, helperId: null, category: i.category, urgency: i.urgency, body: i.body.trim(), radius: i.radius,
        status: "open", exact: i.location, approx: fuzz(i.location, u.id), note: i.addressNote?.trim() || null,
        createdAt: new Date().toISOString(), acceptedAt: null, doneAt: null, thanks: null,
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
          s.requests.push({
            id: rid(), authorId: author, helperId: null, category, urgency, body, radius, status: "open", exact,
            approx: fuzz(exact, author), note: "Laiptinė iš kiemo pusės, 2 aukštas.",
            createdAt: new Date(Date.now() - ago * 60000).toISOString(), acceptedAt: null, doneAt: null, thanks: null,
          });
        }
        s.anchored = true;
        save(s);
      }
      const minor = isMinor(u);
      if (minor && !u.guardianConfirmed) return [];
      const rank = { now: 0, today: 1, week: 2 } as const;
      return s.requests
        .filter((r) => r.status === "open" && r.authorId !== u.id && !blocked(s, u.id, r.authorId))
        .filter((r) => !minor || KID_SAFE.includes(r.category))
        .map((r) => ({ r, d: metersBetween(r.approx, at) }))
        .filter(({ r, d }) => d <= r.radius)
        .sort((a, b) => rank[a.r.urgency] - rank[b.r.urgency] || a.d - b.d)
        .map(({ r, d }) => ({
          id: r.id, category: r.category, urgency: r.urgency, body: r.body, radius: r.radius,
          approxDistance: Math.round(d / 50) * 50, approx: r.approx, createdAt: r.createdAt, authorName: s.users[r.authorId].name,
        }));
    },
    async accept(id) {
      await delay();
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id);
      if (!r || r.status !== "open" || blocked(s, u.id, r.authorId)) throw new Error("not_available");
      if (r.authorId === u.id) throw new Error("own_request");
      if (isMinor(u)) {
        if (!u.guardianConfirmed) throw new Error("guardian_required");
        if (!KID_SAFE.includes(r.category)) throw new Error("not_allowed_for_minor");
      }
      Object.assign(r, { status: "accepted", helperId: u.id, acceptedAt: new Date().toISOString() });
      save(s);
      fire(id);
    },
    async release(id) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && x.helperId === u.id && x.status === "accepted");
      if (!r) throw new Error("not_allowed");
      Object.assign(r, { status: "open", helperId: null, acceptedAt: null });
      save(s);
      fire(id);
    },
    async complete(id, thanks) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && x.authorId === u.id && x.status === "accepted");
      if (!r) throw new Error("not_allowed");
      Object.assign(r, { status: "done", doneAt: new Date().toISOString(), thanks: thanks?.trim().slice(0, 300) || null });
      if (r.helperId) s.users[r.helperId].helped++;
      save(s);
      fire(id);
    },
    async cancel(id) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && x.authorId === u.id && (x.status === "open" || x.status === "accepted"));
      if (!r) throw new Error("not_allowed");
      r.status = "cancelled";
      save(s);
      fire(id);
    },
    async myRequests() {
      const s = load(), u = meUser();
      return s.requests.filter((r) => r.authorId === u.id || r.helperId === u.id).map((r) => toMy(s, r, u.id));
    },
    async requestDetail(id): Promise<RequestDetail | null> {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === id && (x.authorId === u.id || x.helperId === u.id));
      if (!r) return null;
      const sees = r.authorId === u.id || (r.helperId === u.id && r.status === "accepted");
      return { ...toMy(s, r, u.id), exact: sees ? r.exact : null, addressNote: sees ? r.note : null };
    },
    async messages(requestId) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === requestId);
      if (!r) return [];
      return s.messages
        .filter((m) => m.requestId === requestId && (r.authorId === u.id ? !r.helperId || m.helperId === r.helperId : m.helperId === u.id))
        .map(({ id, senderId, kind, body, createdAt }) => ({ id, senderId, kind, body, createdAt }));
    },
    async sendMessage(requestId, kind, body) {
      const s = load(), u = meUser();
      const r = s.requests.find((x) => x.id === requestId);
      if (!r || r.status !== "accepted" || (u.id !== r.authorId && u.id !== r.helperId)) throw new Error("not_allowed");
      if (kind === "text" && !(await api.freeTextAllowed(requestId))) throw new Error("not_allowed");
      s.messages.push({ id: rid(), requestId, helperId: r.helperId, senderId: u.id, kind, body, createdAt: new Date().toISOString() });
      save(s);
      fire(requestId);
      // The demo neighbor answers politely.
      const other = u.id === r.authorId ? r.helperId : r.authorId;
      if (other && other.startsWith("n")) {
        setTimeout(() => {
          const s2 = load();
          s2.messages.push({ id: rid(), requestId, helperId: r.helperId, senderId: other, kind: "preset", body: "Ačiū!", createdAt: new Date().toISOString() });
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
      const r = s.requests.find((x) => x.id === requestId);
      if (!r || (u.id !== r.authorId && u.id !== r.helperId)) return false;
      return [r.authorId, r.helperId].every((id) => !id || !isMinor(s.users[id]));
    },
    async block(userId) {
      const s = load(), u = meUser();
      if (userId === u.id) throw new Error("bad_user");
      s.blocks.push([u.id, userId]);
      for (const r of s.requests)
        if (r.status === "accepted" && ((r.authorId === u.id && r.helperId === userId) || (r.authorId === userId && r.helperId === u.id)))
          Object.assign(r, { status: "open", helperId: null, acceptedAt: null });
      save(s);
    },
    async report() {
      await delay();
      meUser();
    },
    async savePush() {},
    async deletePush() {},
    async exportData() {
      const s = load(), u = meUser();
      return { exported_at: new Date().toISOString(), demo: true, profile: u, my_requests: s.requests.filter((r) => r.authorId === u.id) };
    },
    async deleteAccount() {
      const s = load(), u = meUser();
      delete s.users[u.id];
      s.requests = s.requests.filter((r) => r.authorId !== u.id).map((r) => (r.helperId === u.id ? { ...r, helperId: null, status: r.status === "accepted" ? "open" : r.status } : r));
      s.me = null;
      save(s);
      authListeners.forEach((f) => f(null));
    },
    async demoNeighborAccepts(requestId) {
      const s = load();
      const r = s.requests.find((x) => x.id === requestId && x.status === "open");
      if (!r) return;
      Object.assign(r, { status: "accepted", helperId: "n6", acceptedAt: new Date().toISOString() });
      s.messages.push({ id: rid(), requestId, helperId: "n6", senderId: "n6", kind: "preset", body: "Einu padėti", createdAt: new Date().toISOString() });
      save(s);
      fire(requestId);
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
