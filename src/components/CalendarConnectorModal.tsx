'use client';

import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Unplug,
  X,
} from 'lucide-react';
import { downloadContestsBundleIcs } from '@/lib/contests/calendar';
import { getContestStatus } from '@/lib/contests/helpers';
import { PLATFORM_META } from '@/lib/contests/platforms';
import { ALL_PLATFORMS, Contest, Platform } from '@/lib/contests/types';

interface CalendarConnectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  contests: Contest[];
  bookmarkedIds: string[];
  nowSec: number;
  googleStatus: { configured: boolean; connected: boolean };
  onGoogleDisconnected: () => void;
}

export function CalendarConnectorModal({
  isOpen,
  onClose,
  contests,
  bookmarkedIds,
  nowSec,
  googleStatus,
  onGoogleDisconnected,
}: CalendarConnectorModalProps) {
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([
    ...ALL_PLATFORMS,
  ]);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pushState, setPushState] = useState<{
    loading: boolean;
    message?: string;
    error?: string;
  }>({ loading: false });

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const matchingContests = useMemo(() => {
    const bookmarkSet = new Set(bookmarkedIds);
    const platformSet = new Set<string>(selectedPlatforms);
    return contests.filter((c) => {
      if (getContestStatus(c, nowSec) === 'past') return false;
      if (!platformSet.has(c.platform)) return false;
      if (bookmarkedOnly && !bookmarkSet.has(c.id)) return false;
      return true;
    });
  }, [contests, bookmarkedIds, selectedPlatforms, bookmarkedOnly, nowSec]);

  const feedUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedPlatforms.length > 0 && selectedPlatforms.length < ALL_PLATFORMS.length) {
      params.set('platforms', selectedPlatforms.join(','));
    }
    if (bookmarkedOnly && bookmarkedIds.length > 0) {
      params.set('ids', bookmarkedIds.join(','));
    }
    const qs = params.toString();
    return `${origin}/api/calendar/feed.ics${qs ? `?${qs}` : ''}`;
  }, [origin, selectedPlatforms, bookmarkedOnly, bookmarkedIds]);

  if (!isOpen) return null;

  const webcalUrl = feedUrl.replace(/^https?:\/\//, 'webcal://');
  const googleSubscribeUrl = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`;

  const togglePlatform = (platform: Platform) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform]
    );
  };

  const handleCopyFeed = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePushToGoogle = async () => {
    if (matchingContests.length === 0) return;
    setPushState({ loading: true });
    try {
      const res = await fetch('/api/calendar/google/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contests: matchingContests }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        added?: number;
        total?: number;
        error?: string;
        errors?: string[];
      };
      if (!res.ok) {
        setPushState({
          loading: false,
          error: json.error || 'Failed to add events to Google Calendar',
        });
        return;
      }
      setPushState({
        loading: false,
        message: `Added ${json.added ?? 0} of ${json.total ?? matchingContests.length} contests directly to your Google Calendar.`,
      });
    } catch {
      setPushState({
        loading: false,
        error: 'Network error while pushing events to Google Calendar',
      });
    }
  };

  const handleDisconnectGoogle = async () => {
    await fetch('/api/calendar/google/disconnect', { method: 'POST' });
    onGoogleDisconnected();
    setPushState({ loading: false });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Calendar Connector"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300">
              <CalendarPlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                Calendar Connector
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Sync contest schedules directly to Google Calendar, Apple Calendar, or Outlook
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-6">
          {/* Scope Selector */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                1. Choose which contests to include ({matchingContests.length} active/upcoming)
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={bookmarkedOnly}
                  onChange={(e) => setBookmarkedOnly(e.target.checked)}
                  className="rounded border-zinc-300 bg-white text-amber-500 dark:border-zinc-700 dark:bg-zinc-900"
                />
                Bookmarked only ({bookmarkedIds.length})
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ALL_PLATFORMS.map((platform) => {
                const active = selectedPlatforms.includes(platform);
                const meta = PLATFORM_META[platform];
                return (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => togglePlatform(platform)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? meta.badgeClass
                        : 'border-zinc-200 bg-white text-zinc-400 hover:text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500 dark:hover:text-zinc-300'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                    {platform}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Option A: Live Calendar Feed Subscription */}
          <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Live Auto-Updating Calendar Feed (.ics / WebCal)
                </h3>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Zero Auth
              </span>
            </div>

            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Subscribe once and your calendar automatically stays synced with new contests every 15 minutes.
            </p>

            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={feedUrl}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-xs text-zinc-700 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
              />
              <button
                type="button"
                onClick={handleCopyFeed}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy URL
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={googleSubscribeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Subscribe in Google Calendar
                <ExternalLink className="h-3 w-3" />
              </a>

              <a
                href={webcalUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                Apple / Outlook (webcal://)
              </a>

              <button
                type="button"
                disabled={matchingContests.length === 0}
                onClick={() => downloadContestsBundleIcs(matchingContests)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Download Bulk .ics ({matchingContests.length})
              </button>
            </div>
          </div>

          {/* Option B: Direct Google Calendar OAuth Push */}
          <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Direct Google Calendar API Push (OAuth 2.0)
              </h3>
              {googleStatus.connected ? (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Connected
                </span>
              ) : googleStatus.configured ? (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  Ready to Connect
                </span>
              ) : (
                <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                  Optional Env Setup
                </span>
              )}
            </div>

            {googleStatus.connected ? (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Your Google Calendar is connected. Push up to 25 selected upcoming contests directly to your primary calendar with 15-minute popup reminders.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={pushState.loading || matchingContests.length === 0}
                    onClick={handlePushToGoogle}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    {pushState.loading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CalendarPlus className="h-3.5 w-3.5" />
                    )}
                    Add {Math.min(25, matchingContests.length)} Contests to Google Calendar
                  </button>

                  <button
                    type="button"
                    onClick={handleDisconnectGoogle}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white"
                  >
                    <Unplug className="h-3.5 w-3.5" />
                    Disconnect
                  </button>
                </div>
              </div>
            ) : googleStatus.configured ? (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Authorize Google Calendar once to insert events directly into your primary calendar with automatic 15-minute reminders.
                </p>
                <div>
                  <a
                    href="/api/calendar/google/auth"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Connect Google Account
                  </a>
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                To enable direct 1-click Google Calendar API insertion, set{' '}
                <code className="rounded bg-zinc-200 px-1 py-0.5 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  GOOGLE_CLIENT_ID
                </code>{' '}
                and{' '}
                <code className="rounded bg-zinc-200 px-1 py-0.5 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  GOOGLE_CLIENT_SECRET
                </code>{' '}
                in <code className="rounded bg-zinc-200 px-1 py-0.5 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">.env.local</code>{' '}
                with callback{' '}
                <code className="rounded bg-zinc-200 px-1 py-0.5 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  {origin}/api/calendar/google/callback
                </code>
                . Or use the zero-auth Live Feed &amp; per-card Google Calendar buttons above right now!
              </p>
            )}

            {pushState.message && (
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                {pushState.message}
              </p>
            )}
            {pushState.error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {pushState.error}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
