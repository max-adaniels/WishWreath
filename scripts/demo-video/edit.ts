/**
 * Builds the two demo cuts from the Screen Browser takes with ffmpeg.
 *
 *   node scripts/demo-video/edit.ts main|square [--final]
 *
 * Reads scripts/demo-video/timings.json and demo-video/raw/{mum,dad}.mp4, writes
 * demo-video/out/{main,square}-{draft,final}.mp4. Text is passed to drawtext through files
 * (textfile=) so commas, colons and apostrophes need no filtergraph escaping.
 */

export type Span = [start: number, end: number];
/** Optional crop for a split-screen half, in source pixels: width, height, x, y. */
export type Crop = [w: number, h: number, x: number, y: number];

/** A scene is one span of a take, or several spans joined to cut dead time out. */
export type Scene = Span | Span[];

export type Timings = {
  mum: Record<"1" | "2" | "3" | "5" | "6", Scene> & { "4b": Span };
  dad: { "4a": Span };
  crop?: { "4a"?: Crop; "4b"?: Crop };
  /** Crops for the square cut's half-height halves; falls back to `crop`. */
  squareCrop?: { "4a"?: Crop; "4b"?: Crop };
};

export type CutOptions = {
  mum: string;
  dad: string;
  /** Relative folder holding the text files and fonts (relative avoids drive-letter escaping). */
  workDir: string;
  out: string;
};

export type Cut = { args: string[]; textFiles: Record<string, string> };

export const ENGINEERING_LINE =
  "Enforced by Postgres row-level security, and tested.";
export const END_CARD =
  "Wishwreath · built by Max Daniels · max-daniels.vercel.app · github.com/max-adaniels/WishWreath";
const TITLE = "Wishwreath · a private gift list for families";
const HOOK = "Your family can see it. You can't.";
const SQUARE_END = "Wishwreath · max-daniels.vercel.app";

const END_CARD_S = 4;
const SQUARE_TITLE_S = 3;
const SQUARE_END_S = 5;

const PINE = "0x1f4d3a";
const CREAM = "0xf7f3ec";

const len = ([a, b]: Span) => b - a;
const spansOf = (s: Scene): Span[] =>
  Array.isArray(s[0]) ? (s as Span[]) : [s as Span];
const sceneLen = (s: Scene) =>
  spansOf(s).reduce((sum, span) => sum + len(span), 0);

export function validateTimings(
  t: Timings,
  durations: { mum: number; dad: number },
): void {
  for (const [k, s] of Object.entries(t.mum)) {
    if (s.length === 0) throw new Error(`Scene mum ${k} has no spans`);
  }
  const spans: [string, Span, number][] = [
    ...Object.entries(t.mum).flatMap(([k, s]) =>
      spansOf(s).map(
        (span) => [`mum ${k}`, span, durations.mum] as [string, Span, number],
      ),
    ),
    ["dad 4a", t.dad["4a"], durations.dad],
  ];
  for (const [name, [a, b], max] of spans) {
    if (a < 0 || b <= a) throw new Error(`Scene ${name} ends before it starts`);
    if (b > max)
      throw new Error(`Scene ${name} runs past the end of its take (${max}s)`);
  }
  const split = len(t.dad["4a"]) + len(t.mum["4b"]);
  const square = SQUARE_TITLE_S + split + SQUARE_END_S;
  if (square < 20 || square > 30)
    throw new Error(
      `The square cut would be ${square.toFixed(1)}s, not 20–30s`,
    );
  const main =
    sceneLen(t.mum["1"]) +
    sceneLen(t.mum["2"]) +
    sceneLen(t.mum["3"]) +
    split +
    sceneLen(t.mum["5"]) +
    sceneLen(t.mum["6"]) +
    END_CARD_S;
  if (main < 60 || main > 90)
    throw new Error(`The main cut would be ${main.toFixed(1)}s, not 60–90s`);
}

