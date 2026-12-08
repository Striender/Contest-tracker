import {
  fetchWithTimeout,
  filterRelevantWindow,
  normalizeContest,
} from '../helpers';
import { Contest } from '../types';

interface CodeforcesContestRaw {
  id: number;
  name: string;
  type: string;
  phase: string;
  frozen: boolean;
  durationSeconds: number;
  startTimeSeconds?: number;
}

interface CodeforcesApiResponse {
  status: string;
  comment?: string;
  result?: CodeforcesContestRaw[];
}

export async function fetchCodeforcesContests(): Promise<Contest[]> {
  const res = await fetchWithTimeout(
    'https://codeforces.com/api/contest.list?gym=false',
    { headers: { Accept: 'application/json' } }
  );

  if (!res.ok) {
    throw new Error(`Codeforces API HTTP ${res.status}`);
  }

  const data = (await res.json()) as CodeforcesApiResponse;
  if (data.status !== 'OK' || !Array.isArray(data.result)) {
    throw new Error(data.comment || 'Codeforces API returned non-OK status');
  }

  const normalized: Contest[] = [];
  for (const item of data.result) {
    if (!item.startTimeSeconds) continue;
    if (
      item.phase !== 'BEFORE' &&
      item.phase !== 'CODING' &&
      item.phase !== 'FINISHED'
    ) {
      continue;
    }

    const contest = normalizeContest({
      id: `cf-${item.id}`,
      platform: 'Codeforces',
      title: item.name,
      startTimeUtc: item.startTimeSeconds,
      durationSeconds: item.durationSeconds,
      url: `https://codeforces.com/contest/${item.id}`,
      phase: item.phase,
    });
    if (contest) {
      normalized.push(contest);
    }
  }

  return filterRelevantWindow(normalized);
}
