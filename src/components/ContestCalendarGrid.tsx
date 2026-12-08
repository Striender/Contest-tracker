'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getPlatformMeta } from '@/lib/contests/platforms';
import { Contest } from '@/lib/contests/types';

interface ContestCalendarGridProps {
  contests: Contest[];
  nowSec: number;
  timeZone: string | null;
  onSelectContest: (contest: Contest) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toDateKey(epochSec: number, timeZone: string | null): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: timeZone || 'UTC',
  }).formatToParts(new Date(epochSec * 1000));

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function formatShortTime(epochSec: number, timeZone: string | null): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: timeZone || 'UTC',
  }).format(new Date(epochSec * 1000));
}

export function ContestCalendarGrid({
  contests,
  nowSec,
  timeZone,
  onSelectContest,
}: ContestCalendarGridProps) {
  const initialRefDate = useMemo(() => new Date(nowSec * 1000), [nowSec]);
  const [viewYear, setViewYear] = useState(() => initialRefDate.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(() => initialRefDate.getUTCMonth());

  const todayKey = useMemo(() => toDateKey(nowSec, timeZone), [nowSec, timeZone]);

  const contestsByDate = useMemo(() => {
    const map = new Map<string, Contest[]>();
    for (const contest of contests) {
      const key = toDateKey(contest.startTimeUtc, timeZone);
      const list = map.get(key) ?? [];
      list.push(contest);
      map.set(key, list);
    }
    return map;
  }, [contests, timeZone]);

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startWeekday = (firstDayOfMonth.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const prevMonthDays = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
    const items: Array<{
      dateKey: string;
      dayNumber: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = 0; i < totalCells; i++) {
      let y = viewYear;
      let m = viewMonth;
      let d: number;
      let inCurrentMonth = true;

      if (i < startWeekday) {
        inCurrentMonth = false;
        d = prevMonthDays - (startWeekday - 1 - i);
        m -= 1;
        if (m < 0) {
          m = 11;
          y -= 1;
        }
      } else if (i >= startWeekday + daysInMonth) {
        inCurrentMonth = false;
        d = i - (startWeekday + daysInMonth) + 1;
        m += 1;
        if (m > 11) {
          m = 0;
          y += 1;
        }
      } else {
        d = i - startWeekday + 1;
      }

      const mm = String(m + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      items.push({
        dateKey: `${y}-${mm}-${dd}`,
        dayNumber: d,
        inCurrentMonth,
      });
    }

    return items;
  }, [viewYear, viewMonth]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(viewYear, viewMonth, 1)));
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(d.getUTCFullYear());
    setViewMonth(d.getUTCMonth());
  };

  const jumpToToday = () => {
    const [y, m] = todayKey.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-[#18181b]">
      {/* Calendar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3.5 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white sm:text-base">
            {monthLabel}
          </h2>
          <button
            type="button"
            onClick={jumpToToday}
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Today
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/60">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7">
        {cells.map((cell, index) => {
          const dayContests = contestsByDate.get(cell.dateKey) ?? [];
          const isToday = cell.dateKey === todayKey;
          const borderRight = (index + 1) % 7 !== 0 ? 'border-r' : '';

          return (
            <div
              key={cell.dateKey}
              className={`min-h-[108px] border-b border-zinc-200 p-1.5 transition-colors dark:border-zinc-800/80 ${borderRight} ${
                cell.inCurrentMonth
                  ? 'bg-white dark:bg-[#18181b]'
                  : 'bg-zinc-50/70 opacity-50 dark:bg-[#131316]'
              }`}
            >
              <div className="mb-1 flex items-center justify-between px-1">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    isToday
                      ? 'bg-amber-500 text-zinc-950 shadow-xs'
                      : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {cell.dayNumber}
                </span>
                {dayContests.length > 0 && (
                  <span className="text-[10px] font-medium text-zinc-400">
                    {dayContests.length}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                {dayContests.slice(0, 3).map((contest) => {
                  const meta = getPlatformMeta(contest.platform);
                  return (
                    <button
                      key={contest.id}
                      type="button"
                      onClick={() => onSelectContest(contest)}
                      title={`${contest.platform}: ${contest.title}`}
                      className={`flex w-full items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors ${meta.chipClass}`}
                    >
                      <span className="shrink-0 font-bold">{meta.shortCode}</span>
                      <span className="truncate">{contest.title}</span>
                      <span className="ml-auto hidden shrink-0 font-mono text-[10px] opacity-80 xl:inline">
                        {formatShortTime(contest.startTimeUtc, timeZone)}
                      </span>
                    </button>
                  );
                })}
                {dayContests.length > 3 && (
                  <button
                    type="button"
                    onClick={() => onSelectContest(dayContests[3])}
                    className="px-1 text-left text-[10px] font-semibold text-amber-600 hover:underline dark:text-amber-400"
                  >
                    +{dayContests.length - 3} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
