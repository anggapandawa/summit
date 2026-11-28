# BUILD LOG — SUMMIT (Reddit's Game of the Day Hackathon 2026)

Built 28 Nov 2026 (WIB) by Tim Eksekusi for aa. All work free: no payments,
no gas, no seed phrase, no accounts created, nothing published.

## 1. Rules verification (read 28 Nov 2026, morning WIB)

Source: https://redditgameofday2026.devpost.com/rules (official rules page,
fetched and read in full, 463 lines).

Verified facts — all match the scout summary, no contradictions:

| Fact                            | Rules text                                                                                                                                                                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Submission period               | Wed 11 Nov 2026 12:00 PT – Tue 8 Dec 2026 18:00 PT (= **9 Dec 2026 09:00 WIB**)                                                                                                                                                                                                                                                      |
| Judging                         | 9–16 Dec 2026; winners ~17 Dec 2026 15:00 PT                                                                                                                                                                                                                                                                                         |
| Prizes                          | Best Daily Game **$15,000** · Best Ported $6,000 · 10× Honorable Mention $1,000 · Devvit Helpers $500 ×6 · Feedback $200 ×5                                                                                                                                                                                                          |
| Eligibility                     | Individuals 18+/age of majority, teams, orgs. **Excluded:** Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, Syria, OFAC countries. **Indonesia is NOT excluded.**                                                                                                                                                           |
| What to build                   | New daily game on Reddit's Developer Platform using **Devvit Web**, Interactive Posts. Must be newly created (or significantly updated after the period started). Previous Reddit hackathon winners are not eligible.                                                                                                                |
| Submission must include         | Devpost text description · app listing link (`developers.reddit.com/apps/{app-name}`) · **detailed README.md in the app root** · demo post link (public subreddit **<200 members**, or install the devvit-dev-bot app so admins can join) · optional video <1 min (YouTube/Vimeo/Facebook/Youku, public) · optional public repo link |
| Judging criteria (equal weight) | Delightful UX · Polish · Reddity · Daily Content                                                                                                                                                                                                                                                                                     |
| Multiple submissions            | Allowed, each must be unique/substantially different                                                                                                                                                                                                                                                                                 |
| Prize delivery                  | Winner affidavit + tax forms (non-US residents: W-8BEN); prizes paid within 60 days of completed forms; winner pays own fees/taxes                                                                                                                                                                                                   |

No rule requires the app to be built only inside the contest period beyond
being newly created — this project was created 28 Nov 2026, inside the period.

## 2. Game design — SUMMIT, the daily number trail

**Why this game (and not a Wordle clone):** the rules reward "Daily Content"
and "Reddity" — a fresh mechanic with a shareable result grid and a reason
to return daily. Wordle-likes are the most crowded corner of daily games;
a number-trail puzzle is original, instantly understandable, and plays in
~2 minutes.

**Core loop:** 6×6 grid of numbers 1–9, seeded by the UTC date. Start at
Base Camp (5,0), reach the Summit (0,5) in ≤12 steps, landing with a total
**exactly** equal to the day's target. Moves are orthogonal only, no
revisits. Overshoot or run out of steps = bust (free retry, −50 pts).

**Design decisions:**

- **Solution-first generation** (`src/shared/puzzle.ts`): draw a random
  10–12 step trail first (Manhattan distance is 10; up to one 2-step
  detour), set the target to that trail's sum, then fill the rest of the
  grid randomly. Guarantees every daily puzzle is solvable by construction.
- **UTC date seed** (mulberry32 from YYYYMMDD): one puzzle per day worldwide.
- **Client-side puzzle, server-side verification:** the puzzle is
  deterministic, so the client generates it with zero latency. When a score
  is submitted, the server replays the full trail and rejects illegal or
  non-winning trails — scores can't be faked by editing a request.
- **Graceful offline mode:** if `/api/*` is unreachable (or the app runs
  outside Reddit), the game still plays fully with local streaks/scores.
- **Streaks in localStorage; leaderboard in Devvit Redis** (free, built-in):
  sorted set `summit:lb:YYYY-MM-DD` + hash `summit:steps:YYYY-MM-DD`,
  8-day TTL. Top 10 only.
- **Practice mode:** unlimited random-seed trails, no streak/score impact —
  keeps players engaged after solving, without breaking "one puzzle a day".
- **Hints:** max 2/day, −50 pts each, highlight the next tile of a known
  solution trail (or the nearest solution tile if the player wandered off).
- **Share text:** Wordle-style emoji grid (🏕️/⛰️/🟧/⬜) + score line, copied
  to clipboard — built for the "Reddity" criterion (compare routes in
  comments).
