import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { navigateTo } from '@devvit/web/client';
import { useSummit } from './hooks/useSummit';
import { GRID_SIZE, MAX_STEPS, START, SUMMIT } from '../shared/puzzle';
import type { Cell } from '../shared/puzzle';

const ORANGE = '#d93900';

export const App = () => {
  const game = useSummit();
  const {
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
    username,
    leaderboard,
    myRank,
    copied,
    countdown,
    stepsUsed,
    stepsLeft,
    remaining,
    legalMoves,
  } = game;

  const pathKeys = new Set(path.map((c) => `${c.row},${c.col}`));
  const legalKeys = new Set(legalMoves.map((c) => `${c.row},${c.col}`));
  const current = path[path.length - 1] ?? { ...START };
  const stepNumber = new Map(path.map((c, i) => [`${c.row},${c.col}`, i]));
  const isHint = (cell: Cell): boolean =>
    hintCell !== null && hintCell.row === cell.row && hintCell.col === cell.col;
  const valueAt = (row: number, col: number): number =>
    puzzle.grid[row]?.[col] ?? 0;

  const tileLabel = (cell: Cell): string => {
    if (cell.row === START.row && cell.col === START.col) return '🏕️';
    if (cell.row === SUMMIT.row && cell.col === SUMMIT.col) return '⛰️';
    return String(valueAt(cell.row, cell.col));
  };

  const tileClass = (cell: Cell): string => {
    const key = `${cell.row},${cell.col}`;
    const base =
      'relative flex items-center justify-center aspect-square rounded-xl text-lg font-bold transition-all duration-150 select-none ';
    if (cell.row === START.row && cell.col === START.col) {
      return `${base} bg-[#ffead9] dark:bg-[#3d2b1f] text-2xl ring-2 ring-[#d93900]`;
    }
    if (cell.row === SUMMIT.row && cell.col === SUMMIT.col) {
      const reached = status === 'won';
      return `${base} text-2xl ${reached ? 'bg-[#ffe9a8] ring-2 ring-[#f5a623] scale-105' : 'bg-[#e8f4ff] dark:bg-[#1d2b3a] ring-2 ring-dashed ring-[#7fb3e8]'}`;
    }
    if (pathKeys.has(key)) {
      const n = stepNumber.get(key) ?? 0;
      const isCurrent = current.row === cell.row && current.col === cell.col;
      return `${base} text-white ${isCurrent ? 'bg-[#ff4500] scale-105 ring-2 ring-[#7a1f00]' : 'bg-[#ff8c5a]'} ${n === 0 ? '' : ''}`;
    }
    if (isHint(cell)) {
      return `${base} bg-[#fff3b0] dark:bg-[#4a3f10] text-gray-900 dark:text-white ring-2 ring-[#f5c518] animate-pulse`;
    }
    if (status === 'playing' && legalKeys.has(key)) {
      return `${base} bg-white dark:bg-gray-800 text-gray-900 dark:text-white ring-2 ring-[#ffb59e] cursor-pointer hover:scale-105 hover:ring-[#d93900] active:scale-95`;
    }
    return `${base} bg-[#f6f7f8] dark:bg-gray-800 text-gray-700 dark:text-gray-200`;
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-[#fff8f3] dark:bg-gray-950 px-3 py-4 gap-3">
      {/* Header */}
      <div className="w-full max-w-[420px] flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white leading-none">
            🏔️ SUMMIT
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {mode === 'daily'
              ? `Daily #${puzzle.dayNumber} · ${puzzle.date}`
              : 'Practice climb · random trail'}
            {username ? ` · u/${username}` : ''}
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            🔥 {stats.streak}-day streak
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Best {stats.bestScore} · Solved {stats.totalSolved}
          </div>
        </div>
      </div>

      {/* Target banner */}
      <div
        className="w-full max-w-[420px] rounded-2xl p-3 text-white shadow"
        style={{ background: `linear-gradient(135deg, ${ORANGE}, #ff6a2b)` }}
      >
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-widest opacity-80">
              Reach the summit with exactly
            </div>
            <div className="text-4xl font-black leading-none mt-1">
              🎯 {puzzle.target}
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black leading-none">{total}</div>
            <div className="text-[11px] opacity-80 mt-1">
              {remaining > 0
                ? `${remaining} to go`
                : remaining === 0
                  ? 'exact — climb!'
                  : `${-remaining} over`}
            </div>
          </div>
        </div>
        <div className="flex justify-between text-[11px] mt-2 opacity-90">
          <span>
            👣 {stepsUsed}/{MAX_STEPS} steps
          </span>
          <span>
            {stepsLeft} left · {attempts} bust{attempts === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Grid */}
      <div
        className="w-full max-w-[420px] grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
        role="grid"
        aria-label="Summit trail grid"
      >
        {puzzle.grid.map((row, r) =>
          row.map((_, c) => {
            const cell = { row: r, col: c };
            const key = `${r},${c}`;
            const n = stepNumber.get(key);
            return (
              <button
                key={key}
                type="button"
                role="gridcell"
                aria-label={
                  cell.row === START.row && cell.col === START.col
                    ? 'Base camp'
                    : cell.row === SUMMIT.row && cell.col === SUMMIT.col
                      ? `Summit, target ${puzzle.target}`
                      : `Tile ${valueAt(r, c)}`
                }
                className={tileClass(cell)}
                onClick={() => game.step(cell)}
                disabled={status !== 'playing' || !legalKeys.has(key)}
              >
                <span>{tileLabel(cell)}</span>
                {pathKeys.has(key) && n !== undefined && n > 0 && (
                  <span className="absolute top-0.5 right-1 text-[9px] font-black opacity-80">
                    {n}
                  </span>
                )}
                {isHint(cell) && (
                  <span className="absolute -top-2 -right-1 text-sm">💡</span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Status line */}
      <p className="w-full max-w-[420px] text-center text-sm text-gray-600 dark:text-gray-300 min-h-[1.25rem]">
        {status === 'playing' &&
          (hintCell
            ? '💡 Hint: the glowing tile keeps your trail on track.'
            : 'Tap a glowing tile to climb. No diagonals, no going back!')}
        {status === 'bust' &&
          (remaining < 0 || total > puzzle.target
            ? `💥 Bust! ${total} overshot the target ${puzzle.target}. The trail resets — try a lighter route.`
            : `⌛ Out of steps! You ran out of trail with ${total}/${puzzle.target}. Try a shorter route.`)}
        {status === 'won' &&
          (mode === 'daily'
            ? `🎉 Summit reached! ${score} points in ${stepsUsed} steps. Come back tomorrow for a new trail.`
            : `🎉 Practice summit! ${score} points in ${stepsUsed} steps.`)}
      </p>

      {/* Actions */}
      <div className="w-full max-w-[420px] flex flex-wrap gap-2 justify-center">
        {status === 'playing' && (
          <button
            type="button"
            onClick={game.useHint}
            disabled={hintsUsed >= 2}
            className="px-4 py-2 rounded-full bg-[#fff3b0] dark:bg-[#4a3f10] text-gray-900 dark:text-white text-sm font-bold disabled:opacity-40 cursor-pointer"
          >
            💡 Hint ({2 - hintsUsed} left · −50 pts)
          </button>
        )}
        {status === 'bust' && (
          <button
            type="button"
            onClick={game.retry}
            className="px-5 py-2 rounded-full text-white text-sm font-bold cursor-pointer"
            style={{ background: ORANGE }}
          >
            ↻ Climb again
          </button>
        )}
        {status === 'won' && (
          <button
            type="button"
            onClick={game.copyResult}
            className="px-5 py-2 rounded-full text-white text-sm font-bold cursor-pointer"
            style={{ background: ORANGE }}
          >
            {copied ? '✅ Copied!' : '📋 Copy result to share'}
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            game.switchMode(mode === 'daily' ? 'practice' : 'daily')
          }
          className="px-4 py-2 rounded-full bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-bold ring-1 ring-gray-300 dark:ring-gray-700 cursor-pointer"
        >
          {mode === 'daily'
            ? '⛰️ Practice a random trail'
            : '📅 Back to today’s climb'}
        </button>
        {mode === 'practice' && status !== 'playing' && (
          <button
            type="button"
            onClick={game.newPractice}
            className="px-4 py-2 rounded-full bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-bold ring-1 ring-gray-300 dark:ring-gray-700 cursor-pointer"
          >
            🎲 New random trail
          </button>
        )}
      </div>

      {/* Win panel */}
      {status === 'won' && (
        <div className="w-full max-w-[420px] rounded-2xl bg-white dark:bg-gray-900 ring-1 ring-gray-200 dark:ring-gray-800 p-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              ⭐ Score: {score}
              {myRank ? ` · #${myRank} today` : ''}
            </span>
            {mode === 'daily' && (
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Next trail in {countdown}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {mode === 'daily'
              ? 'Share your emoji trail in the comments — compare routes with the community!'
              : 'Practice scores don’t count toward the daily leaderboard.'}
          </p>
        </div>
      )}

      {/* Leaderboard */}
      {mode === 'daily' && leaderboard.length > 0 && (
        <div className="w-full max-w-[420px] rounded-2xl bg-white dark:bg-gray-900 ring-1 ring-gray-200 dark:ring-gray-800 p-4">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white mb-2">
            🏆 Today’s leaderboard
          </h2>
          <ol className="text-sm text-gray-700 dark:text-gray-200">
            {leaderboard.map((entry, i) => (
              <li
                key={`${entry.username}-${i}`}
                className="flex justify-between py-0.5"
              >
                <span>
                  {i + 1}. u/{entry.username}
                </span>
                <span className="font-bold">
                  {entry.score} pts · {entry.steps} steps
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* How to play */}
      <details className="w-full max-w-[420px] rounded-2xl bg-white dark:bg-gray-900 ring-1 ring-gray-200 dark:ring-gray-800 p-4">
        <summary className="text-sm font-bold text-gray-900 dark:text-white cursor-pointer">
          How to play
        </summary>
        <ul className="text-sm text-gray-600 dark:text-gray-300 mt-2 space-y-1 list-disc pl-5">
          <li>
            Start at Base Camp 🏕️ (bottom-left). Reach the Summit ⛰️
            (top-right).
          </li>
          <li>
            Each step adds that tile’s number to your total. Land on the Summit
            with exactly the target — no more, no less.
          </li>
          <li>
            Move up, down, left or right only. No diagonals, no revisiting a
            tile.
          </li>
          <li>
            You have {MAX_STEPS} steps. Overshoot or run out of steps and the
            trail resets.
          </li>
          <li>
            A new trail appears every day (UTC). Solve daily to grow your streak
            🔥.
          </li>
          <li>
            Practice mode is unlimited and doesn’t affect your streak or score.
          </li>
        </ul>
      </details>

      <footer className="flex gap-3 text-xs text-gray-500 dark:text-gray-400 pb-2">
        <button
          type="button"
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white"
          onClick={() => navigateTo('https://developers.reddit.com/docs')}
        >
          Docs
        </button>
        <span>|</span>
        <button
          type="button"
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white"
          onClick={() => navigateTo('https://www.reddit.com/r/Devvit')}
        >
          r/Devvit
        </button>
        <span>|</span>
        <button
          type="button"
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white"
          onClick={() => navigateTo('https://redditgameofday2026.devpost.com/')}
        >
          Hackathon
        </button>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
