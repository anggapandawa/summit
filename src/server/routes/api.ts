import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import {
  MAX_STEPS,
  START,
  SUMMIT,
  generatePuzzle,
  isLegalStep,
  stepOnto,
  todayUtc,
} from '../../shared/puzzle';
import type { Cell } from '../../shared/puzzle';
import type {
  InitResponse,
  LeaderboardEntry,
  LeaderboardResponse,
  ScoreRequest,
  ScoreResponse,
} from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

const LEADERBOARD_SIZE = 10;
/** Daily keys expire after 8 days; old puzzles rot away on their own. */
const KEY_TTL_SECONDS = 8 * 24 * 60 * 60;

const boardKey = (date: string): string => `summit:lb:${date}`;
const stepsKey = (date: string): string => `summit:steps:${date}`;

/** Verify a submitted trail really wins today's puzzle. */
const verifyWin = (
  date: string,
  path: Cell[]
): { ok: true; steps: number } | { ok: false; reason: string } => {
  const puzzle = generatePuzzle(date);
  if (path.length < 2 || path.length - 1 > MAX_STEPS) {
    return { ok: false, reason: 'trail length out of range' };
  }
  const first = path[0];
  const last = path[path.length - 1];
  if (!first || !last) {
    return { ok: false, reason: 'trail is empty' };
  }
  if (first.row !== START.row || first.col !== START.col) {
    return { ok: false, reason: 'trail must start at Base Camp' };
  }
  if (last.row !== SUMMIT.row || last.col !== SUMMIT.col) {
    return { ok: false, reason: 'trail must end at the Summit' };
  }
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const cell = path[i];
    if (!prev || !cell) {
      return { ok: false, reason: `missing step at position ${i}` };
    }
    const visited = new Set(path.slice(0, i).map((c) => `${c.row},${c.col}`));
    if (!isLegalStep(prev, cell, visited)) {
      return { ok: false, reason: `illegal step at position ${i}` };
    }
    const result = stepOnto(puzzle, path.slice(0, i), total, cell);
    total = result.total;
    if (i < path.length - 1 && result.outcome !== 'playing') {
      return { ok: false, reason: 'trail busts before the Summit' };
    }
    if (i === path.length - 1 && result.outcome !== 'won') {
      return { ok: false, reason: 'trail does not hit the target exactly' };
    }
  }
  return { ok: true, steps: path.length - 1 };
};

const readLeaderboard = async (date: string): Promise<LeaderboardEntry[]> => {
  const [top, steps] = await Promise.all([
    redis.zRange(boardKey(date), 0, LEADERBOARD_SIZE - 1, {
      reverse: true,
      by: 'rank',
    }),
    redis.hGetAll(stepsKey(date)),
  ]);
  return top.map((entry) => ({
    username: entry.member,
    score: entry.score,
    steps: Number(steps[entry.member] ?? 0),
  }));
};

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }
  const date = todayUtc();
  const puzzle = generatePuzzle(date);
  try {
    const [username, leaderboard, myScore] = await Promise.all([
      reddit.getCurrentUsername(),
      readLeaderboard(date),
      (async () => {
        const name = await reddit.getCurrentUsername();
        if (!name) return null;
        const s = await redis.zScore(boardKey(date), name);
        return typeof s === 'number' ? s : null;
      })(),
    ]);
    return c.json<InitResponse>({
      type: 'init',
      postId,
      date,
      dayNumber: puzzle.dayNumber,
      target: puzzle.target,
      username: username ?? 'anonymous',
      leaderboard,
      myScore,
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Initialization failed' },
      400
    );
  }
});

api.post('/score', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required' },
      400
    );
  }
  let body: ScoreRequest;
  try {
    body = await c.req.json<ScoreRequest>();
  } catch {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'invalid JSON' },
      400
    );
  }
  if (
    typeof body.score !== 'number' ||
    !Number.isFinite(body.score) ||
    body.score < 100 ||
    body.score > 1250 ||
    !Array.isArray(body.path)
  ) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'score or trail is invalid' },
      400
    );
  }
  const date = todayUtc();
  const verified = verifyWin(date, body.path);
  if (!verified.ok) {
    return c.json<ErrorResponse>(
      { status: 'error', message: `trail rejected: ${verified.reason}` },
      400
    );
  }
  if (verified.steps !== body.steps) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'step count does not match trail' },
      400
    );
  }
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const key = boardKey(date);
    const previous = await redis.zScore(key, username);
    // Keep only the player's best score of the day.
    if (typeof previous !== 'number' || body.score > previous) {
      await redis.zAdd(key, { member: username, score: body.score });
      await redis.hSet(stepsKey(date), { [username]: String(verified.steps) });
      await redis.expire(key, KEY_TTL_SECONDS);
      await redis.expire(stepsKey(date), KEY_TTL_SECONDS);
    }
    const [leaderboard, rank, total] = await Promise.all([
      readLeaderboard(date),
      redis.zRank(key, username),
      redis.zCard(key),
    ]);
    // zRank counts from the lowest score; flip it to a 1-based rank from the top.
    const rankFromTop =
      typeof rank === 'number' ? total - rank : leaderboard.length;
    return c.json<ScoreResponse>({
      type: 'score',
      rank: rankFromTop,
      leaderboard,
    });
  } catch (error) {
    console.error(`API Score Error for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Could not record score' },
      400
    );
  }
});

api.get('/leaderboard', async (c) => {
  const date = todayUtc();
  try {
    return c.json<LeaderboardResponse>({
      type: 'leaderboard',
      date,
      leaderboard: await readLeaderboard(date),
    });
  } catch (error) {
    console.error('API Leaderboard Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Could not load leaderboard' },
      400
    );
  }
});
