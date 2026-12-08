'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarDays,
  CalendarPlus,
  Code2,
  Menu,
  Moon,
  Radio,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { ReactNode, useState } from 'react';
import { useTheme } from './ThemeProvider';

interface WorkspaceShellProps {
  title: string;
  subtitle?: string;
  liveCount?: number;
  rightSlot?: ReactNode;
  onOpenCalendarConnector?: () => void;
  children: ReactNode;
}

export function WorkspaceShell({
  title,
  subtitle,
  liveCount = 0,
  rightSlot,
  onOpenCalendarConnector,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isContests = pathname === '/';
  const isProfiles = pathname?.startsWith('/profiles');

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex flex-col gap-6">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-1.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 shadow-sm shadow-amber-500/25">
            <Code2 className="h-5 w-5 stroke-[2.25]" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              CodePulse
            </span>
            <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              CP &amp; DSA Workspace
            </span>
          </div>
        </Link>

        {/* Primary Links */}
        <div className="flex flex-col gap-1">
          <span className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Workspace
          </span>

          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition-all ${
              isContests
                ? 'bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <CalendarDays className="h-4 w-4" />
              Event Tracker
            </span>
            {liveCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                {liveCount}
              </span>
            )}
          </Link>

          <Link
            href="/profiles"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-all ${
              isProfiles
                ? 'bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            Profile Tracker
          </Link>

          {onOpenCalendarConnector ? (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenCalendarConnector();
              }}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-zinc-600 transition-all hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
            >
              <CalendarPlus className="h-4 w-4 text-amber-500" />
              Calendar Connector
            </button>
          ) : (
            <Link
              href="/?connectCalendar=1"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-600 transition-all hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
            >
              <CalendarPlus className="h-4 w-4 text-amber-500" />
              Calendar Connector
            </Link>
          )}
        </div>
      </div>

      {/* Bottom Workspace Card */}
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          <Radio className="h-3.5 w-3.5 text-amber-500" />
          6 Platforms Synced
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          Codeforces, LeetCode, CodeChef, AtCoder, GeeksforGeeks &amp; HackerRank.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-[#141416] lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141416]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 backdrop-blur-md dark:border-zinc-800/90 dark:bg-[#111010]/85">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-zinc-900 dark:text-white sm:text-lg">
                    {title}
                  </h1>
                  {liveCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                      {liveCount} Live
                    </span>
                  )}
                </div>
                {subtitle && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {rightSlot}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                title={
                  theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-zinc-700" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
