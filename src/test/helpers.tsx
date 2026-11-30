import { vi } from "vitest";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { AppProvider } from "@/components/AppProvider";
import { createDemoApi, type DemoApi } from "@/lib/api/demo";

export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
export const nav = { path: "/", params: {} as Record<string, string>, search: new URLSearchParams() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => nav.path,
  useParams: () => nav.params,
  useSearchParams: () => nav.search,
}));

class MemStorage implements Storage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

export const HOME = { lat: 54.6872, lng: 25.2797 };

export function mockGeolocation(at = HOME) {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: (ok: PositionCallback) => ok({ coords: { latitude: at.lat, longitude: at.lng, accuracy: 10 } } as GeolocationPosition) },
  });
}

/** A fresh demo backend; optionally signed in and onboarded. */
export async function demoApi(user?: { email?: string; name?: string; birth?: string; guardian?: string; confirmed?: boolean }): Promise<DemoApi> {
  const api = createDemoApi(new MemStorage());
  if (user) {
    const email = user.email ?? "test@pastas.lt";
    await api.sendCode(email);
    await api.verifyCode(email, "123456");
    if (user.birth) {
      await api.completeOnboarding({ name: user.name ?? "Testas", birthDate: user.birth, skills: [], guardianEmail: user.guardian, termsVersion: "t", privacyVersion: "p" });
      if (user.confirmed) await api.demoConfirmGuardian();
    }
  }
  return api;
}

export function renderWith(api: DemoApi, ui: ReactNode) {
  return render(<AppProvider api={api}>{ui}</AppProvider>);
}

export function yearsAgo(n: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - n);
  d.setDate(d.getDate() - 2);
  return d.toISOString().slice(0, 10);
}
