'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  Activity,
  Bookmark,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Database,
  Globe,
  LayoutGrid,
  Plus,
  RefreshCw,
  Search,
  SplitSquareHorizontal,
  XCircle,
} from 'lucide-react';
import { formatRelativeAge } from '@/lib/contests/calendar';
import { getContestStatus } from '@/lib/contests/helpers';
import { getPlatformMeta } from '@/lib/contests/platforms';
import {
  ALL_PLATFORMS,
  Contest,
  ContestFeedPayload,
} from '@/lib/contests/types';
import { AddContestModal } from './AddContestModal';
import { CalendarConnectorModal } from './CalendarConnectorModal';
import { ContestCalendarGrid } from './ContestCalendarGrid';
import { ContestCard } from './ContestCard';
import { ContestDetailModal } from './ContestDetailModal';
import { WorkspaceShell } from './WorkspaceShell';

type StatusFilter = 'all' | 'live' | 'upcoming' | 'next24h' | 'past' | 'bookmarked';
type SortMode = 'start_asc' | 'start_desc' | 'duration_desc';
type ViewMode = 'split' | 'calendar' | 'cards';

const BOOKMARKS_STORAGE_KEY = 'contest-tracker:bookmarks:v1';
const BOOKMARKS_EVENT = 'contest-tracker:bookmarks-updated';
const CUSTOM_CONTESTS_STORAGE_KEY = 'synccp:custom-contests:v1';
const CUSTOM_CONTESTS_EVENT = 'synccp:custom-contests-updated';
const EMPTY_BOOKMARKS: string[] = [];
const EMPTY_CUSTOM_CONTESTS: Contest[] = [];
const noopSubscribe = () => () => {};

let lastCustomRaw: string | null = null;
let lastCustomParsed: Contest[] = EMPTY_CUSTOM_CONTESTS;

function subscribeCustomContests(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(CUSTOM_CONTESTS_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CUSTOM_CONTESTS_EVENT, callback);
  };
}

function getCustomContestsSnapshot(): Contest[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_CONTESTS_STORAGE_KEY);
    if (raw === lastCustomRaw) return lastCustomParsed;
    lastCustomRaw = raw;
    if (!raw) {
      lastCustomParsed = EMPTY_CUSTOM_CONTESTS;
      return lastCustomParsed;
    }
    const parsed = JSON.parse(raw);
    lastCustomParsed = Array.isArray(parsed)
      ? (parsed as Contest[])
      : EMPTY_CUSTOM_CONTESTS;
    return lastCustomParsed;
  } catch {
    return EMPTY_CUSTOM_CONTESTS;
  }
}

let lastBookmarksRaw: string | null = null;
let lastBookmarksParsed: string[] = EMPTY_BOOKMARKS;

function subscribeBookmarks(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(BOOKMARKS_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(BOOKMARKS_EVENT, callback);
  };
}

function getBookmarksSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (raw === lastBookmarksRaw) {
      return lastBookmarksParsed;
    }
    lastBookmarksRaw = raw;
    if (!raw) {
      lastBookmarksParsed = EMPTY_BOOKMARKS;
      return lastBookmarksParsed;
    }
    const parsed = JSON.parse(raw);
    lastBookmarksParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : EMPTY_BOOKMARKS;
    return lastBookmarksParsed;
  } catch {
    return EMPTY_BOOKMARKS;
  }
}

function getClientTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

interface ContestTrackerDashboardProps {
  initialFeed: ContestFeedPayload;
}

