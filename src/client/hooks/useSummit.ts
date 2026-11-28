import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GRID_SIZE,
  MAX_STEPS,
  START,
  SUMMIT,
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
} from '../../shared/puzzle';
import type { Cell, Puzzle } from '../../shared/puzzle';
import type {
  InitResponse,
  LeaderboardEntry,
  ScoreResponse,
} from '../../shared/api';

export type PlayStatus = 'playing' | 'won' | 'bust';
export type GameMode = 'daily' | 'practice';

type PersistedStats = {
  streak: number;
  lastSolvedDate: string | null;
  bestScore: number;
  totalSolved: number;
};

type PersistedDay = {
  solved: boolean;
  score: number;
  steps: number;
  attempts: number;
  hintsUsed: number;
};

const STATS_KEY = 'summit:stats:v1';
const dayKey = (date: string): string => `summit:day:${date}:v1`;

const loadStats = (): PersistedStats => {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw)
      return { streak: 0, lastSolvedDate: null, bestScore: 0, totalSolved: 0 };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('bad stats');
    }
    const p = parsed as Partial<PersistedStats>;
    return {
      streak: typeof p.streak === 'number' ? p.streak : 0,
      lastSolvedDate:
        typeof p.lastSolvedDate === 'string' ? p.lastSolvedDate : null,
      bestScore: typeof p.bestScore === 'number' ? p.bestScore : 0,
      totalSolved: typeof p.totalSolved === 'number' ? p.totalSolved : 0,
    };
  } catch {
    return { streak: 0, lastSolvedDate: null, bestScore: 0, totalSolved: 0 };
  }
};

const loadDay = (date: string): PersistedDay | null => {
  try {
    const raw = localStorage.getItem(dayKey(date));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const p = parsed as Partial<PersistedDay>;
    if (typeof p.solved !== 'boolean') return null;
    return {
      solved: p.solved,
      score: typeof p.score === 'number' ? p.score : 0,
      steps: typeof p.steps === 'number' ? p.steps : 0,
      attempts: typeof p.attempts === 'number' ? p.attempts : 0,
      hintsUsed: typeof p.hintsUsed === 'number' ? p.hintsUsed : 0,
    };
  } catch {
    return null;
  }
};

const yesterdayUtc = (date: string): string => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

/** Legal next tiles from the current position (for the glow hint). */
const legalMoves = (path: Cell[]): Cell[] => {
  const current = path[path.length - 1] ?? { ...START };
  const visited = new Set(path.map((c) => `${c.row},${c.col}`));
  const out: Cell[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = { row: r, col: c };
      if (isLegalStep(current, cell, visited)) out.push(cell);
    }
  }
  return out;
};

