import { describe, expect, it, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { demoApi, mockGeolocation, nav, renderWith, router, yearsAgo } from "./helpers";
import OnboardingPage from "@/app/pradzia/page";
import { AppShell } from "@/components/AppShell";
import { HelpList } from "@/screens/HelpList";
import { NeedForm } from "@/screens/NeedForm";
import { Chat } from "@/components/Chat";

const NeedPage = () => <AppShell bare><NeedForm /></AppShell>;
const HelpPage = () => <AppShell bare><HelpList /></AppShell>;

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
  mockGeolocation();
  try {
    localStorage.setItem("ps_loc_ok", "1");
  } catch {}
});

describe("onboarding", () => {
  it("asks 14-17 year olds for a guardian email and limits their skills", async () => {
    const api = await demoApi({ email: "jaunas@pastas.lt" });
    renderWith(api, <OnboardingPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Jūsų vardas"), "Tomas");
    await user.type(screen.getByLabelText("Gimimo data"), yearsAgo(15));
    expect(await screen.findByLabelText("Tėvų ar globėjo el. paštas")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Automobilis/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Baigti/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("tėvų ar globėjo el. paštą");
  });

  it("blocks under-14 with a kind message", async () => {
    const api = await demoApi({ email: "mazas@pastas.lt" });
    renderWith(api, <OnboardingPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Gimimo data"), yearsAgo(12));
    expect(await screen.findByText(/nuo 14 metų/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Baigti/ })).not.toBeInTheDocument();
  });

  it("requires accepting the terms", async () => {
    const api = await demoApi({ email: "suauges@pastas.lt" });
    renderWith(api, <OnboardingPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Jūsų vardas"), "Rasa");
    await user.type(screen.getByLabelText("Gimimo data"), "1980-02-02");
    await user.click(screen.getByRole("button", { name: /Baigti/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("sutinkate");
  });
});

describe("Man reikia", () => {
  it("creates a request in two steps and opens it", async () => {
    nav.path = "/reikia";
    const api = await demoApi({ birth: "1970-01-01" });
    renderWith(api, <NeedPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Automobilis/ }));
    expect(await screen.findByText("2 iš 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Paskelbti prašymą/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("bent kelis žodžius");
    await user.type(screen.getByLabelText("Parašykite arba pasakykite"), "Nusėdo akumuliatorius, reikia kabelių");
    await user.click(screen.getByRole("button", { name: "2 km" }));
    await screen.findByRole("img", { name: /Sritis, kurią pasieks/ });
    await user.click(screen.getByRole("button", { name: /Paskelbti prašymą/ }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/prasymas\//)));
    const [r] = await api.myRequests();
    expect(r).toMatchObject({ category: "car", radius: 2000, status: "open" });
  });

  it("a trip asks where to go and is planned for a date", async () => {
    nav.path = "/reikia";
    const api = await demoApi({ birth: "1950-01-01" });
    renderWith(api, <NeedPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Nuvežti/ }));
    await user.click(await screen.findByRole("button", { name: /Toliau/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("į kurį miestą");
    await user.type(screen.getByLabelText("Miestas"), "Šiauliai");
    await user.click(screen.getByLabelText("Reikės ir parvežti atgal"));
    await user.click(screen.getByRole("button", { name: /Toliau/ }));
    await user.type(await screen.findByLabelText("Parašykite arba pasakykite"), "Reikia nuvežti ir parvežti");
    await user.click(await screen.findByRole("button", { name: /Suplanuoti prašymą/ }));
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    const [r] = await api.myRequests();
    expect(r).toMatchObject({ category: "ride", urgency: "planned", radius: 10000, published: false });
    expect(r.trip).toMatchObject({ city: "Šiauliai", returnTrip: true });
  });

  it("tells minors they cannot post", async () => {
    const api = await demoApi({ birth: yearsAgo(16), guardian: "tetis@pastas.lt" });
    renderWith(api, <NeedPage />);
    expect(await screen.findByText(/prašymų skelbti negali/)).toBeInTheDocument();
  });
});

describe("Galiu padėti", () => {
  it("shows nearby requests and offers help after the safety sheet", async () => {
    nav.path = "/padeti";
    const api = await demoApi({ birth: "1990-01-01" });
    renderWith(api, <HelpPage />);
    const user = userEvent.setup();
    const buttons = await screen.findAllByRole("button", { name: /Galiu padėti/ });
    expect(buttons.length).toBe(5);
    await user.click(buttons[0]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/prie durų ar viešoje vietoje/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Adresą pamatysite, kai/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /Pasiūlyti pagalbą/ }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/prasymas\//)));
  });

  it("minors get the parent reminder and only simple tasks", async () => {
    const api = await demoApi({ birth: yearsAgo(15), guardian: "mama@pastas.lt", confirmed: true });
    renderWith(api, <HelpPage />);
    const user = userEvent.setup();
    const buttons = await screen.findAllByRole("button", { name: /Galiu padėti/ });
    expect(screen.queryByText(/akumuliatorius/)).not.toBeInTheDocument();
    await user.click(buttons[0]);
    expect(await screen.findByText(/Į butą neikite/)).toBeInTheDocument();
  });

  it("minors waiting for the guardian see no requests", async () => {
    const api = await demoApi({ birth: yearsAgo(15), guardian: "mama@pastas.lt" });
    renderWith(api, <HelpPage />);
    expect(await screen.findByText(/Laukiame tėvų ar globėjo sutikimo/)).toBeInTheDocument();
  });
});

describe("chat", () => {
  it("hides the free-text box when a minor takes part", async () => {
    const api = await demoApi({ birth: "1990-01-01" });
    renderWith(api, <Chat requestId="x" messages={[]} canWrite freeText={false} otherName="Ona" />);
    expect(await screen.findByText(/tik paruoštas žinutes/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Žinutė")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Palikau prie durų" })).toBeInTheDocument();
  });
});
