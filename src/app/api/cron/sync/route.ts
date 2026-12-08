import { NextRequest, NextResponse } from 'next/server';
import { syncAllContests } from '@/lib/contests/aggregator';

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true; // No secret configured locally

  const authHeader = request.headers.get('authorization');
  return authHeader === `Bearer ${secret}`;
}

async function handleSync(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const feed = await syncAllContests();
    return NextResponse.json({
      ok: true,
      totalContests: feed.contests.length,
      cachedAt: feed.cachedAt,
      cacheBackend: feed.cacheBackend,
      platforms: feed.platforms,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sync failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return handleSync(request);
}

export async function POST(request: NextRequest) {
  return handleSync(request);
}
