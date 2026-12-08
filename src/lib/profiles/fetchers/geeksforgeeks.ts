import { fetchWithTimeout } from '@/lib/contests/helpers';
import { DifficultyBreakdown, PlatformProfileStats } from '../types';

interface GfgProfileApiResponse {
  message?: string;
  data?: {
    name?: string;
    profile_image_url?: string;
    score?: number;
    monthly_score?: number;
    total_problems_solved?: number;
    institute_rank?: string | number;
    pod_solved_longest_streak?: number;
    pod_solved_current_streak?: number;
  };
}

export async function fetchGeeksforGeeksProfile(
  rawHandle: string
): Promise<PlatformProfileStats> {
  const handle = rawHandle.trim();
  const profileUrl = `https://www.geeksforgeeks.org/user/${encodeURIComponent(handle)}/`;
  const nowSec = Math.floor(Date.now() / 1000);

  const [apiRes, htmlRes] = await Promise.all([
    fetchWithTimeout(
      `https://authapi.geeksforgeeks.org/api-get/user-profile-info/?handle=${encodeURIComponent(handle)}`,
      { headers: { Accept: 'application/json' } }
    ),
    fetchWithTimeout(profileUrl, {
      headers: { Accept: 'text/html' },
    }).catch(() => null),
  ]);

  if (!apiRes.ok) {
    throw new Error(`GeeksforGeeks API HTTP ${apiRes.status}`);
  }

  const json = (await apiRes.json()) as GfgProfileApiResponse;
  if (!json.data) {
    throw new Error(json.message || `GeeksforGeeks user "${handle}" not found`);
  }

  let difficulty: DifficultyBreakdown | undefined;
  if (htmlRes && htmlRes.ok) {
    const html = await htmlRes.text();
    const school = html.match(/"school":\s*(\d+)/i)?.[1];
    const basic = html.match(/"basic":\s*(\d+)/i)?.[1];
    const easy = html.match(/"easy":\s*(\d+)/i)?.[1];
    const medium = html.match(/"medium":\s*(\d+)/i)?.[1];
    const hard = html.match(/"hard":\s*(\d+)/i)?.[1];

    if (school || basic || easy || medium || hard) {
      difficulty = {
        easy:
          Number(school ?? 0) + Number(basic ?? 0) + Number(easy ?? 0),
        medium: Number(medium ?? 0),
        hard: Number(hard ?? 0),
      };
    }
  }

  const totalSolved = json.data.total_problems_solved ?? 0;
  const codingScore = json.data.score ?? null;
  const rankLabel = json.data.institute_rank
    ? `Institute Rank #${json.data.institute_rank}`
    : codingScore !== null
      ? `Coding Score ${codingScore}`
      : null;

  return {
    platform: 'GeeksforGeeks',
    handle,
    ok: true,
    profileUrl,
    avatarUrl: json.data.profile_image_url,
    displayName: json.data.name || handle,
    rating: codingScore,
    maxRating: null,
    rankLabel,
    contestsAttended: null,
    totalSolved,
    difficulty,
    topics: [],
    fetchedAt: nowSec,
  };
}
