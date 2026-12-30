import { screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { demoApi, renderWith } from "./helpers";
import { VisitTotals } from "@/components/VisitTotals";

it("shows the owner the totals and which ad brought people", async () => {
  const api = await demoApi({ name: "Rasa", birth: "1980-02-02" });
  api.visitTotals = async () => [
    { day: "2026-12-30", step: "open", source: "kaimynas-uzves-2026-12-29", n: 12 },
    { day: "2026-12-29", step: "open", source: "tiesiai", n: 3 },
    { day: "2026-12-29", step: "login", source: "tiesiai", n: 2 },
  ];
  renderWith(api, <VisitTotals />);
  expect((await screen.findByText("Atidarė programėlę")).closest("tr")).toHaveTextContent("15");
  expect(screen.getByText("Neužsiveda automobilis? Kaimynas užves!").closest("li")).toHaveTextContent("12");
});

it("shows other members nothing", async () => {
  const api = await demoApi({ name: "Rasa", birth: "1980-02-02" });
  const totals = vi.spyOn(api, "visitTotals");
  renderWith(api, <VisitTotals />);
  await waitFor(() => expect(totals).toHaveBeenCalled());
  expect(screen.queryByText("Apsilankymai")).not.toBeInTheDocument();
});