/** drawtext with the text read from a file in the work folder. */
function text(
  file: string,
  opts: CutOptions,
  style: {
    size: number;
    color: string;
    x: string;
    y: string;
    font: string;
    box?: boolean;
    /** Centre each line of a multi-line text. */
    center?: boolean;
    enable?: string;
  },
): string {
  const parts = [
    `textfile=${opts.workDir}/${file}`,
    `fontfile=${opts.workDir}/${style.font}`,
    `fontsize=${style.size}`,
    `fontcolor=${style.color}`,
    `x=${style.x}`,
    `y=${style.y}`,
  ];
  if (style.box) parts.push(`box=1`, `boxcolor=${PINE}@0.92`, `boxborderw=18`);
  if (style.center) parts.push(`text_align=C`, `line_spacing=18`);
  if (style.enable) parts.push(`enable='${style.enable}'`);
  return `drawtext=${parts.join(":")}`;
}

function trim(
  input: number,
  scene: Scene,
  label: string,
  video: string,
): string[] {
  const spans = spansOf(scene);
  if (spans.length === 1) {
    const [a, b] = spans[0];
    return [
      `[${input}:v]trim=start=${a}:end=${b},setpts=PTS-STARTPTS,${video}[v${label}]`,
      `[${input}:a]atrim=start=${a}:end=${b},asetpts=PTS-STARTPTS[a${label}]`,
    ];
  }
  // Several spans: cut each one, join them, then apply the scene's video filters once.
  const parts = spans.flatMap(([a, b], i) => [
    `[${input}:v]trim=start=${a}:end=${b},setpts=PTS-STARTPTS[v${label}p${i}]`,
    `[${input}:a]atrim=start=${a}:end=${b},asetpts=PTS-STARTPTS[a${label}p${i}]`,
  ]);
  const pads = spans.map((_, i) => `[v${label}p${i}][a${label}p${i}]`).join("");
  return [
    ...parts,
    `${pads}concat=n=${spans.length}:v=1:a=1[v${label}j][a${label}]`,
    `[v${label}j]${video}[v${label}]`,
  ];
}

const full = "scale=1920:1080,fps=30,setsar=1";

/** One half of the split: optional crop, then fit inside w x h on the cream background. */
function half(crop: Crop | undefined, w: number, h: number): string {
  const c = crop ? `crop=${crop.join(":")},` : "";
  return `${c}scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=${CREAM},fps=30,setsar=1`;
}

/** The secrecy split: Dad plays while Mum waits on her first frame, then Mum plays. */
function split(
  t: Timings,
  stack: "hstack" | "vstack",
  w: number,
  h: number,
  crop: Timings["crop"] = t.crop,
): string[] {
  const la = len(t.dad["4a"]);
  const lb = len(t.mum["4b"]);
  return [
    ...trim(
      1,
      t.dad["4a"],
      "dad",
      `${half(crop?.["4a"], w, h)},tpad=stop_mode=clone:stop_duration=${lb}`,
    ),
    ...trim(
      0,
      t.mum["4b"],
      "mum",
      `${half(crop?.["4b"], w, h)},tpad=start_mode=clone:start_duration=${la}`,
    ),
    `[vdad][vmum]${stack}=inputs=2[vsplit0]`,
    `[adad][amum]concat=n=2:v=0:a=1[asplit]`,
  ];
}

const encode = [
  "-c:v",
  "libx264",
  "-crf",
  "18",
  "-preset",
  "medium",
  "-pix_fmt",
  "yuv420p",
  "-c:a",
  "aac",
  "-b:a",
  "160k",
  "-movflags",
  "+faststart",
];

