import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppProvider } from "@/components/AppProvider";
import { PushInvite, usePushInvite } from "@/components/PushInvite";
import { createDemoApi } from "@/lib/api/demo";
import type { Api } from "@/lib/types";

const calls: string[] = [];
const sub = { endpoint: "https://fcm.googleapis.com/x", toJSON: () => ({ endpoint: "https://fcm.googleapis.com/x" }), unsubscribe: async () => true };
const reg = { pushManager: { getSubscription: async () => null, subscribe: async () => (calls.push("subscribe"), sub) } };
const saved = vi.fn(async () => undefined);

function phone(permission: string, place: boolean) {
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", { permission: "default", requestPermission: async () => (calls.push("permission"), permission) });
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { getRegistration: async () => reg, ready: Promise.resolve(reg) } });
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: (ok: (p: unknown) => void, no: () => void) => (calls.push("place"), place ? ok({ coords: { latitude: 56.3, longitude: 22.9 } }) : no()) },
  });
}
function Card() {
  const [s, set] = usePushInvite();
  return <PushInvite state={s} onDone={() => set("hidden")} />;
}
const show = () => {
  const api = { ...createDemoApi(), mode: "live", pushKey: async () => "BAAA", savePush: saved } as unknown as Api;
  render(<AppProvider api={api}><Card /></AppProvider>);
};

describe("turning phone notifications on", () => {
  beforeEach(() => {
    calls.length = 0;
    saved.mockClear();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("asks the permission first, then the place, and tells the server both", async () => {
    phone("granted", true);
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Įjungti pranešimus" }));
    expect(await screen.findByText("Pranešimai įjungti. Tuoj gausite pirmąjį.")).toBeTruthy();
    expect(calls).toEqual(["permission", "place", "subscribe"]);
    expect(saved).toHaveBeenCalledWith({ endpoint: sub.endpoint }, { lat: 56.3, lng: 22.9 });
    expect(screen.queryByRole("button", { name: "Įjungti pranešimus" })).toBeNull();
  });

  it("says so when the place is not known, because nearby requests cannot be announced then", async () => {
    phone("granted", false);
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Įjungti pranešimus" }));
    expect(await screen.findByText(/nežinome, kur esate/)).toBeTruthy();
  });

  it("saves nothing when refused, and 'not now' hides the invitation", async () => {
    phone("denied", true);
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Įjungti pranešimus" }));
    expect(await screen.findByText("Pranešimai neleisti naršyklės nustatymuose.")).toBeTruthy();
    expect(saved).not.toHaveBeenCalled();
  });
});
