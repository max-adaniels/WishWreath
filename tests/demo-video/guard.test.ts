// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assertLocalSupabase } from "../../scripts/demo-video/guard";

describe("assertLocalSupabase: the demo seed only ever touches a local stack", () => {
  it("accepts the local Supabase API on 127.0.0.1 and localhost", () => {
    expect(() => assertLocalSupabase("http://127.0.0.1:54321")).not.toThrow();
    expect(() => assertLocalSupabase("http://localhost:54321")).not.toThrow();
  });

  it("refuses a hosted Supabase project", () => {
    expect(() => assertLocalSupabase("https://abcd.supabase.co")).toThrow(
      /Refusing to seed/,
    );
  });

  it("refuses a tunnel URL, even though it leads to the local stack", () => {
    expect(() => assertLocalSupabase("https://x.trycloudflare.com")).toThrow(
      /Refusing to seed/,
    );
  });

  it("refuses an empty or missing URL", () => {
    expect(() => assertLocalSupabase("")).toThrow(/Refusing to seed/);
  });

  it("refuses a lookalike host that only starts with localhost", () => {
    expect(() =>
      assertLocalSupabase("http://localhost.evil.example:54321"),
    ).toThrow(/Refusing to seed/);
  });
});
