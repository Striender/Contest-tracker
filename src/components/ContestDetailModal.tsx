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
  X,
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

interface ContestDetailModalProps {
  contest: Contest | null;
  onClose: () => void;
  nowSec: number;
  timeZone: string | null;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  googleConnected: boolean;
}

export function ContestDetailModal({
  contest,
  onClose,
  nowSec,
  timeZone,
  isBookmarked,
  onToggleBookmark,
  googleConnected,
}: ContestDetailModalProps) {
  const [pushStatus, setPushStatus] = useState<'idle' | 'loading' | 'added'>(
    'idle'
  );

  if (!contest) return null;

  const meta = getPlatformMeta(contest.platform);
  const status = getContestStatus(contest, nowSec);
  const googleCalUrl = buildGoogleCalendarUrl(contest);
  const startLabel = timeZone
    ? formatLocalDateTime(contest.startTimeUtc, timeZone)
    : formatUtcDateTime(contest.startTimeUtc);
  const endLabel = timeZone
    ? formatLocalDateTime(contest.endTimeUtc, timeZone)
    : formatUtcDateTime(contest.endTimeUtc);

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
      // Ignore error and reset
    }
    setPushStatus('idle');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
              {contest.platform}
            </span>
            {status === 'live' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <Radio className="h-3 w-3 animate-pulse" />
                LIVE · Ends in {formatCountdown(contest.endTimeUtc, nowSec)}
              </span>
            )}
            {status === 'upcoming' && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-700 dark:text-amber-300">
                Starts in {formatCountdown(contest.startTimeUtc, nowSec)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleBookmark(contest.id)}
              aria-label="Toggle bookmark"
              className={`rounded-lg border p-1.5 ${
                isBookmarked
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  : 'border-zinc-200 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h3 className="mt-4 text-lg font-bold text-zinc-900 dark:text-white">
          {contest.title}
        </h3>

        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Start Time</span>
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {startLabel}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">End Time</span>
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {endLabel}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Duration</span>
            <span className="inline-flex items-center gap-1 font-mono font-medium text-zinc-900 dark:text-zinc-100">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              {formatDuration(contest.durationSeconds)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">UTC Reference</span>
            <span className="font-mono text-zinc-600 dark:text-zinc-300">
              {formatUtcDateTime(contest.startTimeUtc)}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {googleConnected ? (
              <button
                type="button"
                onClick={handleDirectGoogleAdd}
                disabled={pushStatus !== 'idle'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
              >
                {pushStatus === 'loading' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : pushStatus === 'added' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <CalendarPlus className="h-3.5 w-3.5" />
                )}
                {pushStatus === 'added' ? 'Added to Google' : 'Add to Google'}
              </button>
            ) : (
              <a
                href={googleCalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Google Calendar
              </a>
            )}

            <button
              type="button"
              onClick={() => downloadContestIcs(contest)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5" />
              .ics File
            </button>
          </div>

          <a
            href={contest.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            Open Contest
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
