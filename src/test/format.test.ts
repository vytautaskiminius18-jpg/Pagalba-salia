import { describe, expect, it } from "vitest";
import { vocative } from "@/lib/format";

describe("vocative", () => {
  it.each([
    ["Vytautas", "Vytautai"],
    ["Vytautas Petraitis", "Vytautai"],
    ["Andrius", "Andriau"],
    ["Mikolajas", "Mikolajau"],
    ["Kęstutis", "Kęstuti"],
    ["Kęstys", "Kęsty"],
    ["Linus", "Linau"],
    ["Agnė", "Agne"],
    ["Rasa", "Rasa"],
    ["John", "John"],
  ])("%s -> %s", (name, want) => expect(vocative(name)).toBe(want));
});
