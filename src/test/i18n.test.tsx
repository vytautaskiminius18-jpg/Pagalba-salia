import { afterEach, describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { demoApi, renderWith } from "./helpers";
import { AppShell } from "@/components/AppShell";
import { Mine } from "@/screens/Mine";
import AvatarPage from "@/app/mano/avataras/page";
import { AVATAR_PARTS, DEFAULT_AVATAR, avatarFromPhoto, decodeAvatar } from "@/lib/avatar";
import { CATEGORIES, ERROR_TEXT, URGENCY } from "@/lib/constants";
import { agoLabel, dayLabel, distanceLabel } from "@/lib/format";
import { LANGS, loadLang, tr } from "@/lib/i18n";

afterEach(async () => {
  await loadLang("lt", true);
});

const MinePage = () => <AppShell bare><Mine /></AppShell>;
const files = execSync("find src/app src/components src/lib src/screens -name '*.ts*' -not -path '*/i18n/*'").toString().trim().split("\n");
const used = new Set<string>(files.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/\btr\(\s*("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string)));
for (const s of [...Object.values(CATEGORIES).map((c) => c.label), ...Object.values(URGENCY), ...Object.values(ERROR_TEXT), ...AVATAR_PARTS.map((p) => p.label)]) used.add(s);
const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

describe("languages", () => {
  it.each(LANGS.filter((l) => l.code !== "lt").map((l) => l.code))("%s translates every text and keeps its variables", async (code) => {
    const dict = (await import(`../lib/i18n/${code}.ts`)).default as Record<string, string>;
    expect(used.size).toBeGreaterThan(450);
    expect([...used].filter((k) => !dict[k])).toEqual([]);
    expect(Object.entries(dict).filter(([k, v]) => vars(k) !== vars(v))).toEqual([]);
  });

  it("formats dates and distances in the chosen language", async () => {
    await loadLang("en");
    expect(dayLabel("2026-05-15")).toBe("15 May");
    expect(distanceLabel(1700)).toBe("~1.7 km");
    expect(agoLabel(new Date(0).toISOString(), 5 * 60000)).toMatch(/5 min/);
    await loadLang("ru");
    expect(distanceLabel(1700)).toBe("~1,7 км");
    await loadLang("lt");
    expect(dayLabel("2026-05-15")).toBe("gegužės 15 d.");
  });

  it("switches the screen and remembers the choice", async () => {
    renderWith(await demoApi({ birth: "1980-02-02" }), <MinePage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Kalba \/ Language/ }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Polski" }));
    expect(await screen.findByText("Wyloguj się")).toBeInTheDocument();
    expect(localStorage.getItem("ps_lang")).toBe("pl");
    expect(document.documentElement.lang).toBe("pl");
    expect(tr("Išsaugoti")).toBe("Zapisz");
  });
});

describe("avatar", () => {
  it("is saved with the owner's choice to hide it", async () => {
    const api = await demoApi({ birth: "1980-02-02" });
    renderWith(api, <AvatarPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "Šukuosena" }));
    await user.click(screen.getByRole("button", { name: "Šukuosena 4" }));
    await user.click(screen.getByRole("switch", { name: "Rodyti avatarą kitiems" }));
    await user.click(screen.getByRole("button", { name: /Išsaugoti/ }));
    await screen.findByText("Avataras išsaugotas.");
    expect(await api.getMe()).toMatchObject({ avatar: "a3.1.1.3.1.3.0.0.1.0.0", avatarVisible: false });
    const id = await api.createRequest({ category: "shop", urgency: "today", body: "Reikia duonos", radius: 1000, location: { lat: 54.6, lng: 25.2 } });
    expect((await api.avatarsFor([id]))[id].author).toBeNull();
    await api.setAvatar("a3.1.1.3.1.3.0.0.1.0.0", true);
    expect((await api.avatarsFor([id]))[id].author).toBe("a3.1.1.3.1.3.0.0.1.0.0");
  });

  it("picks the closest colours from a selfie", () => {
    const px = new Uint8ClampedArray(200 * 200 * 4);
    for (let y = 0; y < 200; y++)
      for (let x = 0; x < 200; x++) px.set([...(y < 55 ? [30, 28, 30] : y < 150 ? [185, 125, 80] : [180, 55, 45]), 255], (y * 200 + x) * 4);
    const p = avatarFromPhoto(px, DEFAULT_AVATAR);
    expect([p[1], p[3], p[8]]).toEqual([3, 0, 1]); // brown skin, black hair, red clothes
  });

  it("still shows avatars saved with the earlier drawings", () => {
    for (let hair = 0; hair < 10; hair++) expect(decodeAvatar(`a2.3.5.${hair}.6.4.4.3.3.5.5`)).toHaveLength(10);
    expect(decodeAvatar("a2.1.1.8.1.3.4.0.1.0.0")?.slice(2, 6)).toEqual([1, 1, 3, 2]);
    expect(decodeAvatar("a2.1.1.0.1.3.9.0.1.0.0")).toBeNull();
  });

  it("rejects anything that is not a drawing code", () => {
    expect(decodeAvatar("https://x.lt/foto.jpg")).toBeNull();
    expect(decodeAvatar("a3.9.0.0.0.0.0.0.0.0.0")).toBeNull();
  });
});
