export type Category = "shop" | "pharmacy" | "ride" | "car" | "fix" | "carry" | "other";
/** "planned" = a specific date (neededOn); published automatically a few days before. */
export type Urgency = "now" | "today" | "week" | "planned";
/** open -> offered (helper offered, no address) -> accepted (author confirmed) -> delivered -> done */
export type Status = "open" | "offered" | "accepted" | "delivered" | "done" | "cancelled";
export type Radius = 500 | 1000 | 2000 | 5000 | 10000;

export interface Trip {
  city: string;
  area: string | null;
  time: string | null; // "HH:MM"
  returnTrip: boolean;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Me {
  id: string;
  email: string;
  name: string;
  skills: Category[];
  birthDate: string;
  isMinor: boolean;
  guardianEmail: string | null;
  guardianConfirmed: boolean;
  helpedCount: number;
  acceptedTerms: string | null;
  acceptedPrivacy: string | null;
  /** Drawn avatar code (lib/avatar.ts), and whether other people may see it. */
  avatar: string | null;
  avatarVisible: boolean;
}

export interface OnboardingInput {
  name: string;
  birthDate: string; // YYYY-MM-DD
  skills: Category[];
  guardianEmail?: string | null;
  termsVersion: string;
  privacyVersion: string;
}

export interface NewRequestInput {
  category: Category;
  urgency: Urgency;
  body: string;
  radius: Radius;
  location: LatLng;
  addressNote?: string;
  onBehalf?: boolean;
  neededOn?: string | null; // YYYY-MM-DD, with urgency "planned"
  publishLeadDays?: number; // 0-7
  trip?: (Trip & { destAddress?: string | null }) | null; // category "ride"
}

/** An open request as seen by a potential helper: approximate location only. */
export interface NearbyRequest {
  id: string;
  category: Category;
  urgency: Urgency;
  body: string;
  radius: Radius;
  approxDistance: number;
  approx: LatLng; // fuzzed point, drawn as an area, never as an exact pin
  approxM: number; // radius of the approximate area to draw (bigger when the search is wide)
  placeName: string | null; // settlement name when only the village is shown
  createdAt: string;
  authorName: string;
  onBehalf: boolean;
  neededOn: string | null;
  trip: Trip | null;
}

/** A request the current user participates in (author or helper). */
export interface MyRequest {
  id: string;
  role: "author" | "helper";
  category: Category;
  urgency: Urgency;
  body: string;
  radius: Radius;
  status: Status;
  createdAt: string;
  offeredAt: string | null;
  acceptedAt: string | null;
  checkAskedAt: string | null;
  deliveredAt: string | null;
  doneAt: string | null;
  thanksNote: string | null;
  authorId: string;
  authorName: string;
  helperId: string | null;
  helperName: string | null;
  helperHelpedCount: number | null;
  onBehalf: boolean;
  neededOn: string | null;
  publishAt: string;
  published: boolean;
  placeName: string | null;
  trip: Trip | null;
}

export interface RequestDetail extends MyRequest {
  exact: LatLng | null; // only for the author and the CONFIRMED helper
  addressNote: string | null;
  destAddress: string | null;
}

export interface NotificationPrefs {
  sound: boolean;
  vibrate: boolean;
  quiet: boolean;
  quietFrom: string; // "HH:MM"
  quietTo: string;
  nearby: boolean;
  messages: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  kind: "text" | "preset";
  body: string;
  createdAt: string;
}

export interface ReportInput {
  reason: string;
  userId?: string;
  requestId?: string;
  messageId?: string;
}

export interface RequestAvatars {
  author: string | null;
  helper: string | null;
}

/** Members per town: totals only, never who. "mine" marks the town the user chose. */
export interface TownCount {
  town: string;
  members: number;
  mine: boolean;
}

export type VisitStep = "open" | "login" | "code" | "joined";

export interface VisitTotal {
  day: string;
  step: VisitStep;
  source: string;
  n: number;
}

export interface Api {
  mode: "live" | "demo";
  getUserId(): Promise<string | null>;
  onAuthChange(cb: (userId: string | null) => void): () => void;
  sendCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<void>;
  signOut(): Promise<void>;

  getMe(): Promise<Me | null>;
  completeOnboarding(input: OnboardingInput): Promise<void>;
  acceptDocument(kind: "terms" | "privacy", version: string): Promise<void>;
  resendGuardianEmail(): Promise<void>;
  /** Save the drawn avatar (null removes it) and whether others see it. */
  setAvatar(code: string | null, visible: boolean): Promise<void>;
  /** Avatars their owners chose to show, by request id. Never fails: no avatars means initials. */
  avatarsFor(requestIds: string[]): Promise<Record<string, RequestAvatars>>;

  /** Members per town, biggest first. Null when unknown (then nothing is shown). */
  communityTowns(): Promise<TownCount[] | null>;
  /** Adds one to an anonymous daily total; see lib/visits.ts. */
  countVisit(step: VisitStep, source: string): Promise<void>;
  /** The last 7 days, for the app's owner only; empty for everyone else. */
  visitTotals(): Promise<VisitTotal[]>;
  /** A name from lib/towns.json, or null to remove it. */
  setTown(town: string | null): Promise<void>;

  createRequest(input: NewRequestInput): Promise<string>;
  nearby(at: LatLng): Promise<NearbyRequest[]>;
  /** Offer help: the request is hidden from others; the author must confirm before the address is shown. */
  accept(id: string): Promise<void>;
  confirmHelper(id: string): Promise<void>;
  declineHelper(id: string): Promise<void>;
  markDelivered(id: string): Promise<void>;
  expandRadius(id: string, radius: Radius): Promise<void>;
  release(id: string): Promise<void>;
  complete(id: string, thanks?: string): Promise<void>;
  cancel(id: string): Promise<void>;
  myRequests(): Promise<MyRequest[]>;
  requestDetail(id: string): Promise<RequestDetail | null>;

  messages(requestId: string): Promise<ChatMessage[]>;
  sendMessage(requestId: string, kind: "text" | "preset", body: string): Promise<void>;
  subscribe(requestId: string, onChange: () => void): () => void;
  freeTextAllowed(requestId: string): Promise<boolean>;

  /** Machine translation of a request text into an interface language. */
  translate(text: string, to: string): Promise<string>;

  block(userId: string): Promise<void>;
  report(input: ReportInput): Promise<void>;

  getNotificationPrefs(): Promise<NotificationPrefs>;
  setNotificationPrefs(p: NotificationPrefs): Promise<void>;
  /** Public key the phone needs to subscribe; null: the server is not set up. */
  pushKey(): Promise<string | null>;
  savePush(sub: PushSubscriptionJSON, area: LatLng | null): Promise<void>;
  deletePush(endpoint: string): Promise<void>;
  exportData(): Promise<unknown>;
  deleteAccount(): Promise<void>;
}
