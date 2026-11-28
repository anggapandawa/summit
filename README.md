# 🏔️ SUMMIT — the daily number trail

A daily game for Reddit, built with **Devvit Web** (React 19 + Vite + Hono +
Tailwind CSS 4) for **Reddit's Game of the Day Hackathon 2026**
([Devpost](https://redditgameofday2026.devpost.com/)).

Every day a new 6×6 mountain of numbers appears. Climb from Base Camp 🏕️
(bottom-left) to the Summit ⛰️ (top-right) — and land on the Summit with a
total of **exactly** the day's target. One puzzle per day, ~2 minutes to play,
with streaks, a daily leaderboard, and a shareable emoji trail.

## How to play

1. **Start at Base Camp** (bottom-left, 🏕️). Your goal is the Summit
   (top-right, ⛰️).
2. **Tap a glowing tile** to step onto it. Each step adds that tile's number
   to your running total.
3. **Land on the Summit with exactly the target** — no more, no less.
   Overshoot the target and the trail busts; run out of steps and it busts too.
4. **Rules of the trail:** move up, down, left or right only. No diagonals,
   no revisiting a tile. You have **12 steps** (the shortest possible trail
   is 10).
5. **Hints:** stuck? A hint (💡, max 2 per day, −50 points each) lights up a
   tile that keeps your trail on a winning route.
6. **Busts are free:** retry as many times as you like — each bust costs
   50 points off your final score.
7. **Streaks:** solve on consecutive days to grow your 🔥 streak (+25 points
   per streak day, up to +250).
8. **Share:** after winning, copy your emoji trail (Wordle-style) and paste
   it in the comments to compare routes with the community.
9. **Practice mode:** unlimited random trails that don't affect your streak,
   score, or leaderboard.

### Scoring

|                            |                               |
| -------------------------- | ----------------------------- |
| Win                        | 1000 points                   |
| Extra step beyond 10       | −25 each                      |
| Each bust (failed attempt) | −50                           |
| Each hint used             | −50                           |
| Streak bonus               | +25 per streak day (max +250) |
| Minimum score              | 100                           |

### The daily puzzle

- One puzzle per day, generated from the **UTC date** — everyone in the
  world plays the same trail on the same day.
- Puzzles are generated **solution-first**: a valid trail is drawn first,
  the target is the sum of that trail, and the rest of the grid is filled
  with random numbers. **Every daily puzzle is guaranteed solvable.**
- After solving, a countdown shows when the next trail appears.
- Your progress (streak, attempts, hints) is saved in your browser
  (`localStorage`); your best daily score is saved to the Reddit leaderboard
  (Devvit Redis) when you win.

## Project structure

```
summit-daily-game/
├── devvit.json               # App config: name, post entrypoints, menu item
├── src/
│   ├── client/
│   │   ├── splash.html / splash.tsx   # Inline feed view ("Tap to climb")
│   │   ├── game.html / game.tsx       # Expanded game view
│   │   └── hooks/useSummit.ts         # Game state, streaks, API calls
│   ├── server/
│   │   ├── core/post.ts               # Daily post title (day # + target)
│   │   └── routes/
│   │       ├── api.ts                 # /api/init, /api/score, /api/leaderboard
│   │       └── menu.ts                # "Create today's Summit post" menu item
│   └── shared/
│       ├── puzzle.ts                  # Puzzle generation, rules, scoring
│       └── puzzle.test.ts             # Unit tests (incl. 60-day solvability)
├── BUILD_LOG.md              # Design decisions + test evidence
├── SUBMISSION.md             # Devpost draft + the steps that need a human
└── DEMO_SCRIPT.md            # Script for the optional <1 min demo video
```

## How the server works

- `GET /api/init` — today's date, day number, target, your username, the
  top-10 daily leaderboard, and your best score today.
- `POST /api/score` — submits `{ score, steps, path }`. The server
  **replays the whole trail** against today's puzzle and rejects it unless
  the trail is legal and lands exactly on the target. Only your best score
  of the day is kept. Scores are stored in a Redis sorted set
  (`summit:lb:YYYY-MM-DD`, top 10) with step counts in a hash; keys expire
  after 8 days.
- `GET /api/leaderboard` — today's top 10.
- The game is **fully playable without the server**: if `/api/*` is
  unreachable, the client keeps working with local streaks and scores.

## Run it locally (no Reddit account needed)

```bash
npm install
npm run test:unit    # 12 unit tests, incl. solvability of 60 consecutive days
npm run test:types   # strict TypeScript check (client + server + shared)
npm run lint         # eslint
npm run build        # vite build -> dist/client + dist/server
```

To preview the built client as plain web pages (no Devvit features — the
leaderboard calls will simply fall back to local-only mode):

```bash
npx serve dist/client   # or: python3 -m http.server --directory dist/client
# open http://localhost:3000/game.html
```

## Playtest on Reddit (needs a Reddit account — see SUBMISSION.md)

```bash
npm run login        # one-time: links the Devvit CLI to your Reddit account
npm run dev          # devvit playtest — live on a test subreddit
npm run deploy       # type-check + lint + devvit upload
npm run launch       # deploy + devvit publish (sends the app for review)
```

## Hackathon

- **Event:** Reddit's Game of the Day Hackathon 2026 (Devpost)
- **Submission period:** 11 Nov 2026 12:00 PT – **8 Dec 2026 18:00 PT**
  (9 Dec 2026 09:00 WIB)
- **Prizes:** Best Daily Game $15,000 · Best Ported Daily Game $6,000 ·
  10× Honorable Mention $1,000 · Devvit Helpers $500 ×6 · Feedback $200 ×5
- **Entry:** solo, built from scratch during the submission period on
  Devvit Web. No purchase necessary. Indonesia is not on the excluded
  list in the official rules.

## License

BSD-3-Clause (same as the Devvit React template this project started from).
