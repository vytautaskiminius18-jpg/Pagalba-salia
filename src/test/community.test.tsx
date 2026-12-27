import { readFileSync } from "node:fs";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { demoApi, renderWith } from "./helpers";
import { AppShell } from "@/components/AppShell";
import { Home } from "@/screens/Home";
import { membersWord } from "@/lib/format";
import towns from "@/lib/towns.json";

const HomePage = () => <AppShell bare><Home /></AppShell>;

it("home shows members per town and counts you in once you choose yours", async () => {
  renderWith(await demoApi({ name: "Rasa", birth: "1980-02-02" }), <HomePage />);
  expect((await screen.findByText("Naujoji Akmenė", { selector: "span" })).closest("li")).toHaveTextContent("32 nariai");
  await userEvent.selectOptions(screen.getByLabelText("Iš kur jūs?"), "Naujoji Akmenė");
  expect(await screen.findByText("Keisti miestą")).toBeInTheDocument();
  expect(screen.getByText("Naujoji Akmenė", { selector: "span" }).closest("li")).toHaveTextContent("33 nariai");
});

it("shows nothing while the totals are unknown", async () => {
  const api = await demoApi({ name: "Rasa", birth: "1980-02-02" });
  api.communityTowns = async () => null;
  renderWith(api, <HomePage />);
  expect(await screen.findByText(/Pavojus gyvybei/)).toBeInTheDocument();
  expect(screen.queryByText("Mūsų bendruomenė auga")).not.toBeInTheDocument();
});

it("uses the right Lithuanian word", () => {
  expect([1, 7, 10, 11, 21, 32].map((n) => `${n} ${membersWord(n)}`)).toEqual(["1 narys", "7 nariai", "10 narių", "11 narių", "21 narys", "32 nariai"]);
});

it("the database knows exactly the towns the app offers", () => {
  for (const file of ["supabase/schema.sql", "supabase/miestai.sql"]) {
    const sql = readFileSync(file, "utf8").split(/insert into towns values/)[1].split(/;|on conflict/)[0];
    expect([...sql.matchAll(/\('([^']+)'\)/g)].map((m) => m[1]), file).toEqual(towns);
  }
});
