import { fetchWithTimeout } from '@/lib/contests/helpers';
import { DifficultyBreakdown, PlatformProfileStats, TopicCount } from '../types';

interface LeetCodeProfileResponse {
  data?: {
    matchedUser?: {
      username: string;
      profile?: {
        realName?: string;
        userAvatar?: string;
        ranking?: number;
      };
      submitStatsGlobal?: {
        acSubmissionNum?: Array<{ difficulty: string; count: number }>;
      };
      tagProblemCounts?: {
        fundamental?: Array<{ tagName: string; problemsSolved: number }>;
        intermediate?: Array<{ tagName: string; problemsSolved: number }>;
        advanced?: Array<{ tagName: string; problemsSolved: number }>;
      };
    } | null;
    userContestRanking?: {
      rating?: number;
      globalRanking?: number;
      attendedContestsCount?: number;
      topPercentage?: number;
    } | null;
  };
  errors?: Array<{ message: string }>;
}

const LEETCODE_PROFILE_QUERY = `
  query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
        ranking
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      tagProblemCounts {
        fundamental {
          tagName
          problemsSolved
        }
        intermediate {
          tagName
          problemsSolved
        }
        advanced {
          tagName
          problemsSolved
        }
      }
    }
    userContestRanking(username: $username) {
      rating
      globalRanking
      attendedContestsCount
      topPercentage
    }
  }
`;

export async function fetchLeetCodeProfile(
  rawHandle: string
): Promise<PlatformProfileStats> {
  const handle = rawHandle.trim();
  const profileUrl = `https://leetcode.com/u/${encodeURIComponent(handle)}/`;
  const nowSec = Math.floor(Date.now() / 1000);

  const res = await fetchWithTimeout('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Referer: 'https://leetcode.com',
      Origin: 'https://leetcode.com',
    },
    body: JSON.stringify({
      query: LEETCODE_PROFILE_QUERY,
      variables: { username: handle },
    }),
  });

  if (!res.ok) {
    throw new Error(`LeetCode GraphQL HTTP ${res.status}`);
  }

  const json = (await res.json()) as LeetCodeProfileResponse;
  const user = json.data?.matchedUser;
  if (!user) {
    throw new Error(json.errors?.[0]?.message || `LeetCode user "${handle}" not found`);
  }

  const acNums = user.submitStatsGlobal?.acSubmissionNum ?? [];
  const findCount = (diff: string) =>
    acNums.find((item) => item.difficulty === diff)?.count ?? 0;

  const difficulty: DifficultyBreakdown = {
    easy: findCount('Easy'),
    medium: findCount('Medium'),
    hard: findCount('Hard'),
  };
  const totalSolved =
    findCount('All') || difficulty.easy + difficulty.medium + difficulty.hard;

  const tagMap = new Map<string, number>();
  const allTags = [
    ...(user.tagProblemCounts?.fundamental ?? []),
    ...(user.tagProblemCounts?.intermediate ?? []),
    ...(user.tagProblemCounts?.advanced ?? []),
  ];
  for (const tag of allTags) {
    if (tag.problemsSolved > 0) {
      tagMap.set(tag.tagName, (tagMap.get(tag.tagName) ?? 0) + tag.problemsSolved);
    }
  }

  const topics: TopicCount[] = Array.from(tagMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([topic, count]) => ({ topic, count }));

  const contest = json.data?.userContestRanking;
  const rating =
    typeof contest?.rating === 'number' ? Math.round(contest.rating) : null;

  let rankLabel: string | null = null;
  if (typeof contest?.topPercentage === 'number') {
    rankLabel = `Top ${contest.topPercentage.toFixed(1)}%`;
  } else if (typeof user.profile?.ranking === 'number' && user.profile.ranking > 0) {
    rankLabel = `Rank #${user.profile.ranking.toLocaleString('en-US')}`;
  }

  return {
    platform: 'LeetCode',
    handle: user.username,
    ok: true,
    profileUrl,
    avatarUrl: user.profile?.userAvatar,
    displayName: user.profile?.realName || user.username,
    rating,
    maxRating: null,
    rankLabel,
    contestsAttended: contest?.attendedContestsCount ?? null,
    totalSolved,
    difficulty,
    topics,
    fetchedAt: nowSec,
  };
}
