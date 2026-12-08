'use client';

import { FormEvent, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { ALL_PLATFORMS, Contest } from '@/lib/contests/types';

interface AddContestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (contest: Contest) => void;
}

function getDefaultLocalDateTime(): string {
  const d = new Date(Date.now() + 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AddContestModal({
  isOpen,
  onClose,
  onAdd,
}: AddContestModalProps) {
  const [title, setTitle] = useState('');
  const [site, setSite] = useState('Codeforces');
  const [customSite, setCustomSite] = useState('');
  const [startLocal, setStartLocal] = useState(getDefaultLocalDateTime);
  const [durationMins, setDurationMins] = useState('120');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const chosenSite =
      site === '__custom__' ? customSite.trim() : site.trim();
    const parsedMs = Date.parse(startLocal);
    const mins = Number.parseInt(durationMins, 10);

    if (!cleanTitle) {
      setError('Please enter a contest title.');
      return;
    }
    if (!chosenSite) {
      setError('Please enter a contest site name.');
      return;
    }
    if (Number.isNaN(parsedMs)) {
      setError('Please pick a valid start date & time.');
      return;
    }
    if (!Number.isFinite(mins) || mins <= 0) {
      setError('Duration must be a positive number of minutes.');
      return;
    }

    const startTimeUtc = Math.floor(parsedMs / 1000);
    const durationSeconds = mins * 60;
    const rawUrl = url.trim();
    const safeUrl = rawUrl
      ? /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : `https://${rawUrl}`
      : 'https://codeforces.com/contests';

    onAdd({
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      platform: chosenSite,
      title: cleanTitle,
      startTimeUtc,
      durationSeconds,
      endTimeUtc: startTimeUtc + durationSeconds,
      url: safeUrl,
      isCustom: true,
    });

    setTitle('');
    setUrl('');
    setCustomSite('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Add Custom Contest"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">
            Add Contest
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              Contest Title *
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. HackerEarth DSA Circuits"
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              Contest Site *
            </span>
            <select
              value={site}
              onChange={(e) => setSite(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {ALL_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              <option value="__custom__">Other Site (Custom)...</option>
            </select>
          </label>

          {site === '__custom__' && (
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Custom Site Name *
              </span>
              <input
                type="text"
                value={customSite}
                onChange={(e) => setCustomSite(e.target.value)}
                placeholder="e.g. HackerEarth, TopCoder, ICPC"
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Start (Local Time) *
              </span>
              <input
                type="datetime-local"
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Duration (mins) *
              </span>
              <input
                type="number"
                min={1}
                value={durationMins}
                onChange={(e) => setDurationMins(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              Contest URL (optional)
            </span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            Add Contest to Schedule
          </button>
        </form>
      </div>
    </div>
  );
}
