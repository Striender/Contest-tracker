import * as cheerio from 'cheerio';
import {
  fetchWithTimeout,
  filterRelevantWindow,
  normalizeContest,
  parseDurationStringToSeconds,
  parseTimestampToEpochSeconds,
} from '../helpers';
import { Contest } from '../types';

function parseAtCoderTable(
  $: cheerio.CheerioAPI,
  selector: string,
  limit?: number
): Contest[] {
  const results: Contest[] = [];
  const rows = $(`${selector} tbody tr`);

  rows.each((idx, row) => {
    if (limit !== undefined && idx >= limit) return;

    const cells = $(row).find('td');
    if (cells.length < 3) return;

    const rawTime = $(cells[0]).find('time').text().trim() || $(cells[0]).text().trim();
    const link = $(cells[1]).find('a').first();
    const href = link.attr('href')?.trim() ?? '';
    const title = link.text().trim();
    const rawDuration = $(cells[2]).text().trim();

    if (!href || !title) return;

    const startTimeUtc = parseTimestampToEpochSeconds(rawTime, '+09:00');
    const durationSeconds = parseDurationStringToSeconds(rawDuration);
    if (!startTimeUtc || !durationSeconds) return;

    const slug = href.split('/').filter(Boolean).pop() ?? href;
    const contest = normalizeContest({
      id: `ac-${slug}`,
      platform: 'AtCoder',
      title,
      startTimeUtc,
      durationSeconds,
      url: href.startsWith('http') ? href : `https://atcoder.jp${href}`,
    });

    if (contest) {
      results.push(contest);
    }
  });

  return results;
}

export async function fetchAtCoderContests(): Promise<Contest[]> {
  const res = await fetchWithTimeout('https://atcoder.jp/contests/?lang=en', {
    headers: {
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    throw new Error(`AtCoder HTTP ${res.status}`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  const live = parseAtCoderTable($, '#contest-table-action');
  const upcoming = parseAtCoderTable($, '#contest-table-upcoming');
  const recent = parseAtCoderTable($, '#contest-table-recent', 12);

  const deduped = new Map<string, Contest>();
  for (const contest of [...live, ...upcoming, ...recent]) {
    deduped.set(contest.id, contest);
  }

  return filterRelevantWindow(Array.from(deduped.values()));
}
