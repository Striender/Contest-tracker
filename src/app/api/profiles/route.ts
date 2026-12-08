import { NextRequest, NextResponse } from 'next/server';
import { ALL_PLATFORMS, Platform } from '@/lib/contests/types';
import { fetchAllProfiles } from '@/lib/profiles/aggregator';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      handles?: Partial<Record<string, string>>;
    };

    const sanitizedHandles: Partial<Record<Platform, string>> = {};
    if (body?.handles && typeof body.handles === 'object') {
      for (const platform of ALL_PLATFORMS) {
        const val = body.handles[platform];
        if (typeof val === 'string' && val.trim().length > 0) {
          sanitizedHandles[platform] = val.trim().slice(0, 64);
        }
      }
    }

    const result = await fetchAllProfiles(sanitizedHandles);
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to fetch profiles';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
