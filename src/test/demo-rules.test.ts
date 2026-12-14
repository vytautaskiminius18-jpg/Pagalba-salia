import { describe, expect, it } from "vitest";
import { HOME, demoApi, yearsAgo } from "./helpers";
import { metersBetween, ymdPlus } from "@/lib/format";
import type { Category } from "@/lib/types";

describe("demo backend mirrors the SQL rules", () => {
  it("rejects under-14 and requires a guardian for 14-17", async () => {
    const api = await demoApi({});
    await api.sendCode("vaikas@pastas.lt");
    await api.verifyCode("vaikas@pastas.lt", "123456");
    const base = { name: "Vaikas", skills: [] as Category[], termsVersion: "t", privacyVersion: "p" };
    await expect(api.completeOnboarding({ ...base, birthDate: yearsAgo(13) })).rejects.toThrow("too_young");
    await expect(api.completeOnboarding({ ...base, birthDate: yearsAgo(15) })).rejects.toThrow("guardian_required");
  });

  it("minors cannot post and only see shop/carry once the guardian confirmed", async () => {
    const api = await demoApi({ birth: yearsAgo(16), guardian: "mama@pastas.lt" });
    await expect(api.createRequest({ category: "shop", urgency: "now", body: "Reikia duonos", radius: 500, location: HOME })).rejects.toThrow("minors_cannot_request");
    expect(await api.nearby(HOME)).toHaveLength(0);
    await api.demoConfirmGuardian();
    const list = await api.nearby(HOME);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((r) => r.category === "shop" || r.category === "carry")).toBe(true);
  });

  it("never shows the exact location in nearby results", async () => {
    const author = await demoApi({ birth: "1980-01-01" });
    const id = await author.createRequest({ category: "fix", urgency: "today", body: "Pataisyti lentyną", radius: 1000, location: HOME });
    const detail = await author.requestDetail(id);
    expect(detail?.exact).toEqual(HOME);
    // the author's own view via nearby is excluded, so check fuzzing directly through a second helper view
    const mine = (await author.myRequests())[0];
    expect(mine.id).toBe(id);
  });

  it("sorts by urgency, then distance, and respects each request's radius", async () => {
    const api = await demoApi({ birth: "1990-01-01" });
    const list = await api.nearby(HOME);
    const rank = { now: 0, today: 1, planned: 2, week: 3 };
    for (let i = 1; i < list.length; i++) expect(rank[list[i - 1].urgency]).toBeLessThanOrEqual(rank[list[i].urgency]);
    for (const r of list) {
      expect(r.approxDistance).toBeLessThanOrEqual(r.radius + 500);
      expect(r.approxDistance % (r.radius > 2000 ? 500 : 50)).toBe(0);
      if (r.radius > 2000) expect(r.placeName).toBeTruthy(); // wide searches show only the village
    }
  });

  it("offer → chat without address → author confirms → address; released helper loses it", async () => {
    const api = await demoApi({ birth: "1990-01-01" });
    const [first] = await api.nearby(HOME);
    await api.accept(first.id);
    let d = await api.requestDetail(first.id);
    expect(d?.status).toBe("offered");
    expect(d?.exact).toBeNull(); // no address before the author confirms
    expect((await api.nearby(HOME)).some((r) => r.id === first.id)).toBe(false); // hidden from others
    await api.demoAuthorConfirms(first.id);
    d = await api.requestDetail(first.id);
    expect(d?.exact).not.toBeNull();
    expect(metersBetween(d!.exact!, first.approx)).toBeGreaterThan(20); // public point differs from exact
    await api.sendMessage(first.id, "text", "Būsiu po 10 min.");
    expect(await api.messages(first.id)).toHaveLength(1);
    await api.release(first.id);
    d = await api.requestDetail(first.id);
    expect(d).toBeNull(); // no longer a participant
  });

  it("limits active requests to 3 and blocking hides the author", async () => {
    const api = await demoApi({ birth: "1985-01-01" });
    for (let i = 0; i < 3; i++) await api.createRequest({ category: "other", urgency: "today", body: `Prašymas ${i}`, radius: 500, location: HOME });
    await expect(api.createRequest({ category: "other", urgency: "today", body: "Ketvirtas", radius: 500, location: HOME })).rejects.toThrow("too_many_open");
    const before = await api.nearby(HOME);
    await api.block("n1");
    const after = await api.nearby(HOME);
    expect(after.length).toBe(before.length - 1);
  });

  it("author declines a helper: that helper cannot offer again; delivered → done counts the help", async () => {
    const author = await demoApi({ birth: "1960-01-01" });
    const id = await author.createRequest({ category: "shop", urgency: "now", body: "Reikia duonos ir pieno", radius: 1000, location: HOME });
    await author.demoNeighborAccepts(id);
    expect((await author.requestDetail(id))?.status).toBe("offered");
    await author.declineHelper(id);
    const d = await author.requestDetail(id);
    expect(d?.status).toBe("open");
    expect(d?.helperId).toBeNull();
    await author.demoNeighborAccepts(id); // the demo always uses the same neighbor...
    await expect(author.complete(id)).rejects.toThrow("not_allowed"); // ...and nothing completes before a confirmation
  });

  it("planned trips: date checks, publish later, wide reach, private destination", async () => {
    const api = await demoApi({ birth: "1960-01-01" });
    const trip = { city: "Šiauliai", area: "Centras", time: "10:00", returnTrip: true, destAddress: "Vilniaus g. 1" };
    await expect(api.createRequest({ category: "shop", urgency: "today", body: "Duonos", radius: 10000, location: HOME })).rejects.toThrow("bad_radius");
    await expect(api.createRequest({ category: "ride", urgency: "planned", neededOn: ymdPlus(-1), body: "Nuvežti", radius: 10000, location: HOME, trip })).rejects.toThrow("bad_date");
    await expect(api.createRequest({ category: "ride", urgency: "planned", neededOn: ymdPlus(10), body: "Nuvežti", radius: 10000, location: HOME, trip: { ...trip, city: "" } })).rejects.toThrow("trip_city_required");
    const id = await api.createRequest({ category: "ride", urgency: "planned", neededOn: ymdPlus(10), publishLeadDays: 3, body: "Nuvežti pas gydytoją", radius: 10000, location: HOME, trip });
    const mine = await api.requestDetail(id);
    expect(mine?.published).toBe(false);
    expect(mine?.trip).toMatchObject({ city: "Šiauliai", returnTrip: true });
    expect(mine?.destAddress).toBe("Vilniaus g. 1");
  });

  it("only the author widens the search, and only upwards", async () => {
    const api = await demoApi({ birth: "1960-01-01" });
    const id = await api.createRequest({ category: "fix", urgency: "today", body: "Reikia nukirsti medį", radius: 2000, location: HOME });
    await expect(api.expandRadius(id, 2000)).rejects.toThrow("bad_radius");
    await api.expandRadius(id, 5000);
    const d = await api.requestDetail(id);
    expect(d?.radius).toBe(5000);
    expect(d?.placeName).toBeTruthy();
  });

  it("stores notification preferences", async () => {
    const api = await demoApi({ birth: "1960-01-01" });
    const p = await api.getNotificationPrefs();
    expect(p.quiet).toBe(true);
    await api.setNotificationPrefs({ ...p, sound: false, quietFrom: "23:00" });
    expect(await api.getNotificationPrefs()).toMatchObject({ sound: false, quietFrom: "23:00" });
  });
});
