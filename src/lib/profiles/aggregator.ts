import { ALL_PLATFORMS, Platform } from '@/lib/contests/types';
import { fetchAtCoderProfile } from './fetchers/atcoder';
import { fetchCodeChefProfile } from './fetchers/codechef';
import { fetchCodeforcesProfile } from './fetchers/codeforces';
import { fetchGeeksforGeeksProfile } from './fetchers/geeksforgeeks';
import { fetchHackerRankProfile } from './fetchers/hackerrank';
import { fetchLeetCodeProfile } from './fetchers/leetcode';
import {
  AggregatedProfilesResponse,
  DifficultyBreakdown,
  PlatformProfileStats,
  RatingBucketCount,
} from './types';

const PROFILE_FETCHERS: Record<
  Platform,
  (handle: string) => Promise<PlatformProfileStats>
> = {
  Codeforces: fetchCodeforcesProfile,
  LeetCode: fetchLeetCodeProfile,
  CodeChef: fetchCodeChefProfile,
  AtCoder: fetchAtCoderProfile,
  GeeksforGeeks: fetchGeeksforGeeksProfile,
  HackerRank: fetchHackerRankProfile,
};

function getProfileUrlFallback(platform: Platform, handle: string): string {
  const encoded = encodeURIComponent(handle.trim());
  const urls: Record<Platform, string> = {
    Codeforces: `https://codeforces.com/profile/${encoded}`,
    LeetCode: `https://leetcode.com/u/${encoded}/`,
    CodeChef: `https://www.codechef.com/users/${encoded}`,
    AtCoder: `https://atcoder.jp/users/${encoded}`,
    GeeksforGeeks: `https://www.geeksforgeeks.org/user/${encoded}/`,
    HackerRank: `https://www.hackerrank.com/profile/${encoded}`,
  };
  return urls[platform];
}

async function fetchProfileSafely(
  platform: Platform,
  handle: string
): Promise<PlatformProfileStats> {
  const cleanHandle = handle.trim();
  const nowSec = Math.floor(Date.now() / 1000);

  try {
    return await PROFILE_FETCHERS[platform](cleanHandle);
  } catch (err) {
    return {
      platform,
      handle: cleanHandle,
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to fetch profile',
      profileUrl: getProfileUrlFallback(platform, cleanHandle),
      rating: null,
      maxRating: null,
      rankLabel: null,
      contestsAttended: null,
      totalSolved: 0,
      topics: [],
      fetchedAt: nowSec,
    };
  }
}

export async function fetchAllProfiles(
  handles: Partial<Record<Platform, string>>
): Promise<AggregatedProfilesResponse> {
  const entries = ALL_PLATFORMS.filter(
    (platform) => typeof handles[platform] === 'string' && handles[platform]!.trim().length > 0
  ).map((platform) => ({
    platform,
    handle: handles[platform]!.trim(),
  }));

  const profiles = await Promise.all(
    entries.map((entry) => fetchProfileSafely(entry.platform, entry.handle))
  );

  const combinedDifficulty: DifficultyBreakdown = {
    easy: 0,
    medium: 0,
    hard: 0,
  };
  const topicTotals = new Map<string, number>();
  const mergedActiveDates = new Set<string>();
  let fallbackActiveDaysMax = 0;
  let totalSolved = 0;
  let totalContestsAttended = 0;
  let highestRating: {
    platform: Platform;
    rating: number;
    rankLabel?: string | null;
  } | null = null;
  let codeforcesRatingBuckets: RatingBucketCount[] = [];

  for (const profile of profiles) {
    if (!profile.ok) continue;
    totalSolved += profile.totalSolved;
    totalContestsAttended += profile.contestsAttended ?? 0;

    for (const dateStr of profile.activeDates ?? []) {
      mergedActiveDates.add(dateStr);
    }
    if (typeof profile.activeDays === 'number') {
      fallbackActiveDaysMax = Math.max(fallbackActiveDaysMax, profile.activeDays);
    }

    if (
      typeof profile.rating === 'number' &&
      (!highestRating || profile.rating > highestRating.rating)
    ) {
      highestRating = {
        platform: profile.platform,
        rating: profile.rating,
        rankLabel: profile.rankLabel,
      };
    }

    if (profile.difficulty) {
      combinedDifficulty.easy += profile.difficulty.easy;
      combinedDifficulty.medium += profile.difficulty.medium;
      combinedDifficulty.hard += profile.difficulty.hard;
    }

    if (profile.platform === 'Codeforces' && profile.ratingBuckets) {
      codeforcesRatingBuckets = profile.ratingBuckets;
    }

    // Exclude HackerRank score-based tracks from problem-count topic aggregation
    if (profile.platform !== 'HackerRank') {
      for (const item of profile.topics) {
        const normalizedTopic = item.topic.trim();
        if (!normalizedTopic) continue;
        topicTotals.set(
          normalizedTopic,
          (topicTotals.get(normalizedTopic) ?? 0) + item.count
        );
      }
    }
  }

  const topTopics = Array.from(topicTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([topic, count]) => ({ topic, count }));

  return {
    profiles,
    summary: {
      connectedCount: profiles.filter((p) => p.ok).length,
      totalSolved,
      totalActiveDays: Math.max(mergedActiveDates.size, fallbackActiveDaysMax),
      highestRating,
      totalContestsAttended,
      combinedDifficulty,
      topTopics,
      codeforcesRatingBuckets,
    },
    fetchedAt: Math.floor(Date.now() / 1000),
  };
}
