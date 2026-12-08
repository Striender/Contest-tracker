'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { PLATFORM_META } from '@/lib/contests/platforms';
import {
  sanitizeExternalUrl,
  ShareCardConfig,
} from '@/lib/profiles/shareCard';
import { AggregatedProfilesResponse } from '@/lib/profiles/types';
import { PlatformLogo } from './PlatformLogo';

interface ProfileShareCardProps {
  config: ShareCardConfig;
  data: AggregatedProfilesResponse | null;
}

export function ProfileShareCard({ config, data }: ProfileShareCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const okProfiles = data?.profiles.filter((p) => p.ok) ?? [];
  const summary = data?.summary;

  const autoAvatar = okProfiles.find((p) => p.avatarUrl)?.avatarUrl;
  const resolvedAvatar = !imgFailed
    ? sanitizeExternalUrl(config.avatarUrl) || autoAvatar
    : undefined;

  const effectiveUsername =
    config.username.trim() || okProfiles[0]?.handle || 'coder';
  const effectiveDisplayName =
    config.displayName?.trim() ||
    okProfiles.find((p) => p.displayName)?.displayName ||
    effectiveUsername;

  const initials = effectiveDisplayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'C';

  const highestRating = summary?.highestRating ?? null;
  const linkedinHref = sanitizeExternalUrl(config.linkedinUrl);

  const hasOtherSection = Boolean(
    config.otherTitle?.trim() || config.otherContent?.trim()
  );

  // Build "You can find me" links from live profiles (or raw handles fallback)
  const codingLinks =
    okProfiles.length > 0
      ? okProfiles.map((p) => ({
          platform: p.platform,
          handle: p.handle,
          url: p.profileUrl,
        }))
      : Object.entries(config.handles)
          .filter(([, h]) => Boolean(h?.trim()))
          .map(([platform, handle]) => {
            const p = platform as keyof typeof PLATFORM_META;
            const encoded = encodeURIComponent(handle!.trim());
            const urlMap: Record<keyof typeof PLATFORM_META, string> = {
              Codeforces: `https://codeforces.com/profile/${encoded}`,
              LeetCode: `https://leetcode.com/u/${encoded}/`,
              CodeChef: `https://www.codechef.com/users/${encoded}`,
              AtCoder: `https://atcoder.jp/users/${encoded}`,
              GeeksforGeeks: `https://www.geeksforgeeks.org/user/${encoded}/`,
              HackerRank: `https://www.hackerrank.com/profile/${encoded}`,
            };
            return {
              platform: p,
              handle: handle!.trim(),
              url: urlMap[p],
            };
          });

  return (
    <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-[#161619] sm:p-8">
      {/* Subtle Amber Glow Accent */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl" />

      {/* Identity Header */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div className="flex items-center gap-4">
          {resolvedAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolvedAvatar}
              alt={effectiveUsername}
              onError={() => setImgFailed(true)}
              className="h-16 w-16 rounded-2xl border border-zinc-200 object-cover shadow-sm dark:border-zinc-700"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-xl font-extrabold text-zinc-950 shadow-sm">
              {initials}
            </div>
          )}

          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              {effectiveDisplayName}
            </h2>
            <p className="font-mono text-sm font-medium text-amber-600 dark:text-amber-400">
              @{effectiveUsername}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          CodePulse Card
        </span>
      </div>

      {config.aboutMe?.trim() && (
        <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {config.aboutMe.trim()}
        </p>
      )}

      {/* Core Metrics Row: Questions Solved · Active Days · Highest Rating */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/70">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Questions Solved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            {(summary?.totalSolved ?? 0).toLocaleString('en-US')}
          </p>
          <span className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Across {codingLinks.length} platform{codingLinks.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/70">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Active Days</span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            {(summary?.totalActiveDays ?? 0).toLocaleString('en-US')}
          </p>
          <span className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Unique coding days
          </span>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-amber-800 dark:text-amber-300">
            <span>Highest Rating</span>
            {highestRating ? (
              <PlatformLogo platform={highestRating.platform} size={20} />
            ) : (
              <Trophy className="h-4 w-4 text-amber-500" />
            )}
          </div>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-amber-700 dark:text-amber-300">
            {highestRating ? highestRating.rating.toLocaleString('en-US') : '—'}
          </p>
          <span className="mt-1 truncate text-[11px] font-medium text-amber-800/80 dark:text-amber-200/80">
            {highestRating
              ? `${highestRating.platform}${highestRating.rankLabel ? ` · ${highestRating.rankLabel}` : ''}`
              : 'No rated platform yet'}
          </span>
        </div>
      </div>

      {/* You Can Find Me Section (Clickable Icons Row) */}
      {(codingLinks.length > 0 || linkedinHref) && (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <h3 className="text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
            You can find me on ...
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {codingLinks.map((item) => (
              <a
                key={item.platform}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`${item.platform} (@${item.handle})`}
                aria-label={`${item.platform} profile`}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-transparent transition-transform hover:scale-110 hover:border-zinc-200 hover:bg-white dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
              >
                <PlatformLogo platform={item.platform} size={26} />
              </a>
            ))}

            {linkedinHref && (
              <a
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                title="LinkedIn Profile"
                aria-label="LinkedIn profile"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-transparent transition-transform hover:scale-110 hover:border-zinc-200 hover:bg-white dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
              >
                <PlatformLogo platform="LinkedIn" size={26} />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Conditional Other Section (Shown ONLY if something is provided) */}
      {hasOtherSection && (
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          {config.otherTitle?.trim() && (
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              {config.otherTitle.trim()}
            </h3>
          )}
          {config.otherContent?.trim() && (
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {config.otherContent.trim()}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
