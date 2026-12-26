import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import ads from "@/lib/ads.json";

it("every ad has a unique, link-safe slug, its texts and its picture", () => {
  expect(new Set(ads.map((a) => a.slug)).size).toBe(ads.length);
  for (const a of ads) {
    expect(a.slug).toMatch(/^[a-z0-9-]+$/);
    expect(a.title && a.description && a.alt).toBeTruthy();
    expect(existsSync(`public/reklama/${a.slug}.jpg`), a.slug).toBe(true);
  }
});
