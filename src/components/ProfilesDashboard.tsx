'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  Loader2,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { PLATFORM_META } from '@/lib/contests/platforms';
import { ALL_PLATFORMS, Platform } from '@/lib/contests/types';
import { AggregatedProfilesResponse } from '@/lib/profiles/types';
import { ShareCardMeta, ShareCardModal } from './ShareCardModal';
import { WorkspaceShell } from './WorkspaceShell';

const HANDLES_STORAGE_KEY = 'contest-tracker:profile-handles:v1';
const SHARE_META_STORAGE_KEY = 'contest-tracker:share-card-meta:v1';

const EMPTY_SHARE_META: ShareCardMeta = {
  username: '',
  displayName: '',
  avatarUrl: '',
  aboutMe: '',
  linkedinUrl: '',
  otherTitle: '',
  otherContent: '',
};

type HandleMap = Record<Platform, string>;

const EMPTY_HANDLES: HandleMap = {
  Codeforces: '',
  LeetCode: '',
  CodeChef: '',
  AtCoder: '',
  GeeksforGeeks: '',
  HackerRank: '',
};

const SAMPLE_HANDLES: HandleMap = {
  Codeforces: 'tourist',
  LeetCode: 'neal_wu',
  CodeChef: 'gennady.korotkevich',
  AtCoder: 'tourist',
  GeeksforGeeks: 'sandeepjain',
  HackerRank: 'tourist',
};

const HANDLE_PLACEHOLDERS: Record<Platform, string> = {
  Codeforces: 'e.g. tourist',
  LeetCode: 'e.g. neal_wu',
  CodeChef: 'e.g. gennady.korotkevich',
  AtCoder: 'e.g. tourist',
  GeeksforGeeks: 'e.g. sandeepjain',
  HackerRank: 'e.g. tourist',
};

function readStoredHandles(): HandleMap {
  if (typeof window === 'undefined') return EMPTY_HANDLES;
  try {
    const raw = window.localStorage.getItem(HANDLES_STORAGE_KEY);
    if (!raw) return EMPTY_HANDLES;
    const parsed = JSON.parse(raw) as Partial<Record<Platform, unknown>>;
    return {
      Codeforces: typeof parsed.Codeforces === 'string' ? parsed.Codeforces : '',
      LeetCode: typeof parsed.LeetCode === 'string' ? parsed.LeetCode : '',
      CodeChef: typeof parsed.CodeChef === 'string' ? parsed.CodeChef : '',
      AtCoder: typeof parsed.AtCoder === 'string' ? parsed.AtCoder : '',
      GeeksforGeeks:
        typeof parsed.GeeksforGeeks === 'string' ? parsed.GeeksforGeeks : '',
      HackerRank: typeof parsed.HackerRank === 'string' ? parsed.HackerRank : '',
    };
  } catch {
    return EMPTY_HANDLES;
  }
}

