import {
  fetchWithTimeout,
  filterRelevantWindow,
  normalizeContest,
  parseTimestampToEpochSeconds,
} from '../helpers';
import { Contest } from '../types';

interface CodeChefContestRaw {
  contest_code: string;
  contest_name: string;
  contest_start_date?: string;
  contest_end_date?: string;
  contest_start_date_iso?: string;
  contest_end_date_iso?: string;
  contest_duration?: string | number;
}

interface CodeChefApiResponse {
  status?: string;
  present_contests?: CodeChefContestRaw[];
  future_contests?: CodeChefContestRaw[];
  past_contests?: CodeChefContestRaw[];
}

function mapCodeChefEntry(item: CodeChefContestRaw): Contest | null {
  const startTimeUtc =
    parseTimestampToEpochSeconds(item.contest_start_date_iso, '+05:30') ??
    parseTimestampToEpochSeconds(item.contest_start_date, '+05:30');

  if (!startTimeUtc) return null;

  const endTimeUtc =
    parseTimestampToEpochSeconds(item.contest_end_date_iso, '+05:30') ??
    parseTimestampToEpochSeconds(item.contest_end_date, '+05:30');

  let durationSeconds = 0;
  if (endTimeUtc && endTimeUtc > startTimeUtc) {
    durationSeconds = endTimeUtc - startTimeUtc;
  } else if (item.contest_duration !== undefined) {
    const mins = Number(item.contest_duration);
    if (Number.isFinite(mins) && mins > 0) {
      durationSeconds = mins * 60;
    }
  }

  return normalizeContest({
    id: `cc-${item.contest_code}`,
    platform: 'CodeChef',
    title: item.contest_name,
    startTimeUtc,
    durationSeconds,
    url: `https://www.codechef.com/${item.contest_code}`,
  });
}

export async function fetchCodeChefContests(): Promise<Contest[]> {
  const res = await fetchWithTimeout(
    'https://www.codechef.com/api/list/contests/all?sort_by=START&sorting_order=asc&offset=0&mode=all',
    {
      headers: {
        Accept: 'application/json',
        Referer: 'https://www.codechef.com/contests',
      },
    }
  );

  if (!res.ok) {
    throw new Error(`CodeChef API HTTP ${res.status}`);
  }

  const data = (await res.json()) as CodeChefApiResponse;
  const combined = [
    ...(data.present_contests ?? []),
    ...(data.future_contests ?? []),
    ...(data.past_contests ?? []).slice(0, 15),
  ];

  const normalized: Contest[] = [];
  const seen = new Set<string>();
  for (const item of combined) {
    const mapped = mapCodeChefEntry(item);
    if (mapped && !seen.has(mapped.id)) {
      seen.add(mapped.id);
      normalized.push(mapped);
    }
  }

  return filterRelevantWindow(normalized);
}
