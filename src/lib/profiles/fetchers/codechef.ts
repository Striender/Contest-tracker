import * as cheerio from 'cheerio';
import { fetchWithTimeout } from '@/lib/contests/helpers';
import { PlatformProfileStats } from '../types';

export async function fetchCodeChefProfile(
  rawHandle: string
): Promise<PlatformProfileStats> {
  const handle = rawHandle.trim();
  const profileUrl = `https://www.codechef.com/users/${encodeURIComponent(handle)}`;
  const nowSec = Math.floor(Date.now() / 1000);

  const res = await fetchWithTimeout(profileUrl, {
    headers: {
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    throw new Error(`CodeChef HTTP ${res.status}`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  const ratingText = $('.rating-number').first().text().trim();
  const parsedRating = Number.parseInt(ratingText.replace(/[^\d]/g, ''), 10);
  const hasProfileHeader = $('.user-profile-container').length > 0 || ratingText.length > 0;

  if (!hasProfileHeader) {
    throw new Error(`CodeChef user "${handle}" not found`);
  }

  const smallText = $('.rating-header small').text();
  const maxMatch = smallText.match(/Highest Rating\s*(\d+)/i);
  const maxRating = maxMatch ? Number.parseInt(maxMatch[1], 10) : null;

  const starText = $('.rating-star').text().trim();
  const starCount = (starText.match(/★/g) ?? []).length;
  const globalRankText = $('.rating-ranks ul li').first().find('strong').text().trim();

  let rankLabel: string | null = null;
  if (starCount > 0) {
    rankLabel = globalRankText ? `${starCount}★ · Global #${globalRankText}` : `${starCount}★`;
  } else if (globalRankText) {
    rankLabel = `Global #${globalRankText}`;
  }

  const solvedSectionText = $('.rating-data-section.problems-solved').text();
  const solvedMatch = solvedSectionText.match(/Total Problems Solved:\s*(\d+)/i);
  const totalSolved = solvedMatch ? Number.parseInt(solvedMatch[1], 10) : 0;

  const displayName = $('header h1.h2-style').first().text().trim() || handle;
  const avatarUrl = $('.user-details-container img.profileImage').attr('src');

  // Count rated contests from rating history script or section if present
  const contestMatches = html.match(/"code"\s*:\s*"[^"]+"/g);
  const contestsAttended = contestMatches ? contestMatches.length : null;

  return {
    platform: 'CodeChef',
    handle,
    ok: true,
    profileUrl,
    avatarUrl,
    displayName,
    rating: Number.isNaN(parsedRating) ? null : parsedRating,
    maxRating,
    rankLabel,
    contestsAttended,
    totalSolved,
    topics: [],
    fetchedAt: nowSec,
  };
}
