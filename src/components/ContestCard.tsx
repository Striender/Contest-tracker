'use client';

import { useState } from 'react';
import {
  Bookmark,
  CalendarPlus,
  Check,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  Radio,
  Trash2,
} from 'lucide-react';
import {
  buildGoogleCalendarUrl,
  downloadContestIcs,
  formatCountdown,
  formatDuration,
  formatLocalDateTime,
  formatUtcDateTime,
} from '@/lib/contests/calendar';
import { getContestStatus } from '@/lib/contests/helpers';
import { getPlatformMeta } from '@/lib/contests/platforms';
import { Contest } from '@/lib/contests/types';

interface ContestCardProps {
  contest: Contest;
  nowSec: number;
  timeZone: string | null;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  googleConnected?: boolean;
  onDeleteCustom?: (id: string) => void;
}

export function ContestCard({
  contest,
  nowSec,
  timeZone,
  isBookmarked,
  onToggleBookmark,
  googleConnected = false,
  onDeleteCustom,
}: ContestCardProps) {
  const [pushStatus, setPushStatus] = useState<'idle' | 'loading' | 'added'>(
    'idle'
  );
  const status = getContestStatus(contest, nowSec);
  const meta = getPlatformMeta(contest.platform);
  const googleCalUrl = buildGoogleCalendarUrl(contest);

  const handleDirectGoogleAdd = async () => {
    if (pushStatus !== 'idle') return;
    setPushStatus('loading');
    try {
      const res = await fetch('/api/calendar/google/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contests: [contest] }),
      });
      if (res.ok) {
        setPushStatus('added');
        return;
      }
    } catch {
      // Reset to idle on error
    }
    setPushStatus('idle');
  };

  const isLive = status === 'live';
  const isUpcoming = status === 'upcoming';
  const isPast = status === 'past';

  const startLabel = timeZone
    ? formatLocalDateTime(contest.startTimeUtc, timeZone)
    : formatUtcDateTime(contest.startTimeUtc);

  const endLabel = timeZone
    ? formatLocalDateTime(contest.endTimeUtc, timeZone)
    : formatUtcDateTime(contest.endTimeUtc);

  const utcLabel = formatUtcDateTime(contest.startTimeUtc);

  return (
    <article
      className={`group relative flex flex-col justify-between gap-4 rounded-2xl border p-5 transition-all duration-200 ${
        isLive
          ? 'border-emerald-500/45 bg-emerald-50/60 shadow-[0_0_24px_-10px_rgba(16,185,129,0.28)] dark:bg-emerald-950/20'
          : isPast
            ? 'border-zinc-200 bg-white/75 opacity-75 hover:opacity-100 dark:border-zinc-800/70 dark:bg-[#18181b]/70'
            : `border-zinc-200 bg-white shadow-xs ${meta.accentBorderClass} hover:shadow-md dark:border-zinc-800/90 dark:bg-[#18181b]`
      }`}
    >
      <div className="flex flex-col gap-3">
        {/* Top Row: Platform + Status/Countdown + Bookmark */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
              {contest.platform}
            </span>

            {isLive && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <Radio className="h-3 w-3 animate-pulse" />
                LIVE · Ends in {formatCountdown(contest.endTimeUtc, nowSec)}
              </span>
            )}

            {isUpcoming && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-700 dark:text-amber-300">
                Starts in {formatCountdown(contest.startTimeUtc, nowSec)}
              </span>
            )}

            {isPast && (
              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-400">
                Ended
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {contest.isCustom && onDeleteCustom && (
              <button
                type="button"
                onClick={() => onDeleteCustom(contest.id)}
                aria-label="Delete custom contest"
                title="Delete custom contest"
                className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-500 transition-colors hover:border-red-300 hover:text-red-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-500/40 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleBookmark(contest.id)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark contest'}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark contest'}
              className={`rounded-lg border p-1.5 transition-colors ${
                isBookmarked
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        </div>

        {/* Title */}
        <a
          href={contest.url}
          target="_blank"
          rel="noopener noreferrer"
          className="line-clamp-2 text-base font-semibold leading-snug text-zinc-900 transition-colors hover:text-amber-600 hover:underline dark:text-zinc-100 dark:hover:text-amber-300"
        >
          {contest.title}
        </a>

        {/* Schedule & Duration */}
        <div className="flex flex-col gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              {startLabel}
            </span>
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300">
              {formatDuration(contest.durationSeconds)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-zinc-500">
            <span>Ends: {endLabel}</span>
            {timeZone && <span>· {utcLabel}</span>}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800/80">
        <div className="flex flex-wrap items-center gap-2">
          {googleConnected ? (
            <button
              type="button"
              onClick={handleDirectGoogleAdd}
              disabled={pushStatus !== 'idle'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                pushStatus === 'added'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/12 text-amber-700 hover:bg-amber-500/20 dark:text-amber-200'
              }`}
            >
              {pushStatus === 'loading' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : pushStatus === 'added' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <CalendarPlus className="h-3.5 w-3.5" />
              )}
              {pushStatus === 'added' ? 'Added' : 'Add to Google'}
            </button>
          ) : (
            <a
              href={googleCalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-800 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:border-amber-500/40 dark:hover:text-amber-200"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-amber-500" />
              Google Cal
            </a>
          )}

          <button
            type="button"
            onClick={() => downloadContestIcs(contest)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Download className="h-3.5 w-3.5 text-zinc-400" />
            .ics
          </button>
        </div>

        <a
          href={contest.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-600 transition-colors hover:bg-amber-500/10 dark:text-amber-400"
        >
          Compete
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}
