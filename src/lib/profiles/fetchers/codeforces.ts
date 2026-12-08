import { fetchWithTimeout } from '@/lib/contests/helpers';
import {
  DifficultyBreakdown,
  PlatformProfileStats,
  RatingBucketCount,
} from '../types';

interface CfUserInfoResponse {
  status: string;
  comment?: string;
  result?: Array<{
    handle: string;
    rating?: number;
    maxRating?: number;
    rank?: string;
    maxRank?: string;
    firstName?: string;
    lastName?: string;
    titlePhoto?: string;
  }>;
}

interface CfRatingResponse {
  status: string;
  result?: Array<{ contestId: number }>;
}

interface CfStatusResponse {
  status: string;
  result?: Array<{
    creationTimeSeconds?: number;
    verdict?: string;
    problem: {
      contestId?: number;
      index: string;
      name: string;
      rating?: number;
      tags?: string[];
    };
  }>;
}

const CF_BUCKETS = [
  { label: '800–1100', min: 0, max: 1199 },
  { label: '1200–1500', min: 1200, max: 1599 },
  { label: '1600–1900', min: 1600, max: 1999 },
  { label: '2000–2300', min: 2000, max: 2399 },
  { label: '2400+', min: 2400, max: 99999 },
];

export async function fetchCodeforcesProfile(
  rawHandle: string
): Promise<PlatformProfileStats> {
  const handle = rawHandle.trim();
  const profileUrl = `https://codeforces.com/profile/${encodeURIComponent(handle)}`;
  const nowSec = Math.floor(Date.now() / 1000);

  const [infoRes, ratingRes, statusRes] = await Promise.all([
    fetchWithTimeout(
      `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`
    ),
    fetchWithTimeout(
      `https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`
    ),
    fetchWithTimeout(
      `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=5000`,
      {},
      12000
    ),
  ]);

  if (!infoRes.ok) {
    throw new Error(`Codeforces user lookup failed (HTTP ${infoRes.status})`);
  }

  const infoJson = (await infoRes.json()) as CfUserInfoResponse;
  if (infoJson.status !== 'OK' || !infoJson.result?.[0]) {
    throw new Error(infoJson.comment || `Handle "${handle}" not found`);
  }

  const user = infoJson.result[0];
  let contestsAttended: number | null = null;
  if (ratingRes.ok) {
    const ratingJson = (await ratingRes.json()) as CfRatingResponse;
    if (ratingJson.status === 'OK' && Array.isArray(ratingJson.result)) {
      contestsAttended = ratingJson.result.length;
    }
  }

  const solvedKeys = new Set<string>();
  const activeDatesSet = new Set<string>();
  const difficulty: DifficultyBreakdown = { easy: 0, medium: 0, hard: 0 };
  const bucketCounts = new Map<string, number>(
    CF_BUCKETS.map((b) => [b.label, 0])
  );
  const tagCounts = new Map<string, number>();

  if (statusRes.ok) {
    const statusJson = (await statusRes.json()) as CfStatusResponse;
    if (statusJson.status === 'OK' && Array.isArray(statusJson.result)) {
      for (const sub of statusJson.result) {
        if (typeof sub.creationTimeSeconds === 'number') {
          activeDatesSet.add(
            new Date(sub.creationTimeSeconds * 1000).toISOString().slice(0, 10)
          );
        }
        if (sub.verdict !== 'OK') continue;
        const p = sub.problem;
        const key = `${p.contestId ?? 'x'}-${p.index}-${p.name}`;
        if (solvedKeys.has(key)) continue;
        solvedKeys.add(key);

        if (typeof p.rating === 'number') {
          if (p.rating <= 1100) difficulty.easy += 1;
          else if (p.rating <= 1700) difficulty.medium += 1;
          else difficulty.hard += 1;

          const bucket = CF_BUCKETS.find(
            (b) => p.rating! >= b.min && p.rating! <= b.max
          );
          if (bucket) {
            bucketCounts.set(bucket.label, (bucketCounts.get(bucket.label) ?? 0) + 1);
          }
        }

        for (const tag of p.tags ?? []) {
          tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
        }
      }
    }
  }

  const ratingBuckets: RatingBucketCount[] = CF_BUCKETS.map((b) => ({
    bucket: b.label,
    count: bucketCounts.get(b.label) ?? 0,
  }));

  const topics = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([topic, count]) => ({ topic, count }));

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.handle;

  return {
    platform: 'Codeforces',
    handle: user.handle,
    ok: true,
    profileUrl,
    avatarUrl: user.titlePhoto,
    displayName,
    rating: user.rating ?? null,
    maxRating: user.maxRating ?? null,
    rankLabel: user.rank ?? null,
    contestsAttended,
    totalSolved: solvedKeys.size,
    activeDays: activeDatesSet.size,
    activeDates: Array.from(activeDatesSet),
    difficulty,
    ratingBuckets,
    topics,
    fetchedAt: nowSec,
  };
}
