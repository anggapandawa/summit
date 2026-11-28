/**
 * SUMMIT — the daily number trail.
 *
 * Shared puzzle logic (client + server). Pure TypeScript, no I/O, no secrets.
 *
 * The game:
 *  - A 6x6 grid of numbers (1-9) is generated from the day's date (UTC).
 *  - Snoo starts at Base Camp (bottom-left, row 5 col 0) and must reach the
 *    Summit (top-right, row 0 col 5) in at most MAX_STEPS moves.
 *  - Each move steps onto an adjacent tile (up / down / left / right, no
 *    revisiting a tile) and adds that tile's number to the running total.
 *  - The climb only counts if the total is EXACTLY the day's target when
 *    Snoo steps onto the Summit. Overshoot = bust, out of steps = bust.
 *  - The puzzle is generated solution-first: a random valid trail is drawn
 *    from Base Camp to the Summit, the target is the sum of that trail, and
 *    the rest of the grid is filled with random numbers. Every daily puzzle
 *    is therefore guaranteed solvable.
 */

export const GRID_SIZE = 6;
export const MAX_STEPS = 12;
export const MIN_NUMBER = 1;
export const MAX_NUMBER = 9;

/** Row 5, col 0 — bottom-left. */
export const START = { row: 5, col: 0 } as const;
/** Row 0, col 5 — top-right. */
export const SUMMIT = { row: 0, col: 5 } as const;

export type Cell = { row: number; col: number };

export type Puzzle = {
  /** UTC date the puzzle belongs to, e.g. "2026-11-28". */
  date: string;
  /** Day number since the game launched (used in share text / post titles). */
  dayNumber: number;
  /** 6x6 grid of numbers 1-9. Start and Summit cells hold 0. */
  grid: number[][];
  /** Exact total the player must reach on the Summit tile. */
  target: number;
  /** One known-good trail (including start + summit), for hints. */
  solution: Cell[];
};

export type PlayResult =
  | { outcome: 'won'; steps: number; total: number }
  | { outcome: 'bust-overshoot'; steps: number; total: number }
  | { outcome: 'bust-out-of-steps'; steps: number; total: number }
  | { outcome: 'playing'; steps: number; total: number };

/** Launch date of the game. Day #1 = 2026-11-28 (first playable day). */
export const LAUNCH_DATE = '2026-11-28';

/** mulberry32 — small deterministic PRNG, seeded from the date. */
export const createRng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** "2026-11-28" -> 20261128 (numeric seed). */
export const dateToSeed = (date: string): number => {
  const parts = date.split('-').map(Number);
  const y = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  const d = parts[2] ?? 0;
  return y * 10000 + m * 100 + d;
};

/** Today's date in UTC, "YYYY-MM-DD". UTC keeps one puzzle per day worldwide. */
export const todayUtc = (now = new Date()): string =>
  now.toISOString().slice(0, 10);

/** Day number since launch (launch day = 1). */
export const dayNumberFor = (date: string): number => {
  const msPerDay = 86_400_000;
  const launch = Date.parse(`${LAUNCH_DATE}T00:00:00Z`);
  const day = Date.parse(`${date}T00:00:00Z`);
  return Math.floor((day - launch) / msPerDay) + 1;
};

const keyOf = (c: Cell): string => `${c.row},${c.col}`;
const isStart = (c: Cell): boolean =>
  c.row === START.row && c.col === START.col;
const isSummit = (c: Cell): boolean =>
  c.row === SUMMIT.row && c.col === SUMMIT.col;

/** Manhattan distance from start to summit = 10, so 10 is the shortest trail. */
const shortestTrailLength = (): number =>
  Math.abs(SUMMIT.row - START.row) + Math.abs(SUMMIT.col - START.col);

/**
 * Draw a random trail from Base Camp to the Summit.
 * Length is 10 (shortest) to 12 steps: a random walk that mostly heads
 * toward the summit, with up to one 2-step detour (one step away + back).
 */
