import { beforeEach, expect, it, vi } from "vitest";
import type { Api } from "@/lib/types";
import { countVisit, readAdSource, resetVisits } from "@/lib/visits";

const fake = () => ({ countVisit: vi.fn(async () => undefined) }) as unknown as Api;
beforeEach(() => {
  resetVisits();
  window.history.replaceState(null, "", "/");
});

it("remembers the ad, tidies the address and counts each step once", () => {
  const api = fake();
  window.history.replaceState(null, "", "/?r=kaimynas-uzves-2026-12-29");
  readAdSource();
  countVisit(api, "open");
  countVisit(api, "open");
  countVisit(api, "login");
  expect(api.countVisit).toHaveBeenCalledTimes(2);
  expect(api.countVisit).toHaveBeenCalledWith("open", "kaimynas-uzves-2026-12-29");
  expect(window.location.search).toBe("");
});

it("ignores a strange source and survives a failing server", async () => {
  const api = { countVisit: vi.fn(async () => Promise.reject(new Error("x"))) } as unknown as Api;
  window.history.replaceState(null, "", "/?r=<b>");
  readAdSource();
  countVisit(api, "open");
  await Promise.resolve();
  expect(api.countVisit).toHaveBeenCalledWith("open", "tiesiai");
});

it("does not count robots, but counts Facebook's in-app browser", () => {
  const api = fake();
  const ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 HeadlessChrome/140 vercel-screenshot/1.0");
  countVisit(api, "open");
  expect(api.countVisit).not.toHaveBeenCalled();
  ua.mockReturnValue("Mozilla/5.0 (Linux; Android 15; wv) Chrome/140 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/500.0;]");
  countVisit(api, "open");
  expect(api.countVisit).toHaveBeenCalledTimes(1);
  ua.mockRestore();
});
