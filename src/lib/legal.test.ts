import { describe, expect, it } from "vitest";
import { LEGAL, legalIsFilledIn } from "./legal";

describe("legal details", () => {
  it("are all filled in, so the pages show no bracketed placeholders", () => {
    expect(legalIsFilledIn()).toBe(true);
    expect(Object.values(LEGAL).join(" ")).not.toMatch(/\[[A-Z ]+\]/);
  });

  it("notices a leftover placeholder", () => {
    expect(legalIsFilledIn({ a: "Max", b: "[CONTACT EMAIL]" })).toBe(false);
  });
});
