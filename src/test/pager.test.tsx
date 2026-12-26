import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { demoApi, renderWith, yearsAgo } from "./helpers";
import { Screens } from "@/screens";

it("a swipe opens the next screen and its address", async () => {
  window.history.replaceState(null, "", "/namai");
  const { container } = renderWith(await demoApi({ name: "Rasa", birth: "1980-02-02" }), <Screens />);
  const nav = await screen.findByRole("navigation", { name: "Ekranai" });
  expect([...nav.children].map((b) => b.getAttribute("aria-label"))).toEqual(["Pradžia", "Man reikia pagalbos", "Padėti kitiems", "Pokalbiai", "Mano paskyra ir nustatymai"]);
  const row = container.querySelector("[data-screen]")!.parentElement!;
  Object.defineProperty(row, "clientWidth", { value: 390 });
  row.scrollLeft = 390 * 4;
  fireEvent.scroll(row);
  await waitFor(() => expect(window.location.pathname).toBe("/mano"));
  expect(await screen.findByText("Atsisiųsti mano duomenis")).toBeInTheDocument();
});

it("minors have no screen for asking", async () => {
  window.history.replaceState(null, "", "/namai");
  renderWith(await demoApi({ name: "Tomas", birth: yearsAgo(16), guardian: "tetis@pastas.lt" }), <Screens />);
  const nav = await screen.findByRole("navigation", { name: "Ekranai" });
  expect(nav.children).toHaveLength(4);
});
