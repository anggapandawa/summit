import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRID_SIZE,
  MAX_STEPS,
  START,
  SUMMIT,
  createRng,
  dateToSeed,
  dayNumberFor,
  formatCountdown,
  generatePracticePuzzle,
  generatePuzzle,
  isLegalStep,
  msUntilTomorrowUtc,
  nextHint,
  scoreForWin,
  shareText,
  stepOnto,
  todayUtc,
} from './puzzle.ts';

test('date seed is stable and distinct per day', () => {
  assert.equal(dateToSeed('2026-11-28'), 20261128);
  assert.notEqual(dateToSeed('2026-11-28'), dateToSeed('2026-11-29'));
});

test('rng is deterministic for the same seed', () => {
  const a = createRng(20261128);
  const b = createRng(20261128);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
  const c = createRng(20261129);
  assert.notEqual(a(), c());
});

test('todayUtc returns a YYYY-MM-DD UTC date', () => {
  assert.match(
    todayUtc(new Date('2026-11-28T16:00:00Z')),
    /^\d{4}-\d{2}-\d{2}$/
  );
  assert.equal(todayUtc(new Date('2026-11-28T16:00:00Z')), '2026-11-28');
  // 23:00 WIB on 28 Nov is still 28 Nov UTC (16:00 UTC).
  assert.equal(todayUtc(new Date('2026-11-28T23:00:00+07:00')), '2026-11-28');
});

test('day numbers start at 1 on launch day', () => {
  assert.equal(dayNumberFor('2026-11-28'), 1);
  assert.equal(dayNumberFor('2026-11-29'), 2);
  assert.equal(dayNumberFor('2026-12-08'), 11);
});

test('every daily puzzle is deterministic and solvable', () => {
  // Check 60 consecutive days starting at launch.
  for (let offset = 0; offset < 60; offset++) {
    const date = new Date(Date.UTC(2026, 10, 28 + offset))
      .toISOString()
      .slice(0, 10);
    const first = generatePuzzle(date);
    const second = generatePuzzle(date);
    assert.deepEqual(first, second, `puzzle for ${date} must be deterministic`);
    assert.equal(first.grid.length, GRID_SIZE);
    assert.equal(first.grid[START.row][START.col], 0);
    assert.equal(first.grid[SUMMIT.row][SUMMIT.col], 0);
    // The stored solution really sums to the target and reaches the summit.
    assert.deepEqual(first.solution[0], { ...START });
    assert.deepEqual(first.solution[first.solution.length - 1], { ...SUMMIT });
    assert.ok(
      first.solution.length - 1 >= 10 && first.solution.length - 1 <= MAX_STEPS,
      `solution length for ${date} is ${first.solution.length - 1}`
    );
    let total = 0;
    let path = [first.solution[0]];
    for (let i = 1; i < first.solution.length; i++) {
      const visited = new Set(path.map((c) => `${c.row},${c.col}`));
      assert.ok(
        isLegalStep(path[path.length - 1], first.solution[i], visited),
        `solution step ${i} for ${date} must be legal`
      );
      const result = stepOnto(first, path, total, first.solution[i]);
      total = result.total;
      path = [...path, first.solution[i]];
      if (i < first.solution.length - 1) {
        assert.equal(
          result.outcome,
          'playing',
          `mid-trail ${date} must keep playing`
        );
      }
    }
    assert.equal(
      total,
      first.target,
      `solution sum must equal target for ${date}`
    );
    const last = stepOnto(
      first,
      first.solution.slice(0, -1),
      total - first.grid[SUMMIT.row][SUMMIT.col],
      SUMMIT
    );
    assert.equal(
      last.outcome,
      'won',
      `following the solution must win for ${date}`
    );
  }
});

