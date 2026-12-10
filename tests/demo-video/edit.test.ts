// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  buildMainCut,
  buildSquareCut,
  END_CARD,
  ENGINEERING_LINE,
  validateTimings,
  type Timings,
} from "../../scripts/demo-video/edit";

const sample: Timings = {
  mum: {
    "1": [3, 16],
    "2": [16, 29],
    "3": [29, 44],
    "4b": [44, 54],
    "5": [54, 64],
    "6": [64, 74],
  },
  dad: { "4a": [3, 12] },
};
const durations = { mum: 80, dad: 18 };
const opts = { mum: "mum.mp4", dad: "dad.mp4", workDir: "work", out: "o.mp4" };

describe("validateTimings: bad cut points are caught before ffmpeg runs", () => {
  it("accepts the sample", () => {
    expect(() => validateTimings(sample, durations)).not.toThrow();
  });

  it("rejects a cut past the end of a take", () => {
    expect(() => validateTimings(sample, { mum: 70, dad: 18 })).toThrow(
      /past the end/,
    );
  });

  it("rejects a scene that ends before it starts", () => {
    const bad = { ...sample, dad: { "4a": [12, 3] as [number, number] } };
    expect(() => validateTimings(bad, durations)).toThrow(/ends before/);
  });

  it("rejects a main cut outside 60–90 seconds", () => {
    const long = {
      ...sample,
      mum: { ...sample.mum, "6": [64, 79] as [number, number] },
    };
    expect(() => validateTimings(long, { mum: 200, dad: 18 })).not.toThrow();
    const tooLong = {
      ...sample,
      mum: { ...sample.mum, "3": [29, 70] as [number, number] },
    };
    expect(() => validateTimings(tooLong, { mum: 200, dad: 18 })).toThrow(
      /main cut/,
    );
  });

  it("rejects a square cut outside 20–30 seconds", () => {
    const tooLong = { ...sample, dad: { "4a": [0, 18] as [number, number] } };
    expect(() => validateTimings(tooLong, durations)).toThrow(/square cut/);
  });
});

describe("scenes made of several spans, to cut dead time", () => {
  const multi: Timings = {
    ...sample,
    mum: {
      ...sample.mum,
      "2": [
        [16, 20],
        [24, 29],
      ],
    },
  };

  it("counts only the kept spans towards the main cut's length", () => {
    // Without the gap the main cut is 4 s shorter than the sample's 84 s: still valid.
    expect(() => validateTimings(multi, durations)).not.toThrow();
    const short = {
      ...multi,
      mum: { ...multi.mum, "3": [29, 31] as [number, number] },
    };
    // 84 - 4 - 13 = 67: still valid; dropping scene 5 and 6 too goes under 60.
    expect(() => validateTimings(short, durations)).not.toThrow();
    const tooShort = {
      ...short,
      mum: {
        ...short.mum,
        "5": [54, 55] as [number, number],
        "6": [64, 65] as [number, number],
      },
    };
    expect(() => validateTimings(tooShort, durations)).toThrow(/main cut/);
  });

  it("checks every span of a scene against the take", () => {
    const bad = {
      ...multi,
      mum: {
        ...multi.mum,
        "2": [
          [16, 20],
          [24, 95],
        ] as [number, number][],
      },
    };
    expect(() => validateTimings(bad, durations)).toThrow(/past the end/);
  });

  it("joins the spans of a scene in the graph", () => {
    const cut = buildMainCut(multi, opts);
    const graph = cut.args[cut.args.indexOf("-filter_complex") + 1];
    expect(graph).toContain("trim=start=16:end=20");
    expect(graph).toContain("trim=start=24:end=29");
  });
});

describe("buildMainCut: the 16:9 portfolio cut", () => {
  const cut = buildMainCut(sample, opts);
  const graph = cut.args[cut.args.indexOf("-filter_complex") + 1];

  it("renders 1920x1080 with Dad and Mum side by side", () => {
    expect(graph).toContain("1920:1080");
    expect(graph).toContain("hstack");
  });

  it("labels both halves and shows the engineering line and end card", () => {
    const texts = Object.values(cut.textFiles);
    expect(texts).toContain("Dad sees");
    expect(texts).toContain("Mum sees");
    expect(texts).toContain(ENGINEERING_LINE);
    expect(ENGINEERING_LINE).toBe(
      "Enforced by Postgres row-level security, and tested.",
    );
  });

  it("puts each part of the end card on its own line so it fits the frame", () => {
    expect(Object.values(cut.textFiles)).toContain(
      [
        "Wishwreath",
        "built by Max Daniels",
        "max-daniels.vercel.app",
        "github.com/max-adaniels/WishWreath",
      ].join("\n"),
    );
    expect(END_CARD.split(" · ")).toHaveLength(4);
  });

  it("centres multi-line cards", () => {
    expect(graph).toContain("text_align=C");
  });

  it("uses the takes and writes the output file last", () => {
    expect(cut.args).toContain("mum.mp4");
    expect(cut.args).toContain("dad.mp4");
    expect(cut.args.at(-1)).toBe("o.mp4");
  });
});

describe("buildSquareCut: the muted-first LinkedIn cut", () => {
  const cut = buildSquareCut(sample, opts);
  const graph = cut.args[cut.args.indexOf("-filter_complex") + 1];

  it("renders 1080x1080 with Dad above Mum", () => {
    expect(graph).toContain("1080:1080");
    expect(graph).toContain("vstack");
    expect(graph).not.toContain("hstack");
  });

  it("opens on the hook and ends on the engineering line, wrapped to fit", () => {
    const texts = Object.values(cut.textFiles);
    expect(texts).toContain("Your family can see it. You can't.");
    expect(texts).toContain(
      "Enforced by Postgres row-level security,\nand tested.",
    );
  });

  it("uses the square crops when given, so the halves stay readable", () => {
    const withSquare = buildSquareCut(
      { ...sample, squareCrop: { "4a": [800, 540, 450, 500] } },
      opts,
    );
    const g = withSquare.args[withSquare.args.indexOf("-filter_complex") + 1];
    expect(g).toContain("crop=800:540:450:500");
  });

  it("falls back to the main crop per half", () => {
    const c = buildSquareCut(
      {
        ...sample,
        crop: { "4b": [900, 900, 10, 20] },
        squareCrop: { "4a": [800, 540, 450, 500] },
      },
      opts,
    );
    const g = c.args[c.args.indexOf("-filter_complex") + 1];
    expect(g).toContain("crop=900:900:10:20");
  });
});

describe("validateTimings: empty scenes", () => {
  it("rejects a scene with no spans", () => {
    const bad = {
      ...sample,
      mum: { ...sample.mum, "2": [] as [number, number][] },
    };
    expect(() => validateTimings(bad, durations)).toThrow(/no spans/);
  });
});
