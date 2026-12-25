import { describe, expect, it, beforeEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { demoApi, renderWith, router } from "./helpers";
import Landing from "@/app/page";

beforeEach(() => router.replace.mockReset());

describe("landing page after sign-in", () => {
  it("sends a newly signed-in user without a profile to onboarding", async () => {
    renderWith(await demoApi({ email: "naujas@pastas.lt" }), <Landing />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/pradzia"));
  });

  it("sends an onboarded user to the home screen", async () => {
    renderWith(await demoApi({ email: "senas@pastas.lt", birth: "1980-02-02" }), <Landing />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/namai"));
  });

  it("keeps signed-out visitors on the landing page", async () => {
    renderWith(await demoApi(), <Landing />);
    await new Promise((r) => setTimeout(r, 50));
    expect(router.replace).not.toHaveBeenCalled();
  });
});
