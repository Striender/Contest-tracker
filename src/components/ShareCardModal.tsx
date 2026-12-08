'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Share2, X } from 'lucide-react';
import { Platform } from '@/lib/contests/types';
import {
  buildShareCardPath,
  ShareCardConfig,
} from '@/lib/profiles/shareCard';
import { AggregatedProfilesResponse } from '@/lib/profiles/types';
import { ProfileShareCard } from './ProfileShareCard';

export interface ShareCardMeta {
  username: string;
  displayName: string;
  avatarUrl: string;
  aboutMe: string;
  linkedinUrl: string;
  otherTitle: string;
  otherContent: string;
}

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  handles: Record<Platform, string>;
  meta: ShareCardMeta;
  onChangeMeta: (next: ShareCardMeta) => void;
  data: AggregatedProfilesResponse | null;
}

export function ShareCardModal({
  isOpen,
  onClose,
  handles,
  meta,
  onChangeMeta,
  data,
}: ShareCardModalProps) {
  const [copied, setCopied] = useState(false);

  const okProfiles = useMemo(
    () => data?.profiles.filter((p) => p.ok) ?? [],
    [data]
  );

  const effectiveConfig: ShareCardConfig = useMemo(
    () => ({
      username:
        meta.username.trim() || okProfiles[0]?.handle || 'coder',
      displayName:
        meta.displayName.trim() ||
        okProfiles.find((p) => p.displayName)?.displayName ||
        '',
      avatarUrl:
        meta.avatarUrl.trim() ||
        okProfiles.find((p) => p.avatarUrl)?.avatarUrl ||
        '',
      aboutMe: meta.aboutMe.trim(),
      linkedinUrl: meta.linkedinUrl.trim(),
      otherTitle: meta.otherTitle.trim(),
      otherContent: meta.otherContent.trim(),
      handles,
    }),
    [meta, okProfiles, handles]
  );

  const sharePath = useMemo(
    () => buildShareCardPath(effectiveConfig),
    [effectiveConfig]
  );
  const ogImagePath = sharePath.replace(/^\/card/, '/api/card/og');

  if (!isOpen) return null;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const shareUrl = `${origin}${sharePath}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Share Profile Card"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300">
              <Share2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Shareable Profile Card
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Customize your card details and copy a live shareable link
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 overflow-y-auto p-6 lg:grid-cols-[300px_1fr]">
          {/* Customization Form */}
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Username
              </span>
              <input
                type="text"
                value={meta.username}
                onChange={(e) =>
                  onChangeMeta({ ...meta, username: e.target.value })
                }
                placeholder={okProfiles[0]?.handle || 'your_handle'}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Display Name
              </span>
              <input
                type="text"
                value={meta.displayName}
                onChange={(e) =>
                  onChangeMeta({ ...meta, displayName: e.target.value })
                }
                placeholder="Optional full name"
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Profile Image URL
              </span>
              <input
                type="url"
                value={meta.avatarUrl}
                onChange={(e) =>
                  onChangeMeta({ ...meta, avatarUrl: e.target.value })
                }
                placeholder="Auto-uses platform avatar if blank"
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                About Me
              </span>
              <textarea
                rows={2}
                value={meta.aboutMe}
                onChange={(e) =>
                  onChangeMeta({ ...meta, aboutMe: e.target.value })
                }
                placeholder="Short bio about yourself..."
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                LinkedIn URL
              </span>
              <input
                type="url"
                value={meta.linkedinUrl}
                onChange={(e) =>
                  onChangeMeta({ ...meta, linkedinUrl: e.target.value })
                }
                placeholder="https://linkedin.com/in/your-profile"
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>

            <div className="mt-1 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <span className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                Other Section (Optional — hidden on card if empty)
              </span>
              <div className="mt-2 flex flex-col gap-2">
                <input
                  type="text"
                  value={meta.otherTitle}
                  onChange={(e) =>
                    onChangeMeta({ ...meta, otherTitle: e.target.value })
                  }
                  placeholder="Section title (e.g. Highlights)"
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <textarea
                  rows={3}
                  value={meta.otherContent}
                  onChange={(e) =>
                    onChangeMeta({ ...meta, otherContent: e.target.value })
                  }
                  placeholder="Bio, achievements, ICPC rank, portfolio link..."
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-amber-500/60 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Shareable Link Actions */}
            <div className="mt-1 flex flex-col gap-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={ogImagePath}
                  download={`synccp-${effectiveConfig.username || 'card'}.png`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <Download className="h-3.5 w-3.5" />
                  Card PNG
                </a>
                <a
                  href={sharePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  Open Card
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Live Card Preview */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Live Card Preview
            </span>
            <ProfileShareCard config={effectiveConfig} data={data} />
          </div>
        </div>
      </div>
    </div>
  );
}
