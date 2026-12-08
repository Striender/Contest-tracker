export type Platform =
  | 'Codeforces'
  | 'LeetCode'
  | 'CodeChef'
  | 'AtCoder'
  | 'GeeksforGeeks'
  | 'HackerRank';

export const ALL_PLATFORMS: Platform[] = [
  'Codeforces',
  'LeetCode',
  'CodeChef',
  'AtCoder',
  'GeeksforGeeks',
  'HackerRank',
];

export type ContestStatus = 'live' | 'upcoming' | 'past';

export type ContestPlatform = Platform | (string & {});

export interface Contest {
  id: string;
  platform: ContestPlatform;
  title: string;
  startTimeUtc: number; // Unix epoch seconds
  durationSeconds: number;
  endTimeUtc: number; // Unix epoch seconds
  url: string;
  phase?: string;
  isCustom?: boolean;
}

export interface PlatformSyncStatus {
  platform: Platform;
  ok: boolean;
  count: number;
  fetchedAt: number; // Unix epoch seconds
  latencyMs: number;
  error?: string;
  source: 'live' | 'cache' | 'seed';
}

export interface ContestFeedPayload {
  contests: Contest[];
  platforms: PlatformSyncStatus[];
  cachedAt: number; // Unix epoch seconds
  nextSuggestedSyncAt: number; // Unix epoch seconds
  cacheBackend: 'redis' | 'file' | 'memory' | 'seed';
}