test('overshooting the target busts immediately', () => {
  const puzzle = generatePuzzle('2026-11-28');
  // Step onto the biggest neighbour of start repeatedly until bust or win.
  let path = [{ ...START }];
  let total = 0;
  let outcome = 'playing';
  for (let i = 0; i < MAX_STEPS && outcome === 'playing'; i++) {
    const cur = path[path.length - 1];
    const visited = new Set(path.map((c) => `${c.row},${c.col}`));
    const neighbours = [
      { row: cur.row - 1, col: cur.col },
      { row: cur.row + 1, col: cur.col },
      { row: cur.row, col: cur.col - 1 },
      { row: cur.row, col: cur.col + 1 },
    ].filter((n) => isLegalStep(cur, n, visited));
    assert.ok(
      neighbours.length > 0,
      'must always have a legal neighbour early on'
    );
    neighbours.sort(
      (a, b) => puzzle.grid[b.row][b.col] - puzzle.grid[a.row][a.col]
    );
    const next = neighbours[0];
    const result = stepOnto(puzzle, path, total, next);
    total = result.total;
    path = [...path, next];
    outcome = result.outcome;
  }
  assert.ok(
    outcome === 'bust-overshoot' || outcome === 'won',
    `greedy biggest-tile play ends in bust or win, got ${outcome}`
  );
});

test('illegal steps are rejected: diagonals, revisits, out of bounds', () => {
  const visited = new Set(['5,0']);
  const cur = { ...START };
  assert.equal(isLegalStep(cur, { row: 4, col: 1 }, visited), false); // diagonal
  assert.equal(isLegalStep(cur, { row: 5, col: 0 }, visited), false); // revisit
  assert.equal(isLegalStep(cur, { row: 6, col: 0 }, visited), false); // off grid
  assert.equal(isLegalStep(cur, { row: 4, col: 0 }, visited), true); // up
  assert.equal(isLegalStep(cur, { row: 5, col: 1 }, visited), true); // right
});

test('scoring rewards short trails and streaks, penalises busts and hints', () => {
  const perfect = scoreForWin({
    steps: 10,
    failedAttempts: 0,
    hintsUsed: 0,
    streak: 1,
  });
  const sloppy = scoreForWin({
    steps: 12,
    failedAttempts: 2,
    hintsUsed: 2,
    streak: 1,
  });
  assert.ok(perfect > sloppy);
  assert.equal(perfect, 1025); // 1000 + 25 streak bonus
  assert.ok(
    scoreForWin({ steps: 12, failedAttempts: 9, hintsUsed: 2, streak: 0 }) >=
      100
  );
  const streaky = scoreForWin({
    steps: 10,
    failedAttempts: 0,
    hintsUsed: 0,
    streak: 20,
  });
  assert.equal(streaky, 1250); // streak bonus capped at 250
});

test('hints follow the solution trail from the current tile', () => {
  const puzzle = generatePuzzle('2026-11-28');
  const firstHint = nextHint(puzzle, [{ ...START }]);
  assert.deepEqual(firstHint, puzzle.solution[1]);
  const midPath = puzzle.solution.slice(0, 4);
  assert.deepEqual(nextHint(puzzle, midPath), puzzle.solution[4]);
  assert.equal(nextHint(puzzle, puzzle.solution), null);
});

test('share text contains the day, target and a 6-row emoji grid', () => {
  const puzzle = generatePuzzle('2026-11-28');
  const text = shareText({
    puzzle,
    path: puzzle.solution,
    score: 1025,
    steps: 10,
    streak: 3,
  });
  assert.ok(text.includes('SUMMIT #1'));
  assert.ok(text.includes(`Target ${puzzle.target}`));
  assert.ok(text.includes('🏕️') && text.includes('⛰️'));
  const gridLines = text
    .split('\n')
    .filter((l) => l.includes('⬜') || l.includes('🟧'));
  assert.equal(gridLines.length, GRID_SIZE);
});

test('practice puzzles are solvable too', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const puzzle = generatePracticePuzzle(seed * 7919);
    let total = 0;
    let path = [puzzle.solution[0]];
    for (let i = 1; i < puzzle.solution.length; i++) {
      const result = stepOnto(puzzle, path, total, puzzle.solution[i]);
      total = result.total;
      path = [...path, puzzle.solution[i]];
    }
    assert.equal(total, puzzle.target);
    assert.equal(
      stepOnto(puzzle, puzzle.solution.slice(0, -1), total, SUMMIT).outcome,
      'won'
    );
  }
});

test('countdown helpers', () => {
  assert.equal(formatCountdown(3661000), '01:01:01');
  assert.equal(formatCountdown(0), '00:00:00');
  const ms = msUntilTomorrowUtc(new Date('2026-11-28T12:00:00Z'));
  assert.equal(ms, 12 * 60 * 60 * 1000);
});