const drawSolutionTrail = (rng: () => number): Cell[] => {
  const detour = rng() < 0.5 ? 0 : 2; // 0 or 2 extra steps
  const targetLength = shortestTrailLength() + detour;
  const trail: Cell[] = [{ ...START }];
  const visited = new Set<string>([keyOf(START)]);

  // Greedy walk toward the summit; a detour step moves away once, then the
  // walk continues. We retry the whole draw if we get stuck (rare).
  let detourUsed = false;
  while (trail.length - 1 < targetLength) {
    const cur = trail[trail.length - 1] ?? { ...START };
    const stepsLeft = targetLength - (trail.length - 1);
    const distLeft =
      Math.abs(SUMMIT.row - cur.row) + Math.abs(SUMMIT.col - cur.col);
    const mustHeadHome = stepsLeft === distLeft;

    const moves: Cell[] = [];
    const candidates: Cell[] = [
      { row: cur.row - 1, col: cur.col },
      { row: cur.row + 1, col: cur.col },
      { row: cur.row, col: cur.col - 1 },
      { row: cur.row, col: cur.col + 1 },
    ];
    for (const next of candidates) {
      if (next.row < 0 || next.row >= GRID_SIZE) continue;
      if (next.col < 0 || next.col >= GRID_SIZE) continue;
      if (visited.has(keyOf(next))) continue;
      const d =
        Math.abs(SUMMIT.row - next.row) + Math.abs(SUMMIT.col - next.col);
      if (mustHeadHome && d >= distLeft) continue; // must get closer
      if (!mustHeadHome && d > distLeft && detourUsed) continue;
      moves.push(next);
    }
    if (moves.length === 0) return drawSolutionTrail(rng); // retry
    // Prefer moves that get closer, but allow one step away for a detour.
    moves.sort((a, b) => {
      const da = Math.abs(SUMMIT.row - a.row) + Math.abs(SUMMIT.col - a.col);
      const db = Math.abs(SUMMIT.row - b.row) + Math.abs(SUMMIT.col - b.col);
      return da - db;
    });
    const pickFar = !mustHeadHome && !detourUsed && rng() < 0.35;
    const next = pickFar
      ? moves[moves.length - 1]
      : moves[Math.floor(rng() * Math.min(2, moves.length))];
    if (!next) return drawSolutionTrail(rng); // retry on impossible pick
    const dAfter =
      Math.abs(SUMMIT.row - next.row) + Math.abs(SUMMIT.col - next.col);
    if (dAfter > distLeft) detourUsed = true;
    trail.push(next);
    visited.add(keyOf(next));
  }
  return trail;
};

export const generatePuzzle = (date: string): Puzzle =>
  buildPuzzle(dateToSeed(date), date, dayNumberFor(date));

/** Practice puzzle: same generator, random seed, not tied to any date. */
export const generatePracticePuzzle = (seed: number): Puzzle =>
  buildPuzzle(seed, 'Practice', 0);

const buildPuzzle = (seed: number, date: string, dayNumber: number): Puzzle => {
  const rng = createRng(seed);
  const solution = drawSolutionTrail(rng);

  const grid: number[][] = Array.from({ length: GRID_SIZE }, () =>
    Array.from(
      { length: GRID_SIZE },
      () => MIN_NUMBER + Math.floor(rng() * (MAX_NUMBER - MIN_NUMBER + 1))
    )
  );
  const startRow = grid[START.row];
  const summitRow = grid[SUMMIT.row];
  if (startRow) startRow[START.col] = 0;
  if (summitRow) summitRow[SUMMIT.col] = 0;

  let target = 0;
  for (const cell of solution) {
    if (!isStart(cell) && !isSummit(cell)) {
      target += grid[cell.row]?.[cell.col] ?? 0;
    }
  }

  return { date, dayNumber, grid, target, solution };
};

/** Is `next` a legal step from `current` given the trail so far? */
export const isLegalStep = (
  current: Cell,
  next: Cell,
  visited: ReadonlySet<string>
): boolean => {
  if (next.row < 0 || next.row >= GRID_SIZE) return false;
  if (next.col < 0 || next.col >= GRID_SIZE) return false;
  if (visited.has(keyOf(next))) return false;
  const dist =
    Math.abs(next.row - current.row) + Math.abs(next.col - current.col);
  return dist === 1;
};

