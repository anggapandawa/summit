import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { generatePuzzle, todayUtc } from '../shared/puzzle';

export const Splash = () => {
  const puzzle = generatePuzzle(todayUtc());
  return (
    <div className="flex relative flex-col justify-center items-center min-h-screen gap-3 bg-[#fff8f3] dark:bg-gray-950 px-4">
      <img
        className="object-contain w-1/3 max-w-[120px] mx-auto"
        src="/snoo.png"
        alt="Snoo"
      />
      <div className="flex flex-col items-center gap-1">
        <h1 className="text-3xl font-black tracking-tight text-center text-gray-900 dark:text-white">
          🏔️ SUMMIT
        </h1>
        <p className="text-sm text-center text-gray-600 dark:text-gray-300">
          Daily #{puzzle.dayNumber} · {puzzle.date}
        </p>
        <p className="text-base text-center text-gray-700 dark:text-gray-200 font-bold">
          Climb from Base Camp to the Summit with exactly{' '}
          <span className="text-[#d93900]">🎯 {puzzle.target}</span>
        </p>
        <p className="text-xs text-center text-gray-500 dark:text-gray-400">
          A new number trail every day · ~2 minutes · streaks &amp; leaderboard
        </p>
      </div>
      <button
        type="button"
        className="flex items-center justify-center bg-[#d93900] text-white w-auto h-11 rounded-full cursor-pointer transition-colors px-6 font-bold hover:bg-[#c23300]"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        ▶ Tap to climb
      </button>
      <p className="text-xs text-gray-400 dark:text-gray-500">
        Hey {context.username ?? 'climber'} — your trail is waiting.
      </p>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
