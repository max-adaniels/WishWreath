# Wishwreath Demo Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce an ~80 s 16:9 portfolio demo and a 20–30 s square LinkedIn cut of Wishwreath, recorded with Screen Browser against a local, seeded demo family and edited locally with ffmpeg, at zero cost.

**Architecture:** A local Supabase stack (Docker) is reset and seeded with a made-up family by a guarded Node script. A local production build of the app and the Supabase API are exposed through two `cloudflared` quick tunnels. Screen Browser records two takes (Mum, Dad) from narrated guides. A Node script turns a timings file into ffmpeg commands that cut, stack, label and caption the takes into two MP4s.

**Tech Stack:** Node 26 (runs `.ts` directly), `@supabase/supabase-js` admin client, Supabase CLI via `npx supabase`, Docker, cloudflared 2026.12.0, Screen Browser MCP, ffmpeg 9.1 (Gyan full build), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-demo-video-design.md`

## Global Constraints

- No money spent: Screen Browser free credits only (100 available, 10 per video minute); no VideoDB, no paid Creative Claw.
- Never read from or write to the hosted Supabase project. `.env.local` is never edited.
- The app is pointed at local Supabase only through gitignored `.env.production.local`.
- Demo family: Mum (Circle owner), Dad, Mia, Gran. Circle "Christmas 2026". Scene 2 creates "The in-laws".
- Demo emails use the reserved `.test` domain: `mum@demo.wishwreath.test`, `dad@…`, `mia@…`, `gran@…`.
- Test passwords live only in `scripts/demo-video/family.ts` and Screen Browser variables, never in guides, chat or commits of real secrets.
- Main cut 1920x1080, 60–90 s (target ~80 s). Square cut 1080x1080, 20–30 s.
- Scene 4 labels: "Dad sees" / "Mum sees". Engineering line, verbatim: "Enforced by Postgres row-level security, and tested."
- End card, verbatim: "Wishwreath · built by Max Daniels · max-daniels.vercel.app · github.com/max-adaniels/WishWreath" (drop the GitHub part if the repo is not public).
- Never both Screen Browser captions and ffmpeg captions on screen at once.
- Production build for recording (`pnpm build && pnpm start`), never `pnpm dev`.
- Review gates: Max approves the script before recording; Max reviews draft cuts before final edits.
- Ask Max before every commit and before any push.
- Shell is PowerShell 5.1: no `&&`; use `;` with `if ($?)`.

## Review Focus

1. **Seed pointed at the hosted database** (a stale env var or the wrong file loaded): the seed must refuse any Supabase URL that is not `http://127.0.0.1` / `http://localhost`. Test in Task 1.
2. **Re-running a take on dirty data** (a second "The in-laws", the scene 3 wish added twice, Dad's purchase already present so "I bought this" is missing): reset + seed must return to the exact starting state. Verified in Task 1 by running seed twice and checking counts.
3. **Real names leaking on screen**: no seeded string may contain "Max", "Daniels" or a non-`.test` email. Test in Task 1.
4. **Unreadable split screen in the square cut**: each half must be cropped to the wish card area, not the whole page scaled down. Checked by extracting a frame in Task 5.
5. **Timings out of bounds** (a cut point past the end of a take, a square cut outside 20–30 s): the edit builder must reject them before calling ffmpeg. Test in Task 5.

---

### Task 1: Local stack, guarded seed for the demo family

**Files:**
- Create: `supabase/config.toml` (via `npx supabase init`; keep existing migrations)
- Create: `scripts/demo-video/family.ts` (pure data: users, Circle, wishes, links, existing purchases)
- Create: `scripts/demo-video/guard.ts`
- Create: `scripts/demo-video/seed.ts` (entry point)
- Create: `tests/demo-video/family.test.ts`, `tests/demo-video/guard.test.ts`
- Modify: `.gitignore` (add `/demo-video`)
- Modify: `vitest.config.ts` only if `tests/**` doesn't already pick the new tests up (it does: `tests/**/*.test.ts`)

**Interfaces:**
- Produces: `assertLocalSupabase(url: string): void` (throws `Error("Refusing to seed a non-local Supabase: <host>")`).
- Produces: `DEMO_FAMILY: { users: DemoUser[]; circleName: "Christmas 2026"; wishes: DemoWish[]; purchases: DemoPurchase[] }` where `DemoUser = { key: "mum"|"dad"|"mia"|"gran"; email: string; password: string; displayName: string }`, `DemoWish = { key: string; owner: DemoUser["key"]; category: "want"|"need"|"wear"|"read"; title: string; note?: string; priceCents?: number; links: { url: string; label?: string }[] }`, `DemoPurchase = { wish: string; buyer: DemoUser["key"] }`.
- Produces: `DEMO_TARGET_WISH = "<key of the Mum wish Dad buys in scene 4>"`, which must be unbought after seeding.
- Produces CLI: `node scripts/demo-video/seed.ts` reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the environment.

- [ ] **Step 0: Branch** `git switch -c demo-video` (work is never committed on `main`). The spec and this plan travel with the branch.

- [ ] **Step 1: Write failing tests**

`guard.test.ts`: `assertLocalSupabase("http://127.0.0.1:54321")` and `("http://localhost:54321")` do not throw; `("https://abcd.supabase.co")`, `("https://x.trycloudflare.com")` and `("")` throw `/Refusing to seed/`.

`family.test.ts`:
- `DEMO_FAMILY.users.map(u => u.key)` equals `["mum","dad","mia","gran"]`; every email ends with `@demo.wishwreath.test`.
- the set of categories across wishes equals `{"want","need","wear","read"}`; every owner has ≥ 2 wishes; every wish has 0–5 links, all `https://`; titles 1–120 chars.
- `JSON.stringify(DEMO_FAMILY)` does not match `/max|daniels/i`.
- `DEMO_TARGET_WISH` belongs to `mum` and is not in `DEMO_FAMILY.purchases`; no purchase has `buyer` equal to the wish owner.

- [ ] **Step 2: Run** `pnpm vitest run tests/demo-video` → FAIL (modules missing).
- [ ] **Step 3: Implement `guard.ts` and `family.ts`.** Realistic South African prices in cents; links to real shop domains (e.g. takealot.com, exclusivebooks.co.za). One or two existing purchases among Dad/Mia/Gran's wishes so the Circle looks lived-in.
- [ ] **Step 4: Run** `pnpm vitest run tests/demo-video` → PASS.
- [ ] **Step 5: Implement `seed.ts`.** Calls `assertLocalSupabase` first. Uses the admin client: `auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name } })` per user (the `handle_new_user` trigger creates profiles), then inserts `circles` (owner Mum), `circle_members` (Mum `owner`, others `member`), `items`, `item_links`, `purchases` (with `buyer_name` = buyer's display name). Prints one summary line of counts. It assumes an empty database; a reset comes first.
- [ ] **Step 6: Start the stack and seed.**

```powershell
npx supabase init   # only if supabase/config.toml is missing; answer No to IDE prompts
npx supabase start
npx supabase status -o env   # copy API_URL and SERVICE_ROLE_KEY into the session env
npx supabase db reset; if ($?) { node scripts/demo-video/seed.ts }
```

Expected: `seeded 4 users, 1 circle, <n> wishes, <m> purchases`.
- [ ] **Step 7: Prove the reset is repeatable.** Run the reset+seed line a second time; the same summary line prints, with no duplicate-key errors.
- [ ] **Step 8: Prove the guard bites.** `$env:SUPABASE_URL="https://example.supabase.co"; node scripts/demo-video/seed.ts` → exits non-zero with "Refusing to seed".
- [ ] **Step 9: Run the full suite** `pnpm test` plus `pnpm lint`, `pnpm typecheck`, `pnpm format:check` → all pass.
- [ ] **Step 10: Ask Max, then commit** `supabase/config.toml`, `scripts/demo-video/{guard,family,seed}.ts`, `tests/demo-video/*`, `.gitignore` with message `chore(demo): local demo family seed with hosted-database guard`.

### Task 2: The script (review gate)

**Files:**
- Create: `docs/demo-video/script.md`

**Interfaces:**
- Consumes: `DEMO_FAMILY`, `DEMO_TARGET_WISH` (Task 1) for every name, title and price spoken or shown.
- Produces: the narration lines per scene (these become `[CAPTION]` lines verbatim in Task 3), on-screen text per scene, and a target duration per scene summing to 75–85 s.

- [ ] **Step 1: Read the screens each scene uses** and note exact on-screen wording: `src/app/(app)/circles/new/page.tsx` + `src/components/circles/circle-forms.tsx` ("Circle name"), the invite code UI (`copy-code.tsx`), `my-list/page.tsx` + `item-form.tsx` ("What would you like?", "Category", "Note (optional)", "Estimated price in rand (optional)", "Link 1 address"), `members/[userId]/page.tsx` + `bought-button.tsx` ("I bought this"), `settings/page.tsx` Backup card ("Download a backup").
- [ ] **Step 2: Write `script.md`** as a table per scene: narration (spoken, one short sentence per action, ~2.5 words/s), on-screen text, what is on screen, target seconds. Hook → problem → create Circle → add wish → secrecy (split) → backup → call to action.
- [ ] **Step 3: Check every claim against the code** (purchase hidden from recipient via RLS in `supabase/migrations/20261110120000_init.sql`; privacy tests in `tests/db/privacy.test.ts`; backup omits own-wish marks in `src/lib/circles/backup.ts`; invite limits 7 days / 20 uses). Strike any line that can't be pointed at code.
- [ ] **Step 4: Show Max the script and stop.** Proceed only on approval; apply his edits first.

### Task 3: Tunnels, production build, Screen Browser projects and guides

**Files:**
- Create: `.env.production.local` (gitignored by `.env*`): `NEXT_PUBLIC_SUPABASE_URL=<supabase tunnel https URL>`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=<local anon key>`
- Create: `scripts/demo-video/guides/mum-auth.txt`, `mum-main.txt`, `dad-auth.txt`, `dad-main.txt`

**Interfaces:**
- Consumes: approved `docs/demo-video/script.md` (Task 2).
- Produces: two Screen Browser projects ("Wishwreath demo: Mum", "Wishwreath demo: Dad") with saved, validated auth and main guides; tunnel URLs recorded in the session only.

- [ ] **Step 1: Start tunnels** (two background terminals):
  `cloudflared tunnel --url http://127.0.0.1:54321` and `cloudflared tunnel --url http://127.0.0.1:3000`. Note both `https://*.trycloudflare.com` URLs.
- [ ] **Step 2: Point local Auth at the app tunnel:** set `site_url` and `additional_redirect_urls` in `supabase/config.toml` to the app tunnel URL, then `npx supabase stop; npx supabase start` and re-run reset+seed.
- [ ] **Step 3: Build and serve** `pnpm build; if ($?) { pnpm start }` (background). Verify the build used local Supabase: `Select-String -Path .next\static\chunks\*.js -Pattern trycloudflare -List` finds the Supabase tunnel host, and no hosted Supabase host appears.
- [ ] **Step 4: Smoke test through the tunnel** in the built-in browser: sign in as Mum at `<app tunnel>/login`, reach "Christmas 2026". Sign out.
- [ ] **Step 5: Create the projects** with `update_project` / `create_project`: target URL `<app tunnel>/login`, `login_success_text` = a word only signed-in users see (read it from the Circles page). `put_variables` USERNAME/PASSWORD from `family.ts`. Standard voice, same voice id on both projects.
- [ ] **Step 6: Write guides** from the script: every narration line becomes a `[CAPTION]` verbatim; `Confirm` after each navigation/save; `[CHAPTER]` per scene in Mum's guide; `[HIGHLIGHT]` before key clicks; `[ZOOM … 1.4]` on the wish card before and after "I bought this". Mum's guide runs scenes in story order 1, 2, 3, 4b, 5, 6. Set `walk_first: false` on both projects (scene 2 and 3 create data; the take is recorded from a fresh reset).
- [ ] **Step 7: `validate_guide`** each guide until it passes; run once more with `project_id` after a minute and align clicks with `app_pages` names.

### Task 4: Record the two takes

**Files:**
- Create: `demo-video/raw/mum.mp4`, `demo-video/raw/dad.mp4` (gitignored)
- Create: `scripts/demo-video/timings.json`

**Interfaces:**
- Produces: `timings.json` = `{ "mum": { "<sceneId>": [startS, endS], … }, "dad": { "4a": [startS, endS] } }` with scene ids `"1","2","3","4b","5","6"`.

- [ ] **Step 1: `get_credits`** → available ≥ 15. Stop and tell Max if not.
- [ ] **Step 2: Reset + seed**, then `start_run` for Dad's take. Poll `get_run` every 20 s until terminal. Download `video_url` immediately to `demo-video/raw/dad.mp4` (`Invoke-WebRequest -OutFile`).
- [ ] **Step 3: Reset + seed**, then run Mum's take; download to `demo-video/raw/mum.mp4`.
- [ ] **Step 4: Review both takes** by extracting a frame at each caption and effect (`ffmpeg -ss <t> -i … -frames:v 1 demo-video/frames/<name>.png`) and reading them: ring on the right control, no spinners, no real data, captions readable. A miss → guide edit, reset, rerun (budget permitting).
- [ ] **Step 5: Write `timings.json`** from the frames; note whether Screen Browser's captions are burned in and readable (decides Task 5's caption mode).
- [ ] **Step 6: Close both tunnels** (stop the cloudflared terminals).

### Task 5: Edit builder and draft cuts (review gate)

**Files:**
- Create: `scripts/demo-video/edit.ts` (pure builders + CLI)
- Create: `scripts/demo-video/captions.srt` (only if ffmpeg captions are needed, built from `script.md`)
- Create: `tests/demo-video/edit.test.ts`
- Create: `demo-video/out/main-draft.mp4`, `demo-video/out/square-draft.mp4`

**Interfaces:**
- Consumes: `timings.json` (Task 4).
- Produces: `buildMainArgs(t: Timings, opts: { ffmpeg: string; fontDir: string; captions: "screenbrowser" | "srt" }): string[]` and `buildSquareArgs(t: Timings, opts): string[]`, plus `validateTimings(t: Timings, durations: { mum: number; dad: number }): void`. CLI: `node scripts/demo-video/edit.ts main|square [--final]`, which probes durations with ffprobe, validates, then runs ffmpeg.

- [ ] **Step 1: Write failing tests:**
  - `validateTimings` throws when any `end > duration`, `start >= end`, the main total is outside 60–90 s, or Dad's 4a length makes the square cut fall outside 20–30 s.
  - `buildMainArgs(sample)` contains `scale=1920:1080` (or `-s 1920x1080`), an `hstack` and the labels `Dad sees`, `Mum sees` and `Enforced by Postgres row-level security, and tested.` and the end card text verbatim.
  - `buildSquareArgs(sample)` contains `vstack`, ends in a 1080x1080 output, and does not contain the end card's portfolio line twice.
  - With `captions: "screenbrowser"` neither builder contains `subtitles=`; with `"srt"` both do.
- [ ] **Step 2: Run** `pnpm vitest run tests/demo-video/edit.test.ts` → FAIL.
- [ ] **Step 3: Implement `edit.ts`.** One `filter_complex` per cut: trim each scene from its take, `crop` scene 4 halves to the wish-card region before stacking, `drawtext` labels with the Fraunces/Inter TTFs, mute Dad's audio in the split, `concat` scenes, end card from a `color` source with `drawtext`, `-c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac`.
- [ ] **Step 4: Run tests** → PASS.
- [ ] **Step 5: Render drafts** `node scripts/demo-video/edit.ts main`, then `… square`. Check with `ffprobe -v error -show_entries format=duration:stream=width,height`: 1920x1080 and 60–90 s; 1080x1080 and 20–30 s.
- [ ] **Step 6: Readability check:** extract a frame mid-split from the square draft; "I bought this"/"Bought by you" and Mum's wish title must be legible at 100% zoom.
- [ ] **Step 7: Show Max both drafts and stop.** Collect edits; decide option C (free voice/music only).
- [ ] **Step 8: Ask Max, then commit** `scripts/demo-video/edit.ts`, `timings.json`, guides, `tests/demo-video/edit.test.ts`, `docs/demo-video/script.md`.

### Task 6: Final edits and cleanup

**Files:**
- Modify: `scripts/demo-video/timings.json`, `edit.ts` or guides as Max's notes require
- Create: `demo-video/out/wishwreath-demo.mp4`, `demo-video/out/wishwreath-secrecy-square.mp4`

- [ ] **Step 1: Apply Max's notes.** A guide change means Task 4 again (reset, tunnels, rerun) within the credit budget; an edit change means re-rendering only.
- [ ] **Step 2: Render finals** with `--final`; re-run the ffprobe and frame checks from Task 5.
- [ ] **Step 3: Clean up:** `npx supabase stop`; stop `pnpm start`; delete `.env.production.local` (it must not shadow `.env.local` in future production builds); confirm `git status` shows no env or video files.
- [ ] **Step 4: Full checks** `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check` → pass. Run code-review on the branch.
- [ ] **Step 5: Hand Max the two MP4 paths; ask before committing** the remaining script changes.
