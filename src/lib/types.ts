export type Category = "shop" | "car" | "fix" | "carry" | "other";
export type Urgency = "now" | "today" | "week";
export type Status = "open" | "accepted" | "done" | "cancelled";
export type Radius = 500 | 1000 | 2000;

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
  createdAt: string;
  authorName: string;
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
  acceptedAt: string | null;
  doneAt: string | null;
  thanksNote: string | null;
  authorId: string;
  authorName: string;
  helperId: string | null;
  helperName: string | null;
}

export interface RequestDetail extends MyRequest {
  exact: LatLng | null; // only for the author and the current helper
  addressNote: string | null;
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

  createRequest(input: NewRequestInput): Promise<string>;
  nearby(at: LatLng): Promise<NearbyRequest[]>;
  accept(id: string): Promise<void>;
  release(id: string): Promise<void>;
  complete(id: string, thanks?: string): Promise<void>;
  cancel(id: string): Promise<void>;
  myRequests(): Promise<MyRequest[]>;
  requestDetail(id: string): Promise<RequestDetail | null>;

  messages(requestId: string): Promise<ChatMessage[]>;
  sendMessage(requestId: string, kind: "text" | "preset", body: string): Promise<void>;
  subscribe(requestId: string, onChange: () => void): () => void;
  freeTextAllowed(requestId: string): Promise<boolean>;

  block(userId: string): Promise<void>;
  report(input: ReportInput): Promise<void>;

  savePush(sub: PushSubscriptionJSON, area: LatLng | null): Promise<void>;
  deletePush(endpoint: string): Promise<void>;
  exportData(): Promise<unknown>;
  deleteAccount(): Promise<void>;
}