export function ContestTrackerDashboard({
  initialFeed,
}: ContestTrackerDashboardProps) {
  const [feed, setFeed] = useState<ContestFeedPayload>(initialFeed);
  const [nowSec, setNowSec] = useState<number>(initialFeed.cachedAt);
  const timeZone = useSyncExternalStore(
    noopSubscribe,
    getClientTimeZone,
    () => null
  );
  const bookmarks = useSyncExternalStore(
    subscribeBookmarks,
    getBookmarksSnapshot,
    () => EMPTY_BOOKMARKS
  );
  const customContests = useSyncExternalStore(
    subscribeCustomContests,
    getCustomContestsSnapshot,
    () => EMPTY_CUSTOM_CONTESTS
  );

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('upcoming');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('start_asc');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showPipelinePanel, setShowPipelinePanel] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showAddContestModal, setShowAddContestModal] = useState(false);
  const [selectedContest, setSelectedContest] = useState<Contest | null>(null);
  const [googleStatus, setGoogleStatus] = useState<{
    configured: boolean;
    connected: boolean;
  }>({ configured: false, connected: false });

  useEffect(() => {
    const immediate = window.setTimeout(() => {
      setNowSec(Math.floor(Date.now() / 1000));
      if (new URLSearchParams(window.location.search).get('connectCalendar') === '1') {
        setShowCalendarModal(true);
      }
    }, 0);

    const timer = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);

    void fetch('/api/calendar/google/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.configured === 'boolean') {
          setGoogleStatus({
            configured: data.configured,
            connected: Boolean(data.connected),
          });
        }
      })
      .catch(() => undefined);

    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(timer);
    };
  }, []);

  const toggleBookmark = (id: string) => {
    const next = bookmarks.includes(id)
      ? bookmarks.filter((item) => item !== id)
      : [...bookmarks, id];
    try {
      window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(BOOKMARKS_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/contests?refresh=1', { cache: 'no-store' });
      if (res.ok) {
        const updated = (await res.json()) as ContestFeedPayload;
        setFeed(updated);
        setNowSec(Math.floor(Date.now() / 1000));
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleAddCustomContest = (contest: Contest) => {
    const next = [...customContests, contest];
    try {
      window.localStorage.setItem(
        CUSTOM_CONTESTS_STORAGE_KEY,
        JSON.stringify(next)
      );
      window.dispatchEvent(new Event(CUSTOM_CONTESTS_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const handleDeleteCustomContest = (id: string) => {
    const next = customContests.filter((c) => c.id !== id);
    try {
      window.localStorage.setItem(
        CUSTOM_CONTESTS_STORAGE_KEY,
        JSON.stringify(next)
      );
      window.dispatchEvent(new Event(CUSTOM_CONTESTS_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const allContests = useMemo(
    () =>
      [...feed.contests, ...customContests].sort(
        (a, b) => a.startTimeUtc - b.startTimeUtc
      ),
    [feed.contests, customContests]
  );

  const availableSites = useMemo(() => {
    const set = new Set<string>(ALL_PLATFORMS);
    for (const c of allContests) {
      if (c.platform) set.add(c.platform);
    }
    return Array.from(set);
  }, [allContests]);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const counts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let next24h = 0;
    let past = 0;
    const byPlatform: Record<string, number> = {};
    for (const site of availableSites) {
      byPlatform[site] = 0;
    }

    for (const c of allContests) {
      const st = getContestStatus(c, nowSec);
      if (st === 'live') {
        live += 1;
      } else if (st === 'upcoming') {
        upcoming += 1;
        if (c.startTimeUtc - nowSec <= 86400) {
          next24h += 1;
        }
      } else {
        past += 1;
      }

      if (st !== 'past') {
        byPlatform[c.platform] = (byPlatform[c.platform] ?? 0) + 1;
      }
    }

    return {
      total: allContests.length,
      live,
      upcoming,
      next24h,
      past,
      bookmarked: allContests.filter((c) => bookmarkSet.has(c.id)).length,
      byPlatform,
    };
  }, [allContests, availableSites, nowSec, bookmarkSet]);

  const filteredContests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = allContests.filter((contest) => {
      if (selectedPlatform !== 'all' && contest.platform !== selectedPlatform) {
        return false;
      }

      if (query) {
        const haystack = `${contest.title} ${contest.platform} ${contest.id}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      const st = getContestStatus(contest, nowSec);
      if (statusFilter === 'live') return st === 'live';
      if (statusFilter === 'upcoming') return st === 'live' || st === 'upcoming';
      if (statusFilter === 'next24h') {
        return st === 'live' || (st === 'upcoming' && contest.startTimeUtc - nowSec <= 86400);
      }
      if (statusFilter === 'past') return st === 'past';
      if (statusFilter === 'bookmarked') return bookmarkSet.has(contest.id);
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'start_desc') return b.startTimeUtc - a.startTimeUtc;
      if (sortMode === 'duration_desc') return b.durationSeconds - a.durationSeconds;

      const stA = getContestStatus(a, nowSec);
      const stB = getContestStatus(b, nowSec);
      const rank = { live: 0, upcoming: 1, past: 2 } as const;
      if (rank[stA] !== rank[stB]) return rank[stA] - rank[stB];
      if (stA === 'past') return b.startTimeUtc - a.startTimeUtc;
      return a.startTimeUtc - b.startTimeUtc;
    });
  }, [
    allContests,
    selectedPlatform,
    searchQuery,
    statusFilter,
    sortMode,
    nowSec,
    bookmarkSet,
  ]);

  const healthyPlatforms = feed.platforms.filter((p) => p.ok).length;

  return (
    <WorkspaceShell
      title="Contest & Event Tracker"
      subtitle="Synchronized coding rounds across 6 platforms in your local timezone"
      liveCount={counts.live}
      onOpenCalendarConnector={() => setShowCalendarModal(true)}
      rightSlot={
        <>
          <div className="hidden items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300 sm:inline-flex">
            <Globe className="h-3.5 w-3.5 text-amber-500" />
            <span>{timeZone ?? 'UTC'}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowAddContestModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700"
          >
            <Plus className="h-3.5 w-3.5 text-amber-500" />
            <span>Add Contest</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCalendarModal(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              googleStatus.connected
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
            }`}
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            <span>{googleStatus.connected ? 'Calendar Linked' : 'Connect Calendar'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPipelinePanel((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
          >
            <Activity className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {healthyPlatforms}/{feed.platforms.length}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            {isRefreshing ? 'Syncing...' : 'Sync'}
          </button>
        </>
      }
    >
      <AddContestModal
        isOpen={showAddContestModal}
        onClose={() => setShowAddContestModal(false)}
        onAdd={handleAddCustomContest}
      />

      <CalendarConnectorModal
        isOpen={showCalendarModal}
        onClose={() => setShowCalendarModal(false)}
        contests={allContests}
        bookmarkedIds={bookmarks}
        nowSec={nowSec}
        googleStatus={googleStatus}
        onGoogleDisconnected={() =>
          setGoogleStatus((prev) => ({ ...prev, connected: false }))
        }
      />

      <ContestDetailModal
        contest={selectedContest}
        onClose={() => setSelectedContest(null)}
        nowSec={nowSec}
        timeZone={timeZone}
        isBookmarked={
          selectedContest ? bookmarkSet.has(selectedContest.id) : false
        }
        onToggleBookmark={toggleBookmark}
        googleConnected={googleStatus.connected}
      />

      {/* Pipeline Health Drawer */}
      {showPipelinePanel && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#18181b]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-800 dark:text-zinc-200">
              <Database className="h-4 w-4 text-amber-500" />
              <span>
                Ingestion Pipeline · Cache:{' '}
                <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-amber-700 dark:bg-zinc-800 dark:text-amber-300">
                  {feed.cacheBackend}
                </code>
              </span>
            </div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Last synced {formatRelativeAge(feed.cachedAt, nowSec)}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            {feed.platforms.map((p) => (
              <div
                key={p.platform}
                className="flex flex-col gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800/90 dark:bg-zinc-950/70"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {p.platform}
                  </span>
                  {p.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-amber-500" />
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>{p.count} rounds</span>
                  <span>
                    {p.source} · {p.latencyMs}ms
                  </span>
                </div>
                {p.error && (
                  <p className="truncate text-[11px] text-amber-600 dark:text-amber-300/80" title={p.error}>
                    {p.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick Stats Bento Row */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter('live')}
          className={`flex flex-col gap-1 rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'live'
              ? 'border-emerald-500/50 bg-emerald-500/10 shadow-xs'
              : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#18181b] dark:hover:border-zinc-700'
          }`}
        >
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Live Now
          </span>
          <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-300">
            {counts.live}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('next24h')}
          className={`flex flex-col gap-1 rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'next24h'
              ? 'border-amber-500/50 bg-amber-500/10 shadow-xs'
              : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#18181b] dark:hover:border-zinc-700'
          }`}
        >
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Next 24 Hours
          </span>
          <span className="text-2xl font-bold text-amber-600 dark:text-amber-300">
            {counts.next24h}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('upcoming')}
          className={`flex flex-col gap-1 rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'upcoming'
              ? 'border-sky-500/50 bg-sky-500/10 shadow-xs'
              : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#18181b] dark:hover:border-zinc-700'
          }`}
        >
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Upcoming + Live
          </span>
          <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {counts.upcoming + counts.live}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('bookmarked')}
          className={`flex flex-col gap-1 rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'bookmarked'
              ? 'border-orange-500/50 bg-orange-500/10 shadow-xs'
              : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#18181b] dark:hover:border-zinc-700'
          }`}
        >
          <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <Bookmark className="h-3 w-3 text-amber-500" />
            Bookmarked
          </span>
          <span className="text-2xl font-bold text-orange-600 dark:text-orange-300">
            {counts.bookmarked}
          </span>
        </button>
      </section>

      {/* Filter & View Switcher Toolbar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'upcoming', label: 'Active & Upcoming' },
                { key: 'live', label: `Live (${counts.live})` },
                { key: 'next24h', label: `24h (${counts.next24h})` },
                { key: 'past', label: `Past (${counts.past})` },
                { key: 'bookmarked', label: `Saved (${counts.bookmarked})` },
                { key: 'all', label: `All (${counts.total})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* View Mode + Search + Sort */}
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:flex-initial">
            <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                title="Calendar + Upcoming Split View"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'split'
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <SplitSquareHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Split</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                title="Monthly Calendar View"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'calendar'
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Calendar</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                title="Cards Grid View"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'cards'
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Cards</span>
              </button>
            </div>

            <div className="relative min-w-[190px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contests..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort contests"
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-800 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
            >
              <option value="start_asc">Soonest first</option>
              <option value="start_desc">Latest start first</option>
              <option value="duration_desc">Longest duration</option>
            </select>
          </div>
        </div>

        {/* Contest Site Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800/70">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Contest Site:
          </span>
          <button
            type="button"
            onClick={() => setSelectedPlatform('all')}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              selectedPlatform === 'all'
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
            }`}
          >
            All Sites
          </button>

          {availableSites.map((platform) => {
            const meta = getPlatformMeta(platform);
            const isSelected = selectedPlatform === platform;
            return (
              <button
                key={platform}
                type="button"
                onClick={() =>
                  setSelectedPlatform(isSelected ? 'all' : platform)
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  isSelected
                    ? meta.badgeClass
                    : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                <span>{platform}</span>
                <span className="text-[10px] opacity-75">
                  {counts.byPlatform[platform] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Seed Banner */}
      {feed.cacheBackend === 'seed' && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          Showing offline fallback schedule because live upstream APIs could
          not be reached from the current network environment. Click{' '}
          <strong>Sync</strong> once connected to pull live contests.
        </div>
      )}

      {/* Main Content Area by View Mode */}
      {viewMode === 'calendar' && (
        <ContestCalendarGrid
          contests={filteredContests}
          nowSec={nowSec}
          timeZone={timeZone}
          onSelectContest={setSelectedContest}
        />
      )}

      {viewMode === 'split' && (
        <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
          <ContestCalendarGrid
            contests={filteredContests}
            nowSec={nowSec}
            timeZone={timeZone}
            onSelectContest={setSelectedContest}
          />

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Contest Queue ({filteredContests.length})
              </h2>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Live countdowns
              </span>
            </div>

            {filteredContests.length > 0 ? (
              <div className="flex max-h-[760px] flex-col gap-3 overflow-y-auto pr-1">
                {filteredContests.map((contest) => (
                  <ContestCard
                    key={contest.id}
                    contest={contest}
                    nowSec={nowSec}
                    timeZone={timeZone}
                    isBookmarked={bookmarkSet.has(contest.id)}
                    onToggleBookmark={toggleBookmark}
                    googleConnected={googleStatus.connected}
                    onDeleteCustom={handleDeleteCustomContest}
                  />
                ))}
              </div>
            ) : (
              <EmptyContestsState
                onReset={() => {
                  setSelectedPlatform('all');
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
              />
            )}
          </section>
        </div>
      )}

      {viewMode === 'cards' &&
        (filteredContests.length > 0 ? (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredContests.map((contest) => (
              <ContestCard
                key={contest.id}
                contest={contest}
                nowSec={nowSec}
                timeZone={timeZone}
                isBookmarked={bookmarkSet.has(contest.id)}
                onToggleBookmark={toggleBookmark}
                googleConnected={googleStatus.connected}
                onDeleteCustom={handleDeleteCustomContest}
              />
            ))}
          </section>
        ) : (
          <EmptyContestsState
            onReset={() => {
              setSelectedPlatform('all');
              setStatusFilter('all');
              setSearchQuery('');
            }}
          />
        ))}

      {/* Architecture Footer */}
      <footer className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 text-xs text-zinc-500 dark:border-zinc-800/70">
        <span>
          Cached {formatRelativeAge(feed.cachedAt, nowSec)} via{' '}
          <span className="font-medium text-zinc-800 dark:text-zinc-300">
            {feed.cacheBackend}
          </span>{' '}
          · {feed.contests.length} normalized events
        </span>
        <span>
          Feed:{' '}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            /api/calendar/feed.ics
          </code>{' '}
          · API:{' '}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            /api/contests
          </code>
        </span>
      </footer>
    </WorkspaceShell>
  );
}

function EmptyContestsState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300 bg-white/70 px-6 py-16 text-center dark:border-zinc-800 dark:bg-[#18181b]/50">
      <CalendarClock className="h-8 w-8 text-zinc-400" />
      <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
        No contests match your current filters
      </h3>
      <p className="max-w-md text-xs text-zinc-500 dark:text-zinc-400">
        Try clearing your search query or switching to All Platforms / All contests.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
      >
        Reset filters
      </button>
    </div>
  );
}
