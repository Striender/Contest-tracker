import { ALL_PLATFORMS, Contest, ContestFeedPayload, PlatformSyncStatus } from './types';
import { normalizeContest } from './helpers';

/**
 * Provides realistic fallback contests relative to the current timestamp
 * if upstream APIs are unreachable (e.g. offline sandbox) or before first sync.
 */
export function buildSeedFeed(nowSec = Math.floor(Date.now() / 1000)): ContestFeedPayload {
  const hour = 3600;
  const day = 86400;

  const rawEntries: Array<{
    id: string;
    platform: Contest['platform'];
    title: string;
    startTimeUtc: number;
    durationSeconds: number;
    url: string;
  }> = [
    {
      id: 'cf-seed-1',
      platform: 'Codeforces',
      title: 'Codeforces Round 995 (Div. 2)',
      startTimeUtc: nowSec - 1800,
      durationSeconds: 7200,
      url: 'https://codeforces.com/contests',
    },
    {
      id: 'lc-seed-1',
      platform: 'LeetCode',
      title: 'Weekly Contest 430',
      startTimeUtc: nowSec + 5 * hour,
      durationSeconds: 5400,
      url: 'https://leetcode.com/contest/',
    },
    {
      id: 'ac-seed-1',
      platform: 'AtCoder',
      title: 'AtCoder Beginner Contest 388',
      startTimeUtc: nowSec + 14 * hour,
      durationSeconds: 6000,
      url: 'https://atcoder.jp/contests/',
    },
    {
      id: 'cc-seed-1',
      platform: 'CodeChef',
      title: 'CodeChef Starters 168 (Rated)',
      startTimeUtc: nowSec + 2 * day + 3 * hour,
      durationSeconds: 7200,
      url: 'https://www.codechef.com/contests',
    },
    {
      id: 'gfg-seed-1',
      platform: 'GeeksforGeeks',
      title: 'GfG Weekly Coding Contest 190',
      startTimeUtc: nowSec + 3 * day + 6 * hour,
      durationSeconds: 5400,
      url: 'https://practice.geeksforgeeks.org/events',
    },
    {
      id: 'hr-seed-1',
      platform: 'HackerRank',
      title: 'HackerRank ProjectEuler+ Challenge',
      startTimeUtc: nowSec + 2 * day + 8 * hour,
      durationSeconds: 10800,
      url: 'https://www.hackerrank.com/contests',
    },
    {
      id: 'cf-seed-2',
      platform: 'Codeforces',
      title: 'Educational Codeforces Round 174 (Rated for Div. 2)',
      startTimeUtc: nowSec + 4 * day + 2 * hour,
      durationSeconds: 7200,
      url: 'https://codeforces.com/contests',
    },
    {
      id: 'lc-seed-2',
      platform: 'LeetCode',
      title: 'Biweekly Contest 148',
      startTimeUtc: nowSec - 2 * day,
      durationSeconds: 5400,
      url: 'https://leetcode.com/contest/',
    },
  ];

  const contests = rawEntries
    .map((entry) => normalizeContest(entry))
    .filter((c): c is Contest => c !== null)
    .sort((a, b) => a.startTimeUtc - b.startTimeUtc);

  const platforms: PlatformSyncStatus[] = ALL_PLATFORMS.map((platform) => ({
    platform,
    ok: false,
    count: contests.filter((c) => c.platform === platform).length,
    fetchedAt: nowSec,
    latencyMs: 0,
    error: 'Using offline fallback dataset until live sync succeeds',
    source: 'seed',
  }));

  return {
    contests,
    platforms,
    cachedAt: nowSec,
    nextSuggestedSyncAt: nowSec + 60,
    cacheBackend: 'seed',
  };
}
