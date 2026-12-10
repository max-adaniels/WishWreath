# Wishwreath demo video: design

Date: 2026-12-10
Status: draft, awaiting approval

## Intent

A portfolio demo of Wishwreath. The viewer is a hiring manager or engineer deciding whether Max can
ship a real product. The story they should leave with: **"He saw a real problem, built a whole
product for it, and made the hard part correct."** The hard part is secrecy: you never see who bought
what on your own list, and that rule is enforced by Postgres row-level security, not just hidden in
the UI.

## Deliverables

1. **Main cut**: 16:9, 1920x1080 MP4, 60–90 s (target ~80 s), AI voiceover, burned-in captions and
   key on-screen text so it works muted.
2. **LinkedIn cut**: square 1080x1080 MP4, 20–30 s, only the secrecy moment, from the same footage.
   Must work fully muted.

## Goals

- Show four flows: create a Circle, add wishes, secrecy, backup.
- Make secrecy the hero beat: Dad's view and Mum's view side by side at the same moment.
- Land the engineering point in one line of on-screen text (database-enforced, tested).
- End on a call to action for the portfolio and the code.

## Non-goals

- Not a sign-up pitch (the app is invite-only).
- Not a full tour: no email digest, two-factor, PWA install, activity feed or account settings.
- No real deployment, no changes to production data or production config.

## Anti-goals (a failure even if the video "works")

