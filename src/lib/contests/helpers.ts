import { Contest, ContestPlatform, ContestStatus } from './types';

const DEFAULT_TIMEOUT_MS = 9000;
const PAST_WINDOW_SECONDS = 14 * 24 * 60 * 60; // Keep last 14 days of past contests

export const BROWSER_USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has('User-Agent')) {
    headers.set('User-Agent', BROWSER_USER_AGENT);
  }
  return fetch(url, {
    ...init,
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });
}

/**
 * Parses an ISO-like date string to Unix epoch seconds.
 * If the string has no timezone offset or Z suffix, applies defaultOffset (e.g. '+05:30' or '+09:00').
 */
export function parseTimestampToEpochSeconds(
  raw: string | number | null | undefined,
  defaultOffset = 'Z'
): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    // Handle milliseconds vs seconds
    return raw > 1e12 ? Math.floor(raw / 1000) : Math.floor(raw);
  }

  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  // Normalize "YYYY-MM-DD HH:MM:SS+0900" -> "YYYY-MM-DDTHH:MM:SS+09:00"
  let normalized = trimmed.replace(' ', 'T');
  normalized = normalized.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');

  const hasTz = /([zZ]|[+-]\d{2}:\d{2})$/.test(normalized);
  const isoCandidate = hasTz ? normalized : `${normalized}${defaultOffset}`;

  const ms = Date.parse(isoCandidate);
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 1000);
}

/**
 * Parses "HH:MM" or "D:HH:MM" duration strings into seconds.
 */
export function parseDurationStringToSeconds(raw: string): number {
  const parts = raw
    .trim()
    .split(':')
    .map((n) => Number.parseInt(n, 10));
  if (parts.some(Number.isNaN)) return 0;

  if (parts.length === 2) {
    const [hours, minutes] = parts;
    return hours * 3600 + minutes * 60;
  }
  if (parts.length === 3) {
    const [days, hours, minutes] = parts;
    return days * 86400 + hours * 3600 + minutes * 60;
  }
  return 0;
}

export function normalizeContest(input: {
  id: string;
  platform: ContestPlatform;
  title: string;
  startTimeUtc: number;
  durationSeconds: number;
  url: string;
  phase?: string;
}): Contest | null {
  if (
    !input.id ||
    !input.title ||
    !Number.isFinite(input.startTimeUtc) ||
    input.startTimeUtc <= 0 ||
    !Number.isFinite(input.durationSeconds) ||
    input.durationSeconds <= 0 ||
    !input.url
  ) {
    return null;
  }

  const start = Math.floor(input.startTimeUtc);
  const duration = Math.floor(input.durationSeconds);

  return {
    id: input.id,
    platform: input.platform,
    title: input.title.replace(/\s+/g, ' ').trim(),
    startTimeUtc: start,
    durationSeconds: duration,
    endTimeUtc: start + duration,
    url: input.url,
    phase: input.phase,
  };
}

export function filterRelevantWindow(
  contests: Contest[],
  nowSec = Math.floor(Date.now() / 1000)
): Contest[] {
  const minStart = nowSec - PAST_WINDOW_SECONDS;
  return contests.filter(
    (c) => c.endTimeUtc >= minStart || c.startTimeUtc >= minStart
  );
}

export function getContestStatus(
  contest: Pick<Contest, 'startTimeUtc' | 'endTimeUtc'>,
  nowSec = Math.floor(Date.now() / 1000)
): ContestStatus {
  if (nowSec >= contest.startTimeUtc && nowSec < contest.endTimeUtc) {
    return 'live';
  }
  if (nowSec < contest.startTimeUtc) {
    return 'upcoming';
  }
  return 'past';
}