- **Splash vs game entrypoints:** light splash in the feed ("Tap to climb",
  shows today's target), full game in expanded view — per the template's
  recommended pattern.
- **No Phaser, no extra engine:** plain React + Tailwind grid. The game is
  a grid puzzle; an engine would add weight for zero benefit.
- **No paid services, no API keys, no third-party SDKs** beyond the Devvit
  template stack (React, Hono, Tailwind).

**Scope control:** one game, finished and polished — not three half-games.
Cut on purpose: no comments integration, no Snoovatar/flair hooks (nice
for "Reddity" but risky scope creep; the share grid + leaderboard already
cover the community angle), no push notifications (not available in Devvit
Web anyway).

## 3. Implementation

Base: official `reddit/devvit-template-react` (cloned 28 Nov 2026, `@devvit/web`
0.15.4, React 19, Vite 8, Tailwind 4, Hono 4). Template example code removed
(counter, example form, install trigger); kept the menu post-create flow.

Files written (all new game code):

- `src/shared/puzzle.ts` — seed/RNG, solution-first generation, step rules,
  scoring, hints, share text, countdown. Pure TS, no I/O.
- `src/shared/puzzle.test.ts` — 12 unit tests (node --test).
- `src/shared/api.ts` — Init/Score/Leaderboard types.
- `src/client/hooks/useSummit.ts` — state machine, localStorage streaks,
  server calls with offline fallback.
- `src/client/game.tsx` — full game UI (grid, target banner, hints, win
  panel, leaderboard, how-to-play).
- `src/client/splash.tsx` — inline feed view.
- `src/server/routes/api.ts` — init/score/leaderboard; server-side trail
  verification; Redis leaderboard.
- `src/server/core/post.ts` — daily post title with day # + target.
- `src/server/routes/menu.ts` — "Create today's Summit post" (mod-only).
- `devvit.json` — app name `summit-daily-game`, splash + game entrypoints,
  single menu item. Forms/triggers removed.
- `package.json` — renamed to `summit-daily-game` 0.1.0.

Redis method signatures were verified against the installed
`@devvit/redis` type definitions (`zAdd`, `zRange` with
`{reverse: true, by: 'rank'}`, `zScore`, `zRank`, `zCard`, `hSet`,
`hGetAll`, `expire`) — not guessed from docs.

## 4. Test evidence (all run 28 Nov 2026, no login, no publish)

| Check             | Command                                   | Result                                                                                                                                                                                        |
| ----------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit tests        | `npm run test:unit`                       | **12/12 pass** — incl. determinism, 60 consecutive days all solvable via their stored solution, illegal-step rejection, overshoot bust, scoring math, hint logic, share-text shape, countdown |
| Type check        | `npm run test:types` (`tsc --build`)      | **clean, 0 errors** (after fixing import paths + `noUncheckedIndexedAccess` guards; template itself verified clean in /tmp as a control)                                                      |
| Lint              | `npm run lint`                            | **clean, 0 errors**                                                                                                                                                                           |
| Production build  | `npm run build`                           | **succeeds** — `dist/client` (1.5 MB incl. maps) + `dist/server/index.cjs` (syntax-checked with `node --check`)                                                                               |
| Live puzzle check | node script, 2026-11-28                   | **Day #1, target 58, solution 12 steps, win confirmed, score 975** (0 busts, 0 hints, streak 1). Full grid + emoji share output verified by eye                                               |
| HTTP smoke test   | `python3 -m http.server` on `dist/client` | `splash.html`, `game.html`, `game.js`, `default.js` all **HTTP 200**; `game.html` references `/game.js`; bundle contains game code                                                            |

**Not testable without aa's Reddit account (documented, not attempted):**
`devvit login`, `devvit playtest`, `devvit upload`, `devvit publish`, and
the real Reddit/Redis round-trip (`/api/init`, `/api/score`). The server
code paths are covered by type-check + the shared-logic unit tests; the
client degrades gracefully when the API is unreachable. See SUBMISSION.md
for the exact commands/clicks aa must do.

## 5. Known limitations / risks

1. **Judging is partly on the live post** — judges may judge from the text
   description/images/video alone, but a working demo post in a <200-member
   public subreddit is required by the rules. That post can only be created
   after `devvit upload` + install, i.e. by aa.
2. **App name is not reserved** — `summit-daily-game` is only set in
   `devvit.json`; the name is claimed at first `devvit upload`. If taken,
   rename in `devvit.json` + `package.json` and rebuild.
3. **Prize logistics (if we win):** winner affidavit + W-8BEN (non-US),
   prize paid to aa's bank account within 60 days of completed forms;
   US withholding may apply; aa bears fees/taxes. No action needed now.
4. **Streaks are per-browser** (localStorage) — clearing browser data resets
   the streak. The daily leaderboard (server) is the source of truth for
   scores. Acceptable for a hackathon scope; a server-side streak would
   need a username-keyed Redis hash and is a possible post-submission
   polish item.
5. **Score trust:** the server verifies the trail is a real win, but the
   streak bonus inside the score is client-reported (server checks the
   100–1250 range only). A cheater could inflate the streak component by
   at most +250. Mitigation noted for later: verify streak server-side.
6. **Devvit docs site was blocked** for the fetch tool in this sandbox
   (`developers.reddit.com` policy-blocked); the Devvit Web structure was
   verified instead from the official template repo + installed package
   types. `devvit upload` will validate `devvit.json` for real.
7. **Demo video is optional** but recommended — script in DEMO_SCRIPT.md;
   recording needs the playtest post running, i.e. after aa's steps.

## 6. What's left (for aa — see SUBMISSION.md)

Reddit account → `devvit login` → `npm run dev` (playtest) → `devvit
upload` → install in a small public test subreddit → create the demo post
→ record optional <1 min video → submit on Devpost before **9 Dec 2026
09:00 WIB**. Optional +$200: the Feedback form. Optional +$500: help
others in Devvit Discord / r/devvit.
