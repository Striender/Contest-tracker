import { NextRequest, NextResponse } from 'next/server';
import { getContestFeed } from '@/lib/contests/aggregator';
import { getContestStatus } from '@/lib/contests/helpers';
import { ALL_PLATFORMS, ContestStatus, Platform } from '@/lib/contests/types';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get('refresh') === '1';
  const platformParam = searchParams.get('platform');
  const statusParam = searchParams.get('status') as ContestStatus | null;

  try {
    const feed = await getContestFeed({ forceRefresh });
    const nowSec = Math.floor(Date.now() / 1000);

    let filtered = feed.contests;

    if (platformParam && ALL_PLATFORMS.includes(platformParam as Platform)) {
      filtered = filtered.filter((c) => c.platform === platformParam);
    }

    if (
      statusParam === 'live' ||
      statusParam === 'upcoming' ||
      statusParam === 'past'
    ) {
      filtered = filtered.filter(
        (c) => getContestStatus(c, nowSec) === statusParam
      );
    }

    return NextResponse.json(
      {
        ...feed,
        contests: filtered,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load contests';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
