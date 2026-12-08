import { readCachedFeed, writeCachedFeed } from './cache';
import { PLATFORM_FETCHERS } from './fetchers';
import { filterRelevantWindow } from './helpers';
import { buildSeedFeed } from './seed';
import {
  ALL_PLATFORMS,
  Contest,
  ContestFeedPayload,
  Platform,
  PlatformSyncStatus,
} from './types';

export const CACHE_TTL_SECONDS = 15 * 60; // 15 minutes
const MIN_MANUAL_REFRESH_INTERVAL_SECONDS = 30;

let inFlightSync: Promise<ContestFeedPayload> | null = null;

interface PlatformFetchOutcome {
  platform: Platform;
  contests: Contest[];
  status: PlatformSyncStatus;
}

async function fetchPlatformSafely(
  platform: Platform
): Promise<PlatformFetchOutcome> {
  const startedAt = Date.now();
  const fetcher = PLATFORM_FETCHERS[platform];

  try {
    const contests = await fetcher();
    const nowSec = Math.floor(Date.now() / 1000);
    return {
      platform,
      contests,
      status: {
        platform,
        ok: true,
        count: contests.length,
        fetchedAt: nowSec,
        latencyMs: Date.now() - startedAt,
        source: 'live',
      },
    };
  } catch (err) {
    const nowSec = Math.floor(Date.now() / 1000);
    const message = err instanceof Error ? err.message : 'Unknown fetch error';
    return {
      platform,
      contests: [],
      status: {
        platform,
        ok: false,
        count: 0,
        fetchedAt: nowSec,
        latencyMs: Date.now() - startedAt,
        error: message,
        source: 'live',
      },
    };
  }
}

export async function syncAllContests(): Promise<ContestFeedPayload> {
  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    const previous = await readCachedFeed();
    const outcomes = await Promise.all(
      ALL_PLATFORMS.map((platform) => fetchPlatformSafely(platform))
    );

    const nowSec = Math.floor(Date.now() / 1000);
    const mergedContests: Contest[] = [];
    const platformStatuses: PlatformSyncStatus[] = [];

    let anyLiveSuccess = false;

    for (const outcome of outcomes) {
      if (outcome.status.ok) {
        anyLiveSuccess = true;
        mergedContests.push(...outcome.contests);
        platformStatuses.push(outcome.status);
      } else {
        // Preserve previous cached contests for this platform if available
        const prevPlatformContests =
          previous?.contests.filter((c) => c.platform === outcome.platform) ?? [];

        if (prevPlatformContests.length > 0 && previous?.cacheBackend !== 'seed') {
          mergedContests.push(...prevPlatformContests);
          platformStatuses.push({
            ...outcome.status,
            count: prevPlatformContests.length,
            source: 'cache',
          });
        } else {
          platformStatuses.push(outcome.status);
        }
      }
    }

    // If all upstream platforms failed AND we had no real cache, return seed payload
    if (!anyLiveSuccess && mergedContests.length === 0) {
      const seed = buildSeedFeed(nowSec);
      const mergedStatuses = seed.platforms.map((seedStatus) => {
        const liveAttempt = outcomes.find(
          (o) => o.platform === seedStatus.platform
        );
        return {
          ...seedStatus,
          error: liveAttempt?.status.error ?? seedStatus.error,
          latencyMs: liveAttempt?.status.latencyMs ?? 0,
        };
      });
      return {
        ...seed,
        platforms: mergedStatuses,
      };
    }

    // Deduplicate by contest ID and sort chronologically
    const dedupedMap = new Map<string, Contest>();
    for (const contest of filterRelevantWindow(mergedContests, nowSec)) {
      dedupedMap.set(contest.id, contest);
    }

    const sortedContests = Array.from(dedupedMap.values()).sort(
      (a, b) => a.startTimeUtc - b.startTimeUtc
    );

    const payload: ContestFeedPayload = {
      contests: sortedContests,
      platforms: platformStatuses,
      cachedAt: nowSec,
      nextSuggestedSyncAt: nowSec + CACHE_TTL_SECONDS,
      cacheBackend: 'memory',
    };

    return writeCachedFeed(payload);
  })();

  try {
    return await inFlightSync;
  } finally {
    inFlightSync = null;
  }
}

export async function getContestFeed(options?: {
  forceRefresh?: boolean;
}): Promise<ContestFeedPayload> {
  const nowSec = Math.floor(Date.now() / 1000);
  const cached = await readCachedFeed();

  if (options?.forceRefresh) {
    // Throttle manual refreshes slightly to prevent upstream abuse
    if (
      cached &&
      cached.cacheBackend !== 'seed' &&
      nowSec - cached.cachedAt < MIN_MANUAL_REFRESH_INTERVAL_SECONDS
    ) {
      return cached;
    }
    return syncAllContests();
  }

  if (cached) {
    const isStale = nowSec >= cached.nextSuggestedSyncAt;
    if (isStale) {
      // Stale-while-revalidate: trigger background refresh and return cached immediately
      void syncAllContests().catch(() => undefined);
    }
    return cached;
  }

  // Cold start: perform initial sync
  return syncAllContests();
}
