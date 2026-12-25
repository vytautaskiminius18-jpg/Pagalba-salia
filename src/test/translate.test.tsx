import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { demoApi, renderWith } from "./helpers";
import { Translate } from "@/components/Translate";
import { POST } from "@/app/api/translate/route";
import { guessLang } from "@/lib/language";
import type { DemoApi } from "@/lib/api/demo";

afterEach(() => vi.unstubAllEnvs());

describe("translating a request", () => {
  it.each([
    ["Reikia duonos ir pieno", "lt"],
    ["I need bread from the shop", "en"],
    ["Potrzebuję pomocy z zakupami", "pl"],
    ["Man vajag maizi no veikala", "lv"],
    ["Palun abi, vajan leiba", "et"],
    ["Потрібна допомога, купити хліб", "uk"],
    ["Нужна помощь, купить хлеб", "ru"],
    ["Ich brauche Hilfe mit dem Auto", "de"],
    ["J'ai besoin de pain et de lait", "fr"],
    ["Necesito ayuda para la compra", "es"],
    ["12345", null],
  ])("recognises %s", (text, want) => expect(guessLang(text)).toBe(want));

  it("offers nothing for text already in the reader's language, a link for other languages", async () => {
    renderWith(await demoApi(), <><Translate text="Reikia duonos ir pieno" /><Translate text="I need bread & milk" /></>);
    const links = await screen.findAllByRole("link", { name: /Išversti: Lietuvių/ });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", expect.stringContaining("tl=lt&text=I%20need%20bread%20%26%20milk"));
  });

  it("shows the translation inside the app when the server can translate", async () => {
    const api = { ...(await demoApi()), mode: "live", translate: async () => "Man reikia duonos" } as unknown as DemoApi;
    renderWith(api, <Translate text="I need bread" inline />);
    await userEvent.setup().click(await screen.findByRole("button", { name: /Išversti/ }));
    expect(await screen.findByText("Man reikia duonos")).toBeInTheDocument();
  });

  it("the server refuses without a key and without a signed-in user", async () => {
    const req = () => new Request("http://x/api/translate", { method: "POST", body: JSON.stringify({ text: "Hi", to: "lt" }) });
    vi.stubEnv("DEEPL_API_KEY", "");
    expect((await POST(req())).status).toBe(501);
    vi.stubEnv("DEEPL_API_KEY", "k:fx");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:1");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "a");
    expect((await POST(req())).status).toBe(401);
  });
});
