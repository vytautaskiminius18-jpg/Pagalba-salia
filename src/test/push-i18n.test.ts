import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LANGS } from "@/lib/i18n";
import { PRESETS } from "@/components/Chat";
import { CATEGORIES } from "@/lib/constants";

type Shown = { title: string; body: string };
const self = {} as { PS_PUSH: Record<string, Record<string, string>>; psPush: (t: string, b: string, l: string) => Shown };
new Function("self", readFileSync("public/push-i18n.js", "utf8"))(self);
const notify = readFileSync("supabase/functions/notify/index.ts", "utf8");

describe("push notifications in the device language", () => {
  it("has every language, complete", () => {
    expect(Object.keys(self.PS_PUSH).sort()).toEqual(LANGS.map((l) => l.code).filter((c) => c !== "lt").sort());
    const keys = Object.keys(self.PS_PUSH.en).sort();
    for (const [code, d] of Object.entries(self.PS_PUSH)) {
      expect(Object.keys(d).sort(), code).toEqual(keys);
      for (const [k, v] of Object.entries(d)) expect(v.includes("{a}"), `${code}: ${k}`).toBe(k.includes("{a}"));
    }
  });

  it("knows every text that the notify function can send", () => {
    const pushes = notify.split("\n").filter((l) => /\btitle: |\bbody: /.test(l) && !/type Msg|urgency === "now"|CATEGORY\[/.test(l)).join("\n");
    const texts = [...pushes.matchAll(/"([^"]*[a-zą-ž]{3}[^"]*)"|`([^`]*)`/g)]
      .map((m) => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, "{a}"))
      .filter((s) => /\s|[!?]$/.test(s));
    expect(texts.length).toBeGreaterThan(20);
    const known = self.PS_PUSH.en;
    expect(texts.filter((s) => !known[s])).toEqual([]);
    expect([...PRESETS, ...Object.values(CATEGORIES).map((c) => c.label)].filter((s) => !known[s])).toEqual([]);
  });

  it("translates names, trips and presets but not what people wrote", () => {
    expect(self.psPush("Marius siūlosi padėti", "Atidarykite, kad perskaitytumėte.", "en")).toEqual({ title: "Marius offers to help", body: "Open to read it." });
    expect(self.psPush("Žinutė nuo Kaimynas", "Jau esu prie durų", "de")).toEqual({ title: "Nachricht von Nachbar", body: "Ich bin an der Tür" });
    expect(self.psPush("kaimynui šalia reikia pagalbos", "Nuvežti · į Šiauliai: Reikia 10:30 pas gydytoją", "pl")).toEqual({ title: "Sąsiad w pobliżu potrzebuje pomocy", body: "Zawieźć → Šiauliai: Reikia 10:30 pas gydytoją" });
    expect(self.psPush("Jums padėkojo!", "Ačiū!", "en").body).toBe("Ačiū!");
    expect(self.psPush("kaimynui šalia reikia pagalbos", "Kita: x", "lt").title).toBe("Kaimynui šalia reikia pagalbos");
    expect(self.psPush("Naujas tekstas", "Nežinomas", "en")).toEqual({ title: "Naujas tekstas", body: "Nežinomas" });
  });
});