export function buildMainCut(t: Timings, opts: CutOptions): Cut {
  const lsplit = len(t.dad["4a"]) + len(t.mum["4b"]);
  const textFiles = {
    "title.txt": TITLE,
    "dad.txt": "Dad sees",
    "mum.txt": "Mum sees",
    "engineering.txt": ENGINEERING_LINE,
    "end.txt": END_CARD.split(" · ").join("\n"),
  };
  const label = { size: 40, color: CREAM, font: "segoeuib.ttf", box: true };
  const graph = [
    ...trim(
      0,
      t.mum["1"],
      "1",
      `${full},${text("title.txt", opts, { ...label, size: 48, x: "(w-text_w)/2", y: "h-170", enable: `gte(t,${Math.max(0, sceneLen(t.mum["1"]) - 5)})` })}`,
    ),
    ...trim(0, t.mum["2"], "2", full),
    ...trim(0, t.mum["3"], "3", full),
    ...split(t, "hstack", 960, 1080),
    `[vsplit0]${text("dad.txt", opts, { ...label, x: "40", y: "40" })},${text("mum.txt", opts, { ...label, x: "1000", y: "40" })},${text("engineering.txt", opts, { ...label, size: 44, x: "(w-text_w)/2", y: "h-150", enable: `gte(t,${Math.max(0, lsplit - 6)})` })}[vsplit]`,
    ...trim(0, t.mum["5"], "5", full),
    ...trim(0, t.mum["6"], "6", full),
    `color=c=${PINE}:s=1920x1080:r=30:d=${END_CARD_S},setsar=1,${text("end.txt", opts, { size: 44, color: CREAM, font: "georgia.ttf", x: "(w-text_w)/2", y: "(h-text_h)/2", center: true })}[vend]`,
    `anullsrc=r=48000:cl=stereo,atrim=duration=${END_CARD_S}[aend]`,
    `[v1][a1][v2][a2][v3][a3][vsplit][asplit][v5][a5][v6][a6][vend][aend]concat=n=7:v=1:a=1[v][a]`,
  ].join(";");
  return {
    textFiles,
    args: [
      "-y",
      "-i",
      opts.mum,
      "-i",
      opts.dad,
      "-filter_complex",
      graph,
      "-map",
      "[v]",
      "-map",
      "[a]",
      ...encode,
      opts.out,
    ],
  };
}

export function buildSquareCut(t: Timings, opts: CutOptions): Cut {
  const textFiles = {
    "hook.txt": HOOK,
    "dad.txt": "Dad sees",
    "mum.txt": "Mum sees",
    "engineering.txt": ENGINEERING_LINE.replace(", ", ",\n"),
    "square-end.txt": SQUARE_END,
  };
  const label = { size: 34, color: CREAM, font: "segoeuib.ttf", box: true };
  const card = (file: string, d: number, name: string, second?: string) =>
    `color=c=${PINE}:s=1080x1080:r=30:d=${d},setsar=1,${text(file, opts, { size: 56, color: CREAM, font: "georgia.ttf", x: "(w-text_w)/2", y: second ? "(h/2)-150" : "(h-text_h)/2", center: true })}${second ? `,${text(second, opts, { size: 38, color: CREAM, font: "segoeui.ttf", x: "(w-text_w)/2", y: "(h/2)+90" })}` : ""}[v${name}]`;
  const graph = [
    card("hook.txt", SQUARE_TITLE_S, "hook"),
    `anullsrc=r=48000:cl=stereo,atrim=duration=${SQUARE_TITLE_S}[ahook]`,
    ...split(t, "vstack", 1080, 540, {
      "4a": t.squareCrop?.["4a"] ?? t.crop?.["4a"],
      "4b": t.squareCrop?.["4b"] ?? t.crop?.["4b"],
    }),
    `[vsplit0]scale=1080:1080,${text("dad.txt", opts, { ...label, x: "30", y: "30" })},${text("mum.txt", opts, { ...label, x: "30", y: "570" })}[vsplit]`,
    card("engineering.txt", SQUARE_END_S, "end", "square-end.txt"),
    `anullsrc=r=48000:cl=stereo,atrim=duration=${SQUARE_END_S}[aend]`,
    `[vhook][ahook][vsplit][asplit][vend][aend]concat=n=3:v=1:a=1[v][a]`,
  ].join(";");
  return {
    textFiles,
    args: [
      "-y",
      "-i",
      opts.mum,
      "-i",
      opts.dad,
      "-filter_complex",
      graph,
      "-map",
      "[v]",
      "-map",
      "[a]",
      ...encode,
      opts.out,
    ],
  };
}
