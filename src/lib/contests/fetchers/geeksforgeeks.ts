import * as cheerio from 'cheerio';
import {
  fetchWithTimeout,
  filterRelevantWindow,
  normalizeContest,
  parseTimestampToEpochSeconds,
} from '../helpers';
import { Contest } from '../types';

interface GfgEventRaw {
  slug?: string;
  name?: string;
  start_time?: string;
  end_time?: string;
}

interface GfgApiResponse {
  results?: {
    upcoming?: GfgEventRaw[];
    past?: GfgEventRaw[];
  };
}

function mapGfgEvent(item: GfgEventRaw): Contest | null {
  if (!item.slug || !item.name) return null;

  const startTimeUtc = parseTimestampToEpochSeconds(item.start_time, '+05:30');
  const endTimeUtc = parseTimestampToEpochSeconds(item.end_time, '+05:30');
  if (!startTimeUtc) return null;

  const durationSeconds =
    endTimeUtc && endTimeUtc > startTimeUtc ? endTimeUtc - startTimeUtc : 5400; // Default 90m if missing

  return normalizeContest({
    id: `gfg-${item.slug}`,
    platform: 'GeeksforGeeks',
    title: item.name,
    startTimeUtc,
    durationSeconds,
    url: `https://practice.geeksforgeeks.org/contest/${item.slug}`,
  });
}

async function fetchFromGfgApi(): Promise<Contest[]> {
  const res = await fetchWithTimeout(
    'https://practiceapi.geeksforgeeks.org/api/vr/events/?page_number=1&sub_type=all&type=contest',
    {
      headers: {
        Accept: 'application/json',
        Referer: 'https://www.geeksforgeeks.org/',
      },
    }
  );

  if (!res.ok) {
    throw new Error(`GeeksforGeeks API HTTP ${res.status}`);
  }

  const data = (await res.json()) as GfgApiResponse;
  const raw = [
    ...(data.results?.upcoming ?? []),
    ...(data.results?.past ?? []).slice(0, 10),
  ];

  const contests: Contest[] = [];
  for (const item of raw) {
    const mapped = mapGfgEvent(item);
    if (mapped) contests.push(mapped);
  }
  return contests;
}

async function fetchFromGfgHtml(): Promise<Contest[]> {
  const res = await fetchWithTimeout(
    'https://www.geeksforgeeks.org/events/rec/gfg-weekly-coding-contest',
    { headers: { Accept: 'text/html' } }
  );
  if (!res.ok) {
    throw new Error(`GeeksforGeeks HTML HTTP ${res.status}`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  const nextDataRaw = $('#__NEXT_DATA__').text();
  if (!nextDataRaw) return [];

  const parsed = JSON.parse(nextDataRaw) as {
    props?: { pageProps?: { events?: GfgEventRaw[]; upcomingEvents?: GfgEventRaw[] } };
  };
  const candidates = [
    ...(parsed.props?.pageProps?.upcomingEvents ?? []),
    ...(parsed.props?.pageProps?.events ?? []),
  ];

  const contests: Contest[] = [];
  for (const item of candidates) {
    const mapped = mapGfgEvent(item);
    if (mapped) contests.push(mapped);
  }
  return contests;
}

export async function fetchGeeksforGeeksContests(): Promise<Contest[]> {
  let contests: Contest[] = [];
  try {
    contests = await fetchFromGfgApi();
  } catch {
    contests = await fetchFromGfgHtml();
  }

  if (contests.length === 0) {
    try {
      contests = await fetchFromGfgHtml();
    } catch {
      // Let caller handle empty/error
    }
  }

  return filterRelevantWindow(contests);
}
