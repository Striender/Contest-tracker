import {
  fetchWithTimeout,
  filterRelevantWindow,
  normalizeContest,
} from '../helpers';
import { Contest } from '../types';

interface HackerRankContestRaw {
  id: number;
  name: string;
  slug: string;
  epoch_starttime?: number;
  epoch_endtime?: number;
  ended?: boolean;
}

interface HackerRankApiResponse {
  models?: HackerRankContestRaw[];
}

export async function fetchHackerRankContests(): Promise<Contest[]> {
  const endpoints = [
    'https://www.hackerrank.com/rest/contests/upcoming?limit=25',
    'https://www.hackerrank.com/rest/contests/college?limit=15',
  ];

  const responses = await Promise.allSettled(
    endpoints.map(async (url) => {
      const res = await fetchWithTimeout(url, {
        headers: {
          Accept: 'application/json',
          Referer: 'https://www.hackerrank.com/contests',
        },
      });
      if (!res.ok) {
        throw new Error(`HackerRank HTTP ${res.status}`);
      }
      return (await res.json()) as HackerRankApiResponse;
    })
  );

  const deduped = new Map<string, Contest>();
  let anySucceeded = false;
  let lastError = 'HackerRank API failed';

  for (const result of responses) {
    if (result.status === 'rejected') {
      lastError = result.reason instanceof Error ? result.reason.message : lastError;
      continue;
    }

    anySucceeded = true;
    const models = result.value.models ?? [];
    for (const item of models) {
      if (!item.epoch_starttime || !item.epoch_endtime || !item.slug) continue;
      const durationSeconds = item.epoch_endtime - item.epoch_starttime;
      if (durationSeconds <= 0) continue;

      const contest = normalizeContest({
        id: `hr-${item.slug}`,
        platform: 'HackerRank',
        title: item.name,
        startTimeUtc: item.epoch_starttime,
        durationSeconds,
        url: `https://www.hackerrank.com/${item.slug}`,
      });

      if (contest) {
        deduped.set(contest.id, contest);
      }
    }
  }

  if (!anySucceeded) {
    throw new Error(lastError);
  }

  return filterRelevantWindow(Array.from(deduped.values()));
}