- Any real family name, email or wish visible, or any write to the hosted Supabase project.
- Any money spent. Only free tiers and free tools (Max).
- Claims the app does not back up (every narrated claim must match the code).
- Double captions (Screen Browser's and ours on screen at once).
- A split screen where the key text ("I bought this", "Bought by you", Mum's unmarked wish) is too
  small to read, especially in the square cut.
- Dead time: sign-in screens, loading spinners or the Next.js dev badge in the final cut.

## Constraints (found in the project and tools)

- `.env.local` points at the **hosted** Supabase project (the families' live data). Recording uses a
  **local** Supabase in Docker instead, with a seeded demo family.
- Screen Browser records from the cloud and cannot open `localhost`. The app and the Supabase API both
  need public tunnels, because the recording browser calls Supabase directly. `cloudflared` 2026.12.0
  is installed (`C:\Program Files (x86)\cloudflared\cloudflared.exe`); quick tunnels are free.
- The app's CSP is built from `NEXT_PUBLIC_SUPABASE_URL` (`src/lib/security-headers.ts`), so pointing
  that variable at the Supabase tunnel keeps the CSP consistent.
- Screen Browser: one sign-in (auth guide) per project, so two demo users means two projects. 100 free
  credits at 10 credits per video minute. Free plan: Standard voice, 1080p, small Screen Browser logo
  (accepted, no spend); headline, tooltip, confetti, freeze and speed effects are skipped. Captions,
  highlights, zoom, chapters, dim, blur and annotations work.
- Screen Browser's first run of a guide does a walk-through and then records, so every step runs
  twice. Steps that create data must survive that (reset between runs, or `walk_first: false`).
- Screen Browser's `video_url` is a signed link valid for 15 minutes: download each take as an MP4
  straight away.
- Editing is local with **ffmpeg 9.1** (Gyan full build, installed via winget; has `drawtext`,
  `subtitles`/`ass`, `hstack`, `vstack`). VideoDB is dropped: its free plan cannot export an MP4.

## Approaches considered

- **A. One long take** signing in and out as each user. Simplest edit, but sign-ins waste 10–15 s,
  secrecy plays as before/after instead of side by side, one mistake redoes everything, and the square
  cut has no split screen. Rejected.
- **B. Scenes from two demo users, cut together in an editor.** Picked by Max. Strongest secrecy
  beat, and the LinkedIn cut reuses the secrecy scene. The editor was VideoDB, now ffmpeg (Max).
- **C. B plus Creative Claw voice and music.** Only if it can be done for free; decided after the
  draft.

## Decided

- Audience: portfolio viewers (Max).
- 16:9 main cut with voiceover, burned-in captions and key on-screen text (Max).
- Square 20–30 s LinkedIn cut of the secrecy moment from the same footage (Max).
- Local Supabase with a seeded demo family (Max).
- Approach B (Max).
- No money spent (Max).
- Edit locally with ffmpeg instead of VideoDB (Max).
- Script shown to Max before any recording; draft video shown before final edits (Max).

## The demo family (my call)

Made-up, matching the README screenshot: **Mum** (Circle owner), **Dad** (buyer), plus **Mia** and
**Gran** so the Circle looks lived-in. Circle name: **"Christmas 2026"**. Wishes use all four kinds
(want, need, wear, read), rand prices and realistic shop links. Demo users: confirmed email, no
two-factor, test passwords stored only in the seed file and Screen Browser variables, never in guides
or chat.

## Takes (my call)

Two takes keep Screen Browser credits low (each run is billed per video minute):

- **Mum take** (Mum project): scenes 1, 2, 3, 4b, 5, 6 in story order, one guide (~70 s, ~7–10
  credits).
- **Dad take** (Dad project): scene 4a, one guide (~20 s, ~2–3 credits).

ffmpeg cuts both takes into scenes by timestamp. A reshoot means redoing a whole take; 100 credits
covers several rounds.

**Continuity:** scene 2 does **not** create "Christmas 2026". The README says you can be in more than
one Circle ("your family, your in-laws"), so scene 2 creates a second Circle, **"The in-laws"**, shows
its invite code, then returns to the seeded "Christmas 2026" for scenes 3–6. The narration covers the
return in one line. The seed/reset script deletes "The in-laws" and the wish added in scene 3 so takes
can be repeated.

**Tunnel exposure:** the local Supabase stack uses well-known default keys, so a public tunnel lets
anyone with the URL read and change the demo data. Mitigation: tunnels run only during a recording
window, the database holds only demo data, and the tunnels are closed straight after.

## Scenes

Timings are targets for the ~80 s main cut.

| # | Scene | Who | Shows | ~s |
|---|-------|-----|-------|----|
| 1 | Hook + problem | Mum | Circle home with everyone's lists | 0–12 |
| 2 | Create a Circle | Mum | New Circle "The in-laws" → created → invite code | 12–24 |
| 3 | Add wishes | Mum | My list → add a wish with kind, note, price, link | 24–40 |
| 4a | Secrecy, buyer | Dad | Mum's list → "I bought this" → marked bought | 40–60 (split) |
| 4b | Secrecy, recipient | Mum | My list, same wish, no mark | 40–60 (split) |
| 5 | Backup | Mum | Settings → Backup card ("never the ones for you") → Download a backup | 60–70 |
| 6 | Call to action | Mum | Circle home, then end card | 70–82 |

Scene 4 is the hero: ffmpeg places 4a and 4b side by side (main cut, `hstack`) or stacked (square cut,
`vstack`), cropped to the relevant cards so the text stays readable, with labels "Dad sees" / "Mum
sees", then the text **"Enforced by Postgres row-level security, and tested."** Narration for scene 4
comes from one take; the other is muted.

Scene 5 has a second, quieter secrecy beat worth narrating: the backup also leaves out bought marks on
the owner's own wishes (`src/lib/circles/backup.ts`).

## Narration and captions

- The script (hook → problem → flows → call to action) is written from the code, then **shown to Max
  for approval before any recording**. Every claim gets checked against the code.
- Narration lives in each guide's `[CAPTION]` lines, one voice across both projects.
- Captions: Screen Browser burns in its caption lines. If they are clean and readable, they are the
  captions and ffmpeg adds only titles, labels and the end card. If not (or if the split screen makes
  them unreadable), ffmpeg burns in an `.srt`/`.ass` file built from the script instead, cropping
  Screen Browser's out where needed. Never both on screen.
- On-screen text (ffmpeg `drawtext`): scene labels, the scene 4 split labels and engineering line, and
  an end card: "Wishwreath · built by Max Daniels · max-daniels.vercel.app ·
  github.com/max-adaniels/WishWreath" (the GitHub link only if the repo is public).
- Type follows the app's design brief (Fraunces / Inter, its colours), using TTF/OTF font files.

## Recording setup (my calls)

- Serve a **production build** locally (`pnpm build && pnpm start`) for recording, not `pnpm dev`:
  no dev badge or overlay in the video, faster pages, and https through the tunnel works for secure
  cookies.
- Point the app at local Supabase through a gitignored `.env.production.local`, so `.env.local` is
  never edited. (Next loads `.env.production.local` ahead of `.env.local` for `next build`/`start`.)
- A re-runnable seed/reset script for the demo family, so any take can be reshot from a known state.

## Where files go (my call)

- Seed script and ffmpeg scripts: `scripts/demo-video/` in the repo.
- Raw takes, intermediate files and final MP4s: `demo-video/` at the repo root, gitignored (large
  binaries stay out of git). Max decides later where the finals are published.

## Review gates

1. Script → Max approves before recording.
2. Draft main cut and square cut → Max reviews before final edits. Option C decided here.
3. Final MP4s delivered.

## Left to the builder

- Exact Screen Browser guide wording, effects and pacing within the scene timings.
- Seed script format (SQL or a Node script against the local stack).
- ffmpeg details: transitions, label styling, crop and scale for the split screens.
