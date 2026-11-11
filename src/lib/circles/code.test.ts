import { describe, expect, it } from "vitest";
import { CODE_LENGTH, digitsOf, formatCode, parseCode } from "./invite";
import { generateJoinCode } from "./invite-token";

describe("generateJoinCode", () => {
  it("is always exactly eight digits, including leading zeros", () => {
    for (let i = 0; i < 2000; i++) {
      expect(generateJoinCode()).toMatch(/^[0-9]{8}$/);
    }
  });

  it("does not repeat in a run of draws (it is random, not a counter)", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) seen.add(generateJoinCode());
    expect(seen.size).toBeGreaterThan(495);
  });

  it("uses the whole range, not just some digits", () => {
    const first = new Set<string>();
    const all = new Set<string>();
    for (let i = 0; i < 4000; i++) {
      const c = generateJoinCode();
      first.add(c[0]);
      for (const ch of c) all.add(ch);
    }
    expect(first.size).toBe(10);
    expect(all.size).toBe(10);
  });
});

describe("code input helpers", () => {
  it("formats into groups of four as it is typed", () => {
    expect(formatCode("")).toBe("");
    expect(formatCode("1")).toBe("1");
    expect(formatCode("1234")).toBe("1234");
    expect(formatCode("12345")).toBe("1234 5");
    expect(formatCode("12345678")).toBe("1234 5678");
  });

  it("ignores anything that is not a digit and stops at eight", () => {
    expect(digitsOf("12ab-34 56x78")).toBe("12345678");
    expect(digitsOf("1234567890")).toBe("12345678");
    expect(formatCode("1234-5678-9")).toBe("1234 5678");
    expect(CODE_LENGTH).toBe(8);
  });

  it("parses only complete codes", () => {
    expect(parseCode("1234 5678")).toBe("12345678");
    expect(parseCode(" 1234-5678 ")).toBe("12345678");
    expect(parseCode("00417293")).toBe("00417293");
    expect(parseCode("1234567")).toBeNull();
    expect(parseCode("123456789")).toBeNull();
    expect(parseCode("abcdefgh")).toBeNull();
    expect(parseCode("")).toBeNull();
  });
});
