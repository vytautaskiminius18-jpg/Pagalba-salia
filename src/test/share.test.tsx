import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { demoApi, renderWith } from "./helpers";
import { ShareApp } from "@/components/ShareApp";

const stub = (name: "share" | "clipboard", value: unknown) => Object.defineProperty(navigator, name, { configurable: true, value });
afterEach(() => stub("share", undefined));
const press = async () => (await screen.findByRole("button", { name: /Pasidalinti su draugu/ })).click();

it("opens the phone's share sheet with the app's address", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  stub("share", share);
  renderWith(await demoApi(), <ShareApp />);
  await press();
  expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: window.location.origin, text: expect.stringContaining("Pagalba šalia") }));
});

it("closing the share sheet does nothing more", async () => {
  userEvent.setup();
  const writeText = vi.fn();
  stub("clipboard", { writeText });
  const share = vi.fn().mockRejectedValue(Object.assign(new Error(), { name: "AbortError" }));
  stub("share", share);
  renderWith(await demoApi(), <ShareApp />);
  await press();
  await waitFor(() => expect(share).toHaveBeenCalled());
  expect(writeText).not.toHaveBeenCalled();
});

it("copies the link where sharing is not available", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  stub("clipboard", { writeText });
  renderWith(await demoApi(), <ShareApp />);
  await press();
  expect(await screen.findByText(/Nuoroda nukopijuota/)).toBeInTheDocument();
  expect(writeText.mock.calls[0][0]).toContain(window.location.origin);
});
