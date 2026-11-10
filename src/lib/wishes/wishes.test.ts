import { describe, expect, it } from "vitest";
import { CATEGORIES } from "./categories";
import { hostOf, normalizeUrl } from "./links";
import { centsToInput, formatRand, parsePriceToCents } from "./price";
import { parseWishForm } from "./validation";

function form(fields: Record<string, string | string[]>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    for (const item of Array.isArray(v) ? v : [v]) fd.append(k, item);
  }
  return fd;
}

describe("categories", () => {
  it("are always Want, Need, Wear, Read in that order", () => {
    expect(CATEGORIES.map((c) => c.label)).toEqual([
      "Want",
      "Need",
      "Wear",
      "Read",
    ]);
  });
});

describe("normalizeUrl", () => {
  it("keeps http and https links", () => {
    expect(normalizeUrl("https://shop.test/a?b=1")).toBe(
      "https://shop.test/a?b=1",
    );
    expect(normalizeUrl("http://shop.test/a")).toBe("http://shop.test/a");
  });

  it("adds https:// when no scheme was typed", () => {
    expect(normalizeUrl("amazon.co.za/dp/123")).toBe(
      "https://amazon.co.za/dp/123",
    );
    expect(normalizeUrl("  www.takealot.com  ")).toBe(
      "https://www.takealot.com/",
    );
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,<script>1</script>",
    "ftp://files.test/a",
    "file:///etc/passwd",
    "mailto:a@b.co",
    "vbscript:x",
    "https://",
    "not a url",
    "localhost",
    "",
    "   ",
  ])("refuses %j", (input) => {
    expect(normalizeUrl(input)).toBeNull();
  });

  it("refuses very long links", () => {
    expect(normalizeUrl(`https://shop.test/${"a".repeat(2000)}`)).toBeNull();
  });

  it("shows a friendly host name", () => {
    expect(hostOf("https://www.amazon.co.za/dp/1")).toBe("amazon.co.za");
  });
});

describe("price", () => {
  it.each([
    ["", null],
    ["   ", null],
    ["499", 49900],
    ["1 299", 129900],
    ["1299,50", 129950],
    ["49.9", 4990],
    ["R 49.99", 4999],
    ["0", 0],
  ])("parses %j", (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it.each(["-5", "abc", "1.234", "12,", "1e5", "10000001"])(
    "rejects %j",
    (input) => {
      expect(parsePriceToCents(input)).toBeUndefined();
    },
  );

  it("formats rand amounts", () => {
    expect(formatRand(129900)).toBe("R 1 299");
    expect(formatRand(4999)).toBe("R 49,99");
  });

  it("round-trips for the edit box", () => {
    expect(centsToInput(249900)).toBe("2499");
    expect(centsToInput(4999)).toBe("49.99");
    expect(centsToInput(null)).toBe("");
  });
});

describe("parseWishForm", () => {
  const base = { title: "Headphones", category: "want" };

  it("accepts a minimal item", () => {
    const r = parseWishForm(form(base));
    expect(r).toEqual({
      ok: true,
      data: {
        title: "Headphones",
        category: "want",
        note: null,
        priceCents: null,
        links: [],
      },
    });
  });

  it("cleans every field and keeps the link order", () => {
    const r = parseWishForm(
      form({
        title: "  Boots ",
        category: "wear",
        note: " Size 8 ",
        price: "R 1 299",
        linkUrl: ["shop-a.test/x", "", "https://shop-b.test/y"],
        linkLabel: ["Shop A", "", ""],
      }),
    );
    expect(r).toEqual({
      ok: true,
      data: {
        title: "Boots",
        category: "wear",
        note: "Size 8",
        priceCents: 129900,
        links: [
          { url: "https://shop-a.test/x", label: "Shop A" },
          { url: "https://shop-b.test/y", label: null },
        ],
      },
    });
  });

  it("names every invalid link at once, not just the last", () => {
    const r = parseWishForm(
      form({
        title: "Boots",
        category: "wear",
        linkUrl: ["javascript:x", "https://ok.test/a", "ftp://y.test"],
        linkLabel: ["", "", ""],
      }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.fieldErrors.links).toContain("Link 1 needs");
      expect(r.fieldErrors.links).toContain("Link 3 needs");
      expect(r.fieldErrors.links).not.toContain("Link 2");
    }
  });

  it("reports one problem per field", () => {
    const r = parseWishForm(
      form({
        title: "",
        category: "toys",
        note: "x".repeat(501),
        price: "free",
        linkUrl: "javascript:alert(1)",
        linkLabel: "",
      }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.fieldErrors).sort()).toEqual([
        "category",
        "links",
        "note",
        "price",
        "title",
      ]);
    }
  });

  it("refuses more than 5 links", () => {
    const urls = Array.from({ length: 6 }, (_, i) => `https://shop.test/${i}`);
    const r = parseWishForm(
      form({ ...base, linkUrl: urls, linkLabel: urls.map(() => "") }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fieldErrors.links).toMatch(/up to 5/);
  });

  it("a label with no link is an error, not silently dropped", () => {
    const r = parseWishForm(form({ ...base, linkUrl: "", linkLabel: "Shop" }));
    expect(r.ok).toBe(false);
  });

  it("refuses a label over 40 characters", () => {
    const r = parseWishForm(
      form({ ...base, linkUrl: "shop.test", linkLabel: "x".repeat(41) }),
    );
    expect(r.ok).toBe(false);
  });
});