export function ProfilesDashboard() {
  const [handles, setHandles] = useState<HandleMap>(EMPTY_HANDLES);
  const [shareMeta, setShareMeta] = useState<ShareCardMeta>(EMPTY_SHARE_META);
  const [showShareModal, setShowShareModal] = useState(false);
  const [data, setData] = useState<AggregatedProfilesResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editorExpanded, setEditorExpanded] = useState(true);

  const syncProfiles = useCallback(async (targetHandles: HandleMap) => {
    const hasAny = ALL_PLATFORMS.some((p) => targetHandles[p].trim().length > 0);
    if (!hasAny) {
      setData(null);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handles: targetHandles }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Request failed (${res.status})`);
      }

      const json = (await res.json()) as AggregatedProfilesResponse;
      setData(json);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to load profile stats'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = readStoredHandles();
    const hasAny = ALL_PLATFORMS.some((p) => saved[p].trim().length > 0);

    const id = window.setTimeout(() => {
      try {
        const rawMeta = window.localStorage.getItem(SHARE_META_STORAGE_KEY);
        if (rawMeta) {
          const parsedMeta = JSON.parse(rawMeta) as Partial<ShareCardMeta>;
          setShareMeta({
            username: typeof parsedMeta.username === 'string' ? parsedMeta.username : '',
            displayName: typeof parsedMeta.displayName === 'string' ? parsedMeta.displayName : '',
            avatarUrl: typeof parsedMeta.avatarUrl === 'string' ? parsedMeta.avatarUrl : '',
            aboutMe: typeof parsedMeta.aboutMe === 'string' ? parsedMeta.aboutMe : '',
            linkedinUrl: typeof parsedMeta.linkedinUrl === 'string' ? parsedMeta.linkedinUrl : '',
            otherTitle: typeof parsedMeta.otherTitle === 'string' ? parsedMeta.otherTitle : '',
            otherContent: typeof parsedMeta.otherContent === 'string' ? parsedMeta.otherContent : '',
          });
        }
      } catch {
        // Ignore storage errors
      }

      if (hasAny) {
        setHandles(saved);
        setEditorExpanded(false);
        void syncProfiles(saved);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [syncProfiles]);

  const updateShareMeta = (next: ShareCardMeta) => {
    setShareMeta(next);
    try {
      window.localStorage.setItem(SHARE_META_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }
  };

  const saveHandles = (next: HandleMap) => {
    setHandles(next);
    try {
      window.localStorage.setItem(HANDLES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveHandles(handles);
    void syncProfiles(handles);
  };

  const handleLoadSamples = () => {
    saveHandles(SAMPLE_HANDLES);
    void syncProfiles(SAMPLE_HANDLES);
  };

  const handleClear = () => {
    saveHandles(EMPTY_HANDLES);
    setData(null);
    setErrorMessage(null);
    setEditorExpanded(true);
  };

  const summary = data?.summary;
  const totalDifficultyCount = summary
    ? summary.combinedDifficulty.easy +
      summary.combinedDifficulty.medium +
      summary.combinedDifficulty.hard
    : 0;

  const easyPct =
    totalDifficultyCount > 0
      ? (summary!.combinedDifficulty.easy / totalDifficultyCount) * 100
      : 0;
  const medPct =
    totalDifficultyCount > 0
      ? (summary!.combinedDifficulty.medium / totalDifficultyCount) * 100
      : 0;
  const hardPct =
    totalDifficultyCount > 0
      ? (summary!.combinedDifficulty.hard / totalDifficultyCount) * 100
      : 0;

  const maxTopicCount =
    summary && summary.topTopics.length > 0
      ? Math.max(...summary.topTopics.map((t) => t.count))
      : 1;

  const maxBucketCount =
    summary && summary.codeforcesRatingBuckets.length > 0
      ? Math.max(1, ...summary.codeforcesRatingBuckets.map((b) => b.count))
      : 1;

  const connectedPlatformsList = ALL_PLATFORMS.filter(
    (p) => handles[p].trim().length > 0
  );

  return (
    <WorkspaceShell
      title="Coding Profile Portfolio"
      subtitle="Unified ratings, solved counts, difficulty splits & topic mastery across platforms"
      rightSlot={
        <>
          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Card
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void syncProfiles(handles)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            {isLoading ? 'Syncing...' : 'Refresh Stats'}
          </button>
        </>
      }
    >
      <ShareCardModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        handles={handles}
        meta={shareMeta}
        onChangeMeta={updateShareMeta}
        data={data}
      />
      {/* Collapsible Connect Handles Bar */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
              <UserCheck className="h-4 w-4 text-amber-500" />
              Connected Platform Handles ({connectedPlatformsList.length}/
              {ALL_PLATFORMS.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Link your handles once — stored locally in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSamples}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Load Demo Handles
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
            <button
              type="button"
              onClick={() => setEditorExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {editorExpanded ? (
                <>
                  Hide <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Edit Handles <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {editorExpanded && (
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_PLATFORMS.map((platform) => {
                const meta = PLATFORM_META[platform];
                return (
                  <label
                    key={platform}
                    className="flex flex-col gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800/80 dark:bg-zinc-950/70"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      <span
                        className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                      />
                      {platform}
                    </span>
                    <input
                      type="text"
                      value={handles[platform]}
                      onChange={(e) =>
                        setHandles((prev) => ({
                          ...prev,
                          [platform]: e.target.value,
                        }))
                      }
                      placeholder={HANDLE_PLACEHOLDERS[platform]}
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-600"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                {isLoading ? 'Syncing Profiles...' : 'Connect & Fetch Stats'}
              </button>
            </div>
          </form>
        )}

        {errorMessage && (
          <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {errorMessage}
          </p>
        )}
      </section>

      {/* Empty State */}
      {!data && !isLoading && (
        <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white/70 px-6 py-16 text-center dark:border-zinc-800 dark:bg-[#18181b]/40">
          <BarChart3 className="h-9 w-9 text-amber-500" />
          <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Build Your Unified Coding Portfolio
          </h2>
          <p className="max-w-md text-xs text-zinc-500 dark:text-zinc-400">
            Enter your handles above and click{' '}
            <strong>Connect &amp; Fetch Stats</strong>, or try{' '}
            <strong>Load Demo Handles</strong> to preview the Codolio-style analytics grid.
          </p>
        </section>
      )}

      {/* Codolio-Style Two-Column Portfolio + Bento Grid */}
      {data && summary && (
        <div className="grid gap-6 xl:grid-cols-[310px_1fr]">
          {/* Left Sticky Portfolio Identity Card */}
          <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-xl font-bold text-zinc-950 shadow-sm">
                  {(
                    shareMeta.displayName.trim()?.[0] ||
                    shareMeta.username.trim()?.[0] ||
                    data.profiles.find((p) => p.ok)?.handle?.[0] ||
                    'C'
                  ).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-zinc-900 dark:text-white">
                    {shareMeta.displayName.trim() ||
                      data.profiles.find((p) => p.ok && p.displayName)?.displayName ||
                      'Competitive Coder'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    @{shareMeta.username.trim() || data.profiles.find((p) => p.ok)?.handle || 'coder'} · {summary.connectedCount} platforms
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950/70">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  About Me
                </span>
                <p className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {shareMeta.aboutMe.trim() ||
                    'Click "Edit Profile & Share Card" below to add your About Me, photo, and LinkedIn.'}
                </p>
              </div>

              {/* Hero Stat Pill */}
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/70">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Solved
                  </span>
                  <p className="mt-0.5 text-lg font-extrabold text-zinc-900 dark:text-white">
                    {summary.totalSolved.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/70">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Active Days
                  </span>
                  <p className="mt-0.5 text-lg font-extrabold text-emerald-600 dark:text-emerald-300">
                    {summary.totalActiveDays.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/70">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Peak
                  </span>
                  <p className="mt-0.5 text-lg font-extrabold text-amber-600 dark:text-amber-300">
                    {summary.highestRating
                      ? summary.highestRating.rating.toLocaleString('en-US')
                      : '—'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
              >
                <Share2 className="h-3.5 w-3.5" />
                Edit Profile &amp; Share Card
              </button>

              {/* Linked Handles List */}
              <div className="mt-5 flex flex-col gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Linked Accounts
                </span>
                {data.profiles.map((profile) => {
                  const meta = PLATFORM_META[profile.platform];
                  return (
                    <a
                      key={profile.platform}
                      href={profile.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-xs transition-colors hover:border-amber-500/40 dark:border-zinc-800/80 dark:bg-zinc-950/60"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200">
                        <span
                          className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                        />
                        {profile.platform}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        @{profile.handle}
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Bento Analytics Column */}
          <div className="flex flex-col gap-6">
            {/* Summary KPIs */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-1 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Total Questions
                </span>
                <span className="text-2xl font-bold text-zinc-900 dark:text-white">
                  {summary.totalSolved.toLocaleString('en-US')}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Best Rating
                </span>
                <span className="text-2xl font-bold text-amber-600 dark:text-amber-300">
                  {summary.highestRating
                    ? summary.highestRating.rating.toLocaleString('en-US')
                    : '—'}
                </span>
                {summary.highestRating && (
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {summary.highestRating.platform}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Active Days
                </span>
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-300">
                  {summary.totalActiveDays.toLocaleString('en-US')}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {summary.connectedCount}/{ALL_PLATFORMS.length} platforms
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Total Contests
                </span>
                <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                  {summary.totalContestsAttended.toLocaleString('en-US')}
                </span>
              </div>
            </section>

            {/* Platform Ratings Grid */}
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Contest Ratings &amp; Platform Cards
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.profiles.map((profile) => {
                  const meta = PLATFORM_META[profile.platform];
                  return (
                    <article
                      key={profile.platform}
                      className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 shadow-xs ${
                        profile.ok
                          ? 'border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-[#18181b]'
                          : 'border-amber-500/35 bg-amber-50/50 dark:bg-amber-950/15'
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                            />
                            {profile.platform}
                          </span>
                          {profile.ok ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-amber-500" />
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                            @{profile.handle}
                          </span>
                          {profile.rankLabel && (
                            <span className="shrink-0 rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                              {profile.rankLabel}
                            </span>
                          )}
                        </div>

                        {profile.ok ? (
                          <div className="grid grid-cols-3 gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-center dark:border-zinc-800/80 dark:bg-zinc-950/70">
                            <div>
                              <p className="text-[10px] uppercase text-zinc-400">
                                Rating
                              </p>
                              <p className="font-mono text-sm font-bold text-amber-600 dark:text-amber-300">
                                {profile.rating !== null ? profile.rating : '—'}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase text-zinc-400">
                                Max
                              </p>
                              <p className="font-mono text-sm font-bold text-zinc-800 dark:text-zinc-200">
                                {profile.maxRating !== null
                                  ? profile.maxRating
                                  : '—'}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase text-zinc-400">
                                Solved
                              </p>
                              <p className="font-mono text-sm font-bold text-zinc-900 dark:text-white">
                                {profile.totalSolved.toLocaleString('en-US')}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                            {profile.error || 'Could not load profile'}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-zinc-200 pt-2.5 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
                        <span>
                          {profile.contestsAttended !== null
                            ? `${profile.contestsAttended} contests`
                            : 'Public stats'}
                        </span>
                        <a
                          href={profile.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-amber-600 hover:underline dark:text-amber-400"
                        >
                          Profile
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Distributions Bento Grid */}
            <section className="grid gap-4 lg:grid-cols-2">
              {/* Solved Distribution by Platform */}
              <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    <Layers className="h-4 w-4 text-amber-500" />
                    Problems Solved by Platform
                  </h2>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {summary.totalSolved.toLocaleString('en-US')} total
                  </span>
                </div>

                {summary.totalSolved > 0 && (
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    {data.profiles
                      .filter((p) => p.ok && p.totalSolved > 0)
                      .map((p) => {
                        const pct = (p.totalSolved / summary.totalSolved) * 100;
                        return (
                          <div
                            key={p.platform}
                            style={{ width: `${pct}%` }}
                            title={`${p.platform}: ${p.totalSolved} (${pct.toFixed(1)}%)`}
                            className={`${PLATFORM_META[p.platform].barClass} transition-all`}
                          />
                        );
                      })}
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  {data.profiles
                    .filter((p) => p.ok)
                    .sort((a, b) => b.totalSolved - a.totalSolved)
                    .map((p) => {
                      const pct =
                        summary.totalSolved > 0
                          ? (p.totalSolved / summary.totalSolved) * 100
                          : 0;
                      return (
                        <div key={p.platform} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200">
                              <span
                                className={`h-2 w-2 rounded-full ${PLATFORM_META[p.platform].dotClass}`}
                              />
                              {p.platform}
                            </span>
                            <span className="font-mono text-zinc-700 dark:text-zinc-300">
                              {p.totalSolved.toLocaleString('en-US')}{' '}
                              <span className="text-zinc-400">
                                ({pct.toFixed(1)}%)
                              </span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800/80">
                            <div
                              style={{ width: `${pct}%` }}
                              className={`h-full rounded-full ${PLATFORM_META[p.platform].barClass}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Difficulty Donut */}
              <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    <Award className="h-4 w-4 text-emerald-500" />
                    Difficulty Breakdown
                  </h2>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    LeetCode + Codeforces + GfG
                  </span>
                </div>

                {totalDifficultyCount > 0 ? (
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center self-center">
                      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                        <circle
                          cx="18"
                          cy="18"
                          r="15.915"
                          fill="transparent"
                          className="stroke-zinc-200 dark:stroke-zinc-800"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15.915"
                          fill="transparent"
                          stroke="#10b981"
                          strokeWidth="3.5"
                          strokeDasharray={`${easyPct} ${100 - easyPct}`}
                          strokeDashoffset="0"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15.915"
                          fill="transparent"
                          stroke="#f59e0b"
                          strokeWidth="3.5"
                          strokeDasharray={`${medPct} ${100 - medPct}`}
                          strokeDashoffset={`${-easyPct}`}
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15.915"
                          fill="transparent"
                          stroke="#ef4444"
                          strokeWidth="3.5"
                          strokeDasharray={`${hardPct} ${100 - hardPct}`}
                          strokeDashoffset={`${-(easyPct + medPct)}`}
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center text-center">
                        <span className="text-lg font-bold text-zinc-900 dark:text-white">
                          {totalDifficultyCount.toLocaleString('en-US')}
                        </span>
                        <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                          classified
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col gap-2.5">
                      <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Easy / ≤1100
                        </span>
                        <span className="font-mono text-zinc-900 dark:text-zinc-100">
                          {summary.combinedDifficulty.easy.toLocaleString('en-US')}{' '}
                          <span className="text-zinc-500 dark:text-zinc-400">
                            ({easyPct.toFixed(1)}%)
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs">
                        <span className="font-semibold text-amber-700 dark:text-amber-300">
                          Medium / 1200–1700
                        </span>
                        <span className="font-mono text-zinc-900 dark:text-zinc-100">
                          {summary.combinedDifficulty.medium.toLocaleString('en-US')}{' '}
                          <span className="text-zinc-500 dark:text-zinc-400">
                            ({medPct.toFixed(1)}%)
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs">
                        <span className="font-semibold text-rose-700 dark:text-rose-300">
                          Hard / 1800+
                        </span>
                        <span className="font-mono text-zinc-900 dark:text-zinc-100">
                          {summary.combinedDifficulty.hard.toLocaleString('en-US')}{' '}
                          <span className="text-zinc-500 dark:text-zinc-400">
                            ({hardPct.toFixed(1)}%)
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Connect Codeforces, LeetCode, or GeeksforGeeks to view Easy / Medium / Hard difficulty breakdown.
                  </p>
                )}
              </div>
            </section>

            {/* Codeforces Histogram + Top DSA Topics */}
            {(summary.codeforcesRatingBuckets.length > 0 ||
              summary.topTopics.length > 0) && (
              <section className="grid gap-4 lg:grid-cols-2">
                {summary.codeforcesRatingBuckets.length > 0 && (
                  <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      <BarChart3 className="h-4 w-4 text-sky-500" />
                      Codeforces Problem Rating Distribution
                    </h2>

                    <div className="flex h-44 items-end gap-3 pt-4">
                      {summary.codeforcesRatingBuckets.map((bucket) => {
                        const pct = Math.max(
                          6,
                          Math.round((bucket.count / maxBucketCount) * 100)
                        );
                        return (
                          <div
                            key={bucket.bucket}
                            className="flex flex-1 flex-col items-center gap-1.5"
                          >
                            <span className="font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                              {bucket.count}
                            </span>
                            <div className="flex h-28 w-full items-end rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900">
                              <div
                                style={{ height: `${pct}%` }}
                                className="w-full rounded-md bg-gradient-to-t from-amber-500 to-orange-400 transition-all"
                              />
                            </div>
                            <span className="text-center font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                              {bucket.bucket}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {summary.topTopics.length > 0 && (
                  <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
                    <div className="flex items-center justify-between">
                      <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        <Trophy className="h-4 w-4 text-amber-500" />
                        Topic &amp; Algorithm Analysis
                      </h2>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        Top {summary.topTopics.length}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {summary.topTopics.map((item) => {
                        const pct = (item.count / maxTopicCount) * 100;
                        return (
                          <div
                            key={item.topic}
                            className="flex items-center gap-3 text-xs"
                          >
                            <span className="w-36 shrink-0 truncate capitalize text-zinc-700 dark:text-zinc-300">
                              {item.topic}
                            </span>
                            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800/80">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all"
                              />
                            </div>
                            <span className="w-12 text-right font-mono text-zinc-700 dark:text-zinc-200">
                              {item.count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
