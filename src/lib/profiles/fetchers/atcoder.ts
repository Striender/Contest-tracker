import { fetchWithTimeout } from '@/lib/contests/helpers';
import { PlatformProfileStats } from '../types';

interface AtCoderHistoryItem {
  IsRated: boolean;
  NewRating: number;
  StartTime?: string;
}

interface KenkooooAcRankResponse {
  count?: number;
  rank?: number;
}

function getAtCoderRankColor(rating: number): string {
  if (rating >= 2800) return 'Red';
  if (rating >= 2400) return 'Orange';
  if (rating >= 2000) return 'Yellow';
  if (rating >= 1600) return 'Blue';
  if (rating >= 1200) return 'Cyan';
  if (rating >= 800) return 'Green';
  if (rating >= 400) return 'Brown';
  return 'Gray';
}

export async function fetchAtCoderProfile(
  rawHandle: string
): Promise<PlatformProfileStats> {
  const handle = rawHandle.trim();
  const profileUrl = `https://atcoder.jp/users/${encodeURIComponent(handle)}`;
  const nowSec = Math.floor(Date.now() / 1000);

  const [historyRes, acRes] = await Promise.all([
    fetchWithTimeout(
      `https://atcoder.jp/users/${encodeURIComponent(handle)}/history/json`,
      { headers: { Accept: 'application/json' } }
    ),
    fetchWithTimeout(
      `https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${encodeURIComponent(handle)}`,
      { headers: { Accept: 'application/json' } }
    ).catch(() => null),
  ]);

  if (!historyRes.ok) {
    throw new Error(`AtCoder user lookup failed (HTTP ${historyRes.status})`);
  }

  const history = (await historyRes.json()) as AtCoderHistoryItem[];
  const ratedEntries = Array.isArray(history)
    ? history.filter((item) => item.IsRated)
    : [];

  let totalSolved = 0;
  let acRank: number | null = null;
  if (acRes && acRes.ok) {
    const acJson = (await acRes.json()) as KenkooooAcRankResponse;
    totalSolved = acJson.count ?? 0;
    acRank = acJson.rank ?? null;
  }

  if (ratedEntries.length === 0 && totalSolved === 0) {
    throw new Error(`No AtCoder activity found for "${handle}"`);
  }

  const latestRating =
    ratedEntries.length > 0
      ? ratedEntries[ratedEntries.length - 1].NewRating
      : null;
  const maxRating =
    ratedEntries.length > 0
      ? Math.max(...ratedEntries.map((item) => item.NewRating))
      : null;

  const rankLabel =
    latestRating !== null
      ? `${getAtCoderRankColor(latestRating)}${acRank ? ` · AC #${acRank.toLocaleString('en-US')}` : ''}`
      : acRank
        ? `AC Rank #${acRank.toLocaleString('en-US')}`
        : null;

  const activeDates = Array.from(
    new Set(
      (Array.isArray(history) ? history : [])
        .map((item) => item.StartTime?.slice(0, 10))
        .filter((d): d is string => Boolean(d))
    )
  );

  return {
    platform: 'AtCoder',
    handle,
    ok: true,
    profileUrl,
    displayName: handle,
    rating: latestRating,
    maxRating,
    rankLabel,
    contestsAttended: ratedEntries.length,
    totalSolved,
    activeDays: activeDates.length,
    activeDates,
    topics: [],
    fetchedAt: nowSec,
  };
}
