import { describe, expect, it } from "vitest";
import { hasTwoFactor, needsSecondStep, parseAuthCode } from "./second-step";

const verified = [{ factor_type: "totp", status: "verified" }];
const unverified = [{ factor_type: "totp", status: "unverified" }];

describe("parseAuthCode", () => {
  it("accepts six digits, with or without spaces and dashes", () => {
    expect(parseAuthCode("123456")).toBe("123456");
    expect(parseAuthCode("123 456")).toBe("123456");
    expect(parseAuthCode(" 123-456 ")).toBe("123456");
    expect(parseAuthCode("000123")).toBe("000123");
  });

  it("refuses anything else", () => {
    for (const bad of ["", "12345", "1234567", "abcdef", "12 34 5x"]) {
      expect(parseAuthCode(bad), bad).toBeNull();
    }
  });
});

describe("hasTwoFactor", () => {
  it("counts only a finished authenticator-app setup", () => {
    expect(hasTwoFactor(verified)).toBe(true);
    expect(hasTwoFactor(unverified)).toBe(false);
    expect(hasTwoFactor([])).toBe(false);
    expect(hasTwoFactor(null)).toBe(false);
    expect(hasTwoFactor(undefined)).toBe(false);
    expect(hasTwoFactor([{ factor_type: "phone", status: "verified" }])).toBe(
      false,
    );
  });
});

describe("needsSecondStep", () => {
  it("is true only for a two-factor user whose session has not done the code step", () => {
    expect(needsSecondStep(verified, "aal1")).toBe(true);
    expect(needsSecondStep(verified, undefined)).toBe(true);
    expect(needsSecondStep(verified, null)).toBe(true);
    expect(needsSecondStep(verified, "aal2")).toBe(false);
  });

  it("is false for everyone who has not turned it on", () => {
    expect(needsSecondStep([], "aal1")).toBe(false);
    expect(needsSecondStep(null, "aal1")).toBe(false);
    expect(needsSecondStep(unverified, "aal1")).toBe(false);
  });
});
