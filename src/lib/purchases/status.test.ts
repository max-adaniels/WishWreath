import { describe, expect, it } from "vitest";
import { buyerLabel, canUndo, type Purchase } from "./status";

const p = (over: Partial<Purchase> = {}): Purchase => ({
  item_id: "i1",
  buyer_id: "bob",
  buyer_name: "Bob",
  purchased_at: "2026-12-02T10:00:00Z",
  ...over,
});
const members = new Set(["alice", "bob", "cara"]);

describe("buyerLabel", () => {
  it("says 'you' for your own purchase", () => {
    expect(
      buyerLabel(p({ buyer_id: "cara", buyer_name: "Cara" }), "cara", members),
    ).toBe("you");
  });

  it("uses the buyer's name while they are in the Circle", () => {
    expect(buyerLabel(p(), "cara", members)).toBe("Bob");
  });

  it("says 'a former member' once the buyer has left", () => {
    expect(buyerLabel(p(), "cara", new Set(["alice", "cara"]))).toBe(
      "a former member",
    );
  });

  it("says 'a former member' when the buyer's account is gone", () => {
    expect(buyerLabel(p({ buyer_id: null }), "cara", members)).toBe(
      "a former member",
    );
    expect(buyerLabel(p({ buyer_name: null }), "cara", members)).toBe(
      "a former member",
    );
  });
});

describe("canUndo", () => {
  it("is true only for the person who bought it", () => {
    expect(canUndo(p(), "bob")).toBe(true);
    expect(canUndo(p(), "cara")).toBe(false);
    expect(canUndo(p({ buyer_id: null }), "cara")).toBe(false);
  });
});
