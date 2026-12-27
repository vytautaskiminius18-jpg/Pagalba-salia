import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { HOME, demoApi, mockGeolocation, nav, renderWith, router } from "./helpers";
import { AppShell } from "@/components/AppShell";
import { NeedForm } from "@/screens/NeedForm";
import geo from "@/lib/towns-geo.json";
import towns from "@/lib/towns.json";

const NeedPage = () => <AppShell bare><NeedForm /></AppShell>;
const HOUSE = { lat: 56.151, lng: 22.801 };
vi.mock("@/components/PinMap", () => ({
  PinMap: ({ onMove }: { onMove: (at: { lat: number; lng: number }, zoom: number) => void }) => (
    <>
      <button onClick={() => onMove(HOUSE, 13)}>toli</button>
      <button onClick={() => onMove(HOUSE, 16)}>arti</button>
    </>
  ),
}));

it("a request for another person is posted at their marked home, not where the asker is", async () => {
  mockGeolocation(HOME); // the asker is in another town
  nav.path = "/reikia";
  const api = await demoApi({ birth: "1980-01-01" });
  const create = vi.spyOn(api, "createRequest");
  renderWith(api, <NeedPage />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Kitam žmogui" }));
  await user.click(screen.getByRole("button", { name: "Buitis" }));
  await user.type(await screen.findByLabelText("Parašykite arba pasakykite"), "Mamai reikia malkų");

  await user.click(await screen.findByRole("button", { name: /Paskelbti prašymą/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Pažymėkite žemėlapyje");
  expect(create).not.toHaveBeenCalled();

  await user.selectOptions(screen.getByLabelText("Kur to žmogaus namai?"), "Papilė");
  await user.click(screen.getByText("toli"));
  await user.click(screen.getByRole("button", { name: /Namas čia/ }));
  expect(screen.getByText(/Dar labiau priartinkite/)).toBeInTheDocument();
  await user.click(screen.getByText("arti"));
  await user.click(screen.getByRole("button", { name: /Namas čia/ }));
  await user.click(await screen.findByRole("button", { name: /Paskelbti prašymą/ }));
  await waitFor(() => expect(create).toHaveBeenCalled());
  expect(create.mock.calls[0][0]).toMatchObject({ onBehalf: true, location: HOUSE });
  await waitFor(() => expect(router.push).toHaveBeenCalled());
});

it("every town has a map position in Lithuania", () => {
  expect(Object.keys(geo)).toEqual(towns);
  for (const [t, [lat, lng]] of Object.entries(geo as unknown as Record<string, [number, number]>)) {
    expect(lat > 53.8 && lat < 56.5 && lng > 20.9 && lng < 26.9, t).toBe(true);
  }
});
