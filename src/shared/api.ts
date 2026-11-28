export type LeaderboardEntry = {
  username: string;
  score: number;
  steps: number;
};

export type InitResponse = {
  type: 'init';
  postId: string;
  /** UTC date of today's puzzle, e.g. "2026-11-28". */
  date: string;
  dayNumber: number;
  target: number;
  username: string;
  leaderboard: LeaderboardEntry[];
  /** The caller's own best score today, if already submitted. */
  myScore: number | null;
};

export type ScoreRequest = {
  score: number;
  steps: number;
  /** Full trail (start → summit) so the server can verify the win is real. */
  path: { row: number; col: number }[];
};

export type ScoreResponse = {
  type: 'score';
  rank: number;
  leaderboard: LeaderboardEntry[];
};

export type LeaderboardResponse = {
  type: 'leaderboard';
  date: string;
  leaderboard: LeaderboardEntry[];
};
