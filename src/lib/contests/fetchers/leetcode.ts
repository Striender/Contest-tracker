import {
  fetchWithTimeout,
  filterRelevantWindow,
  normalizeContest,
} from '../helpers';
import { Contest } from '../types';

interface LeetCodeContestRaw {
  title: string;
  titleSlug: string;
  startTime: number;
  duration: number;
  isVirtual?: boolean;
}

interface LeetCodeGraphQLResponse {
  data?: {
    topTwoContests?: LeetCodeContestRaw[];
    allContests?: LeetCodeContestRaw[];
  };
  errors?: Array<{ message: string }>;
}

const ALL_CONTESTS_QUERY = `
  query getContestList {
    allContests {
      title
      titleSlug
      startTime
      duration
      isVirtual
    }
  }
`;

const TOP_TWO_QUERY = `
  query getTopTwoContests {
    topTwoContests {
      title
      titleSlug
      startTime
      duration
      isVirtual
    }
  }
`;

async function queryLeetCode(query: string): Promise<LeetCodeGraphQLResponse> {
  const res = await fetchWithTimeout('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Referer: 'https://leetcode.com/contest/',
      Origin: 'https://leetcode.com',
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    throw new Error(`LeetCode GraphQL HTTP ${res.status}`);
  }
  return (await res.json()) as LeetCodeGraphQLResponse;
}

export async function fetchLeetCodeContests(): Promise<Contest[]> {
  let rawList: LeetCodeContestRaw[] = [];

  try {
    const allResp = await queryLeetCode(ALL_CONTESTS_QUERY);
    if (Array.isArray(allResp.data?.allContests)) {
      rawList = allResp.data.allContests;
    }
  } catch {
    // Fall back to lightweight topTwoContests query below
  }

  if (rawList.length === 0) {
    const topResp = await queryLeetCode(TOP_TWO_QUERY);
    if (Array.isArray(topResp.data?.topTwoContests)) {
      rawList = topResp.data.topTwoContests;
    } else if (topResp.errors?.length) {
      throw new Error(topResp.errors[0].message);
    }
  }

  const normalized: Contest[] = [];
  for (const item of rawList) {
    if (item.isVirtual) continue;
    const contest = normalizeContest({
      id: `lc-${item.titleSlug}`,
      platform: 'LeetCode',
      title: item.title,
      startTimeUtc: item.startTime,
      durationSeconds: item.duration,
      url: `https://leetcode.com/contest/${item.titleSlug}`,
    });
    if (contest) {
      normalized.push(contest);
    }
  }

  return filterRelevantWindow(normalized);
}