/**
 * Apply one step onto `next` and report the new state.
 * `path` is the trail so far (including start), `total` the running sum.
 */
export const stepOnto = (
  puzzle: Puzzle,
  path: Cell[],
  total: number,
  next: Cell
): PlayResult => {
  const steps = path.length; // steps taken after landing on `next`
  const value = puzzle.grid[next.row]?.[next.col] ?? 0;
  const newTotal = total + value;
  if (isSummit(next)) {
    if (newTotal === puzzle.target) {
      return { outcome: 'won', steps, total: newTotal };
    }
    return { outcome: 'bust-overshoot', steps, total: newTotal };
  }
  if (newTotal > puzzle.target) {
    return { outcome: 'bust-overshoot', steps, total: newTotal };
  }
  if (steps >= MAX_STEPS) {
    return { outcome: 'bust-out-of-steps', steps, total: newTotal };
  }
  return { outcome: 'playing', steps, total: newTotal };
};

/** Score for a win. Lower steps / fewer busts / fewer hints = higher score. */
export const scoreForWin = (args: {
  steps: number;
  failedAttempts: number;
  hintsUsed: number;
  streak: number;
}): number => {
  const { steps, failedAttempts, hintsUsed, streak } = args;
  const stepPenalty = Math.max(0, steps - shortestTrailLength()) * 25;
  const attemptPenalty = failedAttempts * 50;
  const hintPenalty = hintsUsed * 50;
  const streakBonus = Math.min(250, Math.max(0, streak) * 25);
  return Math.max(
    100,
    1000 - stepPenalty - attemptPenalty - hintPenalty + streakBonus
  );
};

/**
 * Next hint: the first solution tile after the player's current position
 * (or, if the player wandered off the solution, the solution tile nearest
 * to their current position that keeps the trail solvable).
 * Returns null when no hint is possible (already at the summit).
 */
export const nextHint = (puzzle: Puzzle, path: Cell[]): Cell | null => {
  const current = path[path.length - 1] ?? { ...START };
  if (isSummit(current)) return null;
  const idx = puzzle.solution.findIndex(
    (c) => c.row === current.row && c.col === current.col
  );
  if (idx >= 0 && idx + 1 < puzzle.solution.length) {
    return puzzle.solution[idx + 1] ?? null;
  }
  // Player is off the known trail: point at the closest upcoming solution
  // tile that is adjacent to the current position.
  for (const cell of puzzle.solution) {
    if (
      Math.abs(cell.row - current.row) + Math.abs(cell.col - current.col) ===
        1 &&
      !path.some((p) => p.row === cell.row && p.col === cell.col)
    ) {
      return cell;
    }
  }
  return null;
};

/** Emoji grid for sharing (Wordle-style). Path tiles are orange squares. */
export const shareText = (args: {
  puzzle: Puzzle;
  path: Cell[];
  score: number;
  steps: number;
  streak: number;
}): string => {
  const { puzzle, path, score, steps, streak } = args;
  const pathKeys = new Set(path.map(keyOf));
  const rows: string[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    let line = '';
    for (let c = 0; c < GRID_SIZE; c++) {
      if (r === START.row && c === START.col) line += '🏕️';
      else if (r === SUMMIT.row && c === SUMMIT.col) line += '⛰️';
      else if (pathKeys.has(`${r},${c}`)) line += '🟧';
      else line += '⬜';
    }
    rows.push(line);
  }
  return [
    `🏔️ SUMMIT #${puzzle.dayNumber} — ${puzzle.date}`,
    `🎯 Target ${puzzle.target} · ✅ ${steps} steps · ⭐ ${score} pts · 🔥 ${streak}-day streak`,
    ...rows,
    `Play the daily climb on r/SummitDaily`,
  ].join('\n');
};

/** Human "time until tomorrow (UTC)" for the countdown after solving. */
export const msUntilTomorrowUtc = (now = new Date()): number => {
  const tomorrow = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
  return tomorrow.getTime() - now.getTime();
};

export const formatCountdown = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};
