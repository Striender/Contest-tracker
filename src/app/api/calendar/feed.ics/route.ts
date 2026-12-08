import { NextRequest, NextResponse } from 'next/server';
import { getContestFeed } from '@/lib/contests/aggregator';
import { buildMultiContestIcsContent } from '@/lib/contests/calendar';
import { getContestStatus } from '@/lib/contests/helpers';
import { ALL_PLATFORMS, Platform } from '@/lib/contests/types';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const platformsParam = searchParams.get('platforms');
  const idsParam = searchParams.get('ids');
  const includePast = searchParams.get('includePast') === '1';

  const feed = await getContestFeed();
  const nowSec = Math.floor(Date.now() / 1000);

  let contests = feed.contests;

  if (!includePast) {
    contests = contests.filter((c) => getContestStatus(c, nowSec) !== 'past');
  }

  if (platformsParam) {
    const requested = new Set<string>(
      platformsParam
        .split(',')
        .map((p) => p.trim())
        .filter((p): p is Platform => ALL_PLATFORMS.includes(p as Platform))
    );
    if (requested.size > 0) {
      contests = contests.filter((c) => requested.has(c.platform));
    }
  }

  if (idsParam) {
    const idSet = new Set(
      idsParam
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
    );
    if (idSet.size > 0) {
      contests = contests.filter((c) => idSet.has(c.id));
    }
  }

  const icsBody = buildMultiContestIcsContent(contests, 'CP & DSA Contests');

  return new NextResponse(icsBody, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="cp-contests.ics"',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