export const useSummit = () => {
  const date = useMemo(() => todayUtc(), []);
  const [mode, setMode] = useState<GameMode>('daily');
  const [practiceSeed, setPracticeSeed] = useState(() =>
    Math.floor(Math.random() * 1_000_000_000)
  );
  const puzzle = useMemo<Puzzle>(
    () =>
      mode === 'daily'
        ? generatePuzzle(date)
        : generatePracticePuzzle(practiceSeed),
    [mode, date, practiceSeed]
  );

  // Today's saved progress (if any) is the initial state — no effect needed.
  const [savedDay] = useState<PersistedDay | null>(() => loadDay(date));
  const [path, setPath] = useState<Cell[]>(() =>
    savedDay?.solved ? generatePuzzle(date).solution : [{ ...START }]
  );
  const [total, setTotal] = useState(() =>
    savedDay?.solved ? generatePuzzle(date).target : 0
  );
  const [status, setStatus] = useState<PlayStatus>(() =>
    savedDay?.solved ? 'won' : 'playing'
  );
  const [attempts, setAttempts] = useState(() => savedDay?.attempts ?? 0);
  const [hintsUsed, setHintsUsed] = useState(() => savedDay?.hintsUsed ?? 0);
  const [hintCell, setHintCell] = useState<Cell | null>(null);
  const [score, setScore] = useState(() => savedDay?.score ?? 0);
  const [stats, setStats] = useState<PersistedStats>(() => loadStats());
  const [solvedToday, setSolvedToday] = useState<PersistedDay | null>(savedDay);
  const [username, setUsername] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [serverOnline, setServerOnline] = useState(false);
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(msUntilTomorrowUtc())
  );
  const submittedRef = useRef(false);

  // Fetch username + today's leaderboard from the Devvit server (best effort:
  // the game is fully playable when the server is unreachable).
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const res = await fetch('/api/init');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: InitResponse = await res.json();
        if (cancelled || data.type !== 'init') return;
        setServerOnline(true);
        setUsername(data.username);
        setLeaderboard(data.leaderboard);
      } catch {
        if (!cancelled) setServerOnline(false);
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Live countdown to tomorrow (UTC) once solved.
  useEffect(() => {
    if (status !== 'won' || mode !== 'daily') return;
    const id = setInterval(
      () => setCountdown(formatCountdown(msUntilTomorrowUtc())),
      1000
    );
    return () => clearInterval(id);
  }, [status, mode]);

  const persistDay = useCallback(
    (day: PersistedDay) => {
      if (mode !== 'daily') return;
      try {
        localStorage.setItem(dayKey(date), JSON.stringify(day));
      } catch {
        // Storage may be unavailable inside some webviews; game still works.
      }
    },
    [mode, date]
  );

  const submitScore = useCallback(
    async (finalScore: number, steps: number, trail: Cell[]) => {
      if (mode !== 'daily' || submittedRef.current) return;
      submittedRef.current = true;
      try {
        const res = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ score: finalScore, steps, path: trail }),
        });
        if (!res.ok) return;
        const data: ScoreResponse = await res.json();
        if (data.type === 'score') {
          setLeaderboard(data.leaderboard);
          setMyRank(data.rank);
        }
      } catch {
        // Offline / server down: score stays local, nothing breaks.
      }
    },
    [mode]
  );

  const step = useCallback(
    (cell: Cell) => {
      if (status !== 'playing') return;
      const current = path[path.length - 1] ?? { ...START };
      const visited = new Set(path.map((c) => `${c.row},${c.col}`));
      if (!isLegalStep(current, cell, visited)) return;
      setHintCell(null);
      const result = stepOnto(puzzle, path, total, cell);
      const newPath = [...path, cell];
      setPath(newPath);
      setTotal(result.total);
      if (result.outcome === 'won') {
        const finalStreak =
          stats.lastSolvedDate === yesterdayUtc(date)
            ? stats.streak + 1
            : stats.lastSolvedDate === date
              ? stats.streak
              : 1;
        const finalScore = scoreForWin({
          steps: result.steps,
          failedAttempts: attempts,
          hintsUsed,
          streak: finalStreak,
        });
        setScore(finalScore);
        setStatus('won');
        const newStats: PersistedStats = {
          streak: finalStreak,
          lastSolvedDate: date,
          bestScore: Math.max(stats.bestScore, finalScore),
          totalSolved: stats.totalSolved + (solvedToday ? 0 : 1),
        };
        setStats(newStats);
        try {
          localStorage.setItem(STATS_KEY, JSON.stringify(newStats));
        } catch {
          // ignore storage errors
        }
        const day: PersistedDay = {
          solved: true,
          score: finalScore,
          steps: result.steps,
          attempts,
          hintsUsed,
        };
        setSolvedToday(day);
        persistDay(day);
        void submitScore(finalScore, result.steps, newPath);
      } else if (result.outcome !== 'playing') {
        setStatus('bust');
      }
    },
    [
      status,
      path,
      total,
      puzzle,
      stats,
      date,
      attempts,
      hintsUsed,
      solvedToday,
      persistDay,
      submitScore,
    ]
  );

  const retry = useCallback(() => {
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);
    setPath([{ ...START }]);
    setTotal(0);
    setStatus('playing');
    setHintCell(null);
    persistDay({
      solved: false,
      score: 0,
      steps: 0,
      attempts: newAttempts,
      hintsUsed,
    });
  }, [attempts, hintsUsed, persistDay]);

  const useHint = useCallback(() => {
    if (status !== 'playing' || hintsUsed >= 2) return;
    const hint = nextHint(puzzle, path);
    if (!hint) return;
    setHintCell(hint);
    const newHints = hintsUsed + 1;
    setHintsUsed(newHints);
    persistDay({
      solved: false,
      score: 0,
      steps: 0,
      attempts,
      hintsUsed: newHints,
    });
  }, [status, hintsUsed, puzzle, path, attempts, persistDay]);

  const newPractice = useCallback(() => {
    setPracticeSeed(Math.floor(Math.random() * 1_000_000_000));
    setPath([{ ...START }]);
    setTotal(0);
    setStatus('playing');
    setAttempts(0);
    setHintsUsed(0);
    setHintCell(null);
    setScore(0);
  }, []);

  const switchMode = useCallback(
    (next: GameMode) => {
      setMode(next);
      setHintCell(null);
      setMyRank(null);
      submittedRef.current = false;
      if (next === 'practice') {
        setPath([{ ...START }]);
        setTotal(0);
        setStatus('playing');
        setAttempts(0);
        setHintsUsed(0);
        setScore(0);
        return;
      }
      // Back to daily: restore today's saved progress, if any.
      const saved = loadDay(date);
      const daily = generatePuzzle(date);
      setPath(saved?.solved ? daily.solution : [{ ...START }]);
      setTotal(saved?.solved ? daily.target : 0);
      setStatus(saved?.solved ? 'won' : 'playing');
      setAttempts(saved?.attempts ?? 0);
      setHintsUsed(saved?.hintsUsed ?? 0);
      setScore(saved?.score ?? 0);
      setSolvedToday(saved);
    },
    [date]
  );

  const copyResult = useCallback(async () => {
    if (status !== 'won') return;
    const text = shareText({
      puzzle,
      path,
      score,
      steps: path.length - 1,
      streak: stats.streak,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }, [status, puzzle, path, score, stats.streak]);

  return {
    date,
    puzzle,
    mode,
    path,
    total,
    status,
    attempts,
    hintsUsed,
    hintCell,
    score,
    stats,
    solvedToday,
    username,
    leaderboard,
    myRank,
    serverOnline,
    copied,
    countdown,
    stepsUsed: path.length - 1,
    stepsLeft: MAX_STEPS - (path.length - 1),
    remaining: puzzle.target - total,
    legalMoves: legalMoves(path),
    summitCell: SUMMIT,
    step,
    retry,
    useHint,
    newPractice,
    switchMode,
    copyResult,
  } as const;
};
