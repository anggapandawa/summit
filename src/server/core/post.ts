import { reddit } from '@devvit/web/server';
import { generatePuzzle, todayUtc } from '../../shared/puzzle';

/** Each day's post carries that day's puzzle number and target. */
export const createPost = async () => {
  const puzzle = generatePuzzle(todayUtc());
  return await reddit.submitCustomPost({
    title: `🏔️ SUMMIT #${puzzle.dayNumber} — climb to exactly ${puzzle.target}! Daily number trail`,
  });
};
