/**
 * Renders a demo cut with ffmpeg. Run from the repo root:
 *
 *   node scripts/demo-video/render.ts main|square [--final]
 *
 * Set FFMPEG / FFPROBE to the executables if they are not on PATH.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  buildMainCut,
  buildSquareCut,
  validateTimings,
  type Timings,
} from "./edit.ts";

const which = process.argv[2];
if (which !== "main" && which !== "square") {
  throw new Error(
    "Usage: node scripts/demo-video/render.ts main|square [--final]",
  );
}
const final = process.argv.includes("--final");
const ffmpeg = process.env.FFMPEG ?? "ffmpeg";
const ffprobe = process.env.FFPROBE ?? "ffprobe";

const workDir = "demo-video/work";
const mum = "demo-video/raw/mum.mp4";
const dad = "demo-video/raw/dad.mp4";
const out = `demo-video/out/${which}-${final ? "final" : "draft"}.mp4`;

const duration = (file: string) =>
  Number(
    execFileSync(ffprobe, [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      file,
    ]).toString(),
  );

const timings = JSON.parse(
  readFileSync("scripts/demo-video/timings.json", "utf8"),
) as Timings;
validateTimings(timings, { mum: duration(mum), dad: duration(dad) });

mkdirSync(workDir, { recursive: true });
mkdirSync(path.dirname(out), { recursive: true });
for (const font of ["georgia.ttf", "segoeui.ttf", "segoeuib.ttf"]) {
  copyFileSync(path.join("C:/Windows/Fonts", font), path.join(workDir, font));
}

const cut = (which === "main" ? buildMainCut : buildSquareCut)(timings, {
  mum,
  dad,
  workDir,
  out,
});
for (const [file, text] of Object.entries(cut.textFiles)) {
  writeFileSync(path.join(workDir, file), text, "utf8");
}

execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", ...cut.args], {
  stdio: "inherit",
});
console.log(`wrote ${out}`);
