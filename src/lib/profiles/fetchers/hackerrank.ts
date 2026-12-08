import { fetchWithTimeout } from '@/lib/contests/helpers';
import { PlatformProfileStats, TopicCount } from '../types';

interface HackerRankProfileResponse {
  model?: {
    username?: string;
    name?: string;
    personal_first_name?: string;
    personal_last_name?: string;
    avatar?: string;
    level?: number;
  };
}

interface HackerRankBadgesResponse {
  models?: Array<{
    badge_name?: string;
    stars?: number;
    solved?: number;
  }>;
}

interface HackerRankScoreItem {
  name: string;
  practice?: { score?: number; rank?: number };
  contest?: { score?: number; level?: number };
}

export async function fetchHackerRankProfile(
  rawHandle: string
): Promise<PlatformProfileStats> {
  const handle = rawHandle.trim();
  const profileUrl = `https://www.hackerrank.com/profile/${encodeURIComponent(handle)}`;
  const nowSec = Math.floor(Date.now() / 1000);

  const headers = {
    Accept: 'application/json',
    Referer: 'https://www.hackerrank.com/',
  };

  const [profileRes, badgesRes, scoresRes, historyRes] = await Promise.all([
    fetchWithTimeout(
      `https://www.hackerrank.com/rest/contests/master/hackers/${encodeURIComponent(handle)}/profile`,
      { headers }
    ),
    fetchWithTimeout(
      `https://www.hackerrank.com/rest/hackers/${encodeURIComponent(handle)}/badges`,
      { headers }
    ).catch(() => null),
    fetchWithTimeout(
      `https://www.hackerrank.com/rest/hackers/${encodeURIComponent(handle)}/scores_elo`,
      { headers }
    ).catch(() => null),
    fetchWithTimeout(
      `https://www.hackerrank.com/rest/hackers/${encodeURIComponent(handle)}/submission_histories`,
      { headers }
    ).catch(() => null),
  ]);

  if (!profileRes.ok) {
    throw new Error(`HackerRank user "${handle}" not found (HTTP ${profileRes.status})`);
  }

  const profileJson = (await profileRes.json()) as HackerRankProfileResponse;
  const model = profileJson.model;
  if (!model?.username) {
    throw new Error(`HackerRank user "${handle}" not found`);
  }

  let badgeSolved = 0;
  let totalStars = 0;
  if (badgesRes && badgesRes.ok) {
    const badgesJson = (await badgesRes.json()) as HackerRankBadgesResponse;
    for (const b of badgesJson.models ?? []) {
      badgeSolved += b.solved ?? 0;
      totalStars += b.stars ?? 0;
    }
  }

  let bestRating: number | null = null;
  const topics: TopicCount[] = [];
  if (scoresRes && scoresRes.ok) {
    const scoresJson = (await scoresRes.json()) as HackerRankScoreItem[];
    if (Array.isArray(scoresJson)) {
      for (const track of scoresJson) {
        const contestScore = Math.round(track.contest?.score ?? 0);
        const practiceScore = Math.round(track.practice?.score ?? 0);
        if (contestScore > 0 && (bestRating === null || contestScore > bestRating)) {
          bestRating = contestScore;
        }
        if (practiceScore > 0) {
          topics.push({ topic: track.name, count: practiceScore });
        }
      }
      if (bestRating === null && topics.length > 0) {
        bestRating = Math.max(...topics.map((t) => t.count));
      }
    }
  }

  // Fallback solved estimate + active dates from submission history
  let historySubmissions = 0;
  const activeDates: string[] = [];
  if (historyRes && historyRes.ok) {
    const histJson = (await historyRes.json()) as Record<string, string | number>;
    if (histJson && typeof histJson === 'object') {
      for (const [dateStr, val] of Object.entries(histJson)) {
        const count = Number(val) || 0;
        if (count > 0) {
          historySubmissions += count;
          if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
            activeDates.push(dateStr.slice(0, 10));
          }
        }
      }
    }
  }

  const totalSolved = badgeSolved > 0 ? badgeSolved : historySubmissions;
  const displayName =
    model.name ||
    [model.personal_first_name, model.personal_last_name].filter(Boolean).join(' ') ||
    model.username;

  const rankLabel =
    totalStars > 0
      ? `${totalStars}★ Badges · Level ${model.level ?? 1}`
      : model.level
        ? `Level ${model.level}`
        : null;

  return {
    platform: 'HackerRank',
    handle: model.username,
    ok: true,
    profileUrl,
    avatarUrl: model.avatar,
    displayName,
    rating: bestRating,
    maxRating: null,
    rankLabel,
    contestsAttended: null,
    totalSolved,
    activeDays: activeDates.length,
    activeDates,
    topics: topics.sort((a, b) => b.count - a.count).slice(0, 10),
    fetchedAt: nowSec,
  };
}
