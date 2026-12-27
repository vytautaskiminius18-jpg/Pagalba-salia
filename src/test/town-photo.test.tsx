import { existsSync } from "node:fs";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { demoApi, renderWith } from "./helpers";
import { Screens } from "@/screens";
import photos from "@/lib/town-photos.json";
import towns from "@/lib/towns.json";

const bg = (c: HTMLElement) => c.querySelector("main > [aria-hidden] img")!.getAttribute("src");

it("the background is the member's own town, and changes with it", async () => {
  window.history.replaceState(null, "", "/namai");
  const { container } = renderWith(await demoApi({ name: "Ona", birth: "1960-02-02" }), <Screens />);
  const pick = await screen.findByLabelText("Iš kur jūs?");
  expect(bg(container)).toBe("/home/hero.jpg");
  await userEvent.selectOptions(pick, "Naujoji Akmenė");
  await waitFor(() => expect(bg(container)).toBe(photos["Naujoji Akmenė"].img));
  expect(screen.getByText(/Vaizdas sukurtas su DI/)).toBeInTheDocument();
});

it("every picture is of a listed town, exists, and names its author unless made with AI", () => {
  for (const [town, p] of Object.entries(photos as Record<string, { img: string; ai?: boolean; by?: string; licence?: string; source?: string }>)) {
    expect(towns).toContain(town);
    expect(existsSync("public" + p.img), p.img).toBe(true);
    if (!p.ai) expect(p.by && p.licence && p.source, town).toBeTruthy();
  }
});
