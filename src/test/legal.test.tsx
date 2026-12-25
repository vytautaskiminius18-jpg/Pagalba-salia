import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { screen, waitFor } from "@testing-library/react";
import { demoApi, renderWith } from "./helpers";
import { PrivacyContent } from "@/app/privatumas/PrivacyContent";
import { TermsContent } from "@/app/salygos/TermsContent";
import { loadLang } from "@/lib/i18n";

afterEach(() => loadLang("lt", true));

describe("legal pages", () => {
  it.each([["privacy", PrivacyContent], ["terms", TermsContent]] as const)("%s names the operator and a contact address, with no unfilled fields", async (_n, Page) => {
    renderWith(await demoApi(), <Page />);
    expect((await screen.findAllByText(/Vytautas Kiminius/)).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /^[^\s@]+@gmail\.com$/ })[0]).toHaveAttribute("href", expect.stringMatching(/^mailto:[^\s@]+@gmail\.com$/));
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\[[^\]]+\]/);
  });

  it("other languages get the English text", async () => {
    await loadLang("de", true);
    renderWith(await demoApi(), <PrivacyContent />);
    await waitFor(() => expect(screen.getByText("5. How long we keep it")).toBeInTheDocument());
  });

  it("retention periods match the database clean-up job", () => {
    const sql = readFileSync("supabase/schema.sql", "utf8"), text = readFileSync("src/app/privatumas/PrivacyContent.tsx", "utf8");
    for (const [inSql, lt] of [["interval '3 days'", "po 3 dienų"], ["interval '14 days'", "po 14 dienų"], ["interval '90 days'", "90 dienų"], ["interval '12 months'", "12 mėnesių"], ["interval '24 months'", "24 mėnesius"], ["interval '30 days'", "po 30 dienų"]]) {
      expect(sql).toContain(inSql);
      expect(text).toContain(lt);
    }
  });
});
