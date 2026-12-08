import { Platform } from './types';

export interface PlatformMeta {
  shortCode: string;
  homeUrl: string;
  badgeClass: string;
  chipClass: string;
  dotClass: string;
  accentBorderClass: string;
  barClass: string;
}

export const PLATFORM_META: Record<Platform, PlatformMeta> = {
  Codeforces: {
    shortCode: 'CF',
    homeUrl: 'https://codeforces.com/contests',
    badgeClass:
      'bg-[#cce3f7] text-[#0e4a82] border-[#2372b8]/40 dark:bg-[#042c53] dark:text-[#93c5fd] dark:border-[#1e40af]/60',
    chipClass:
      'bg-[#cce3f7]/90 text-[#0e4a82] border-[#2372b8]/35 hover:bg-[#b8d8f5] dark:bg-[#042c53]/90 dark:text-[#93c5fd] dark:border-[#1d4ed8]/45 dark:hover:bg-[#083868]',
    dotClass: 'bg-[#2372b8] dark:bg-sky-400',
    accentBorderClass: 'hover:border-[#2372b8]/50 dark:hover:border-sky-500/45',
    barClass: 'bg-sky-500 dark:bg-sky-400',
  },
  LeetCode: {
    shortCode: 'LC',
    homeUrl: 'https://leetcode.com/contest/',
    badgeClass:
      'bg-[#f4dcae] text-[#6b3d06] border-[#a5680f]/40 dark:bg-[#452605] dark:text-[#fcd34d] dark:border-[#92400e]/60',
    chipClass:
      'bg-[#f4dcae]/90 text-[#6b3d06] border-[#a5680f]/35 hover:bg-[#efd096] dark:bg-[#452605]/90 dark:text-[#fcd34d] dark:border-[#92400e]/50 dark:hover:bg-[#5b3207]',
    dotClass: 'bg-[#d97706] dark:bg-amber-400',
    accentBorderClass: 'hover:border-amber-500/50',
    barClass: 'bg-amber-500 dark:bg-amber-400',
  },
  CodeChef: {
    shortCode: 'CC',
    homeUrl: 'https://www.codechef.com/contests',
    badgeClass:
      'bg-[#f5d6c9] text-[#7a2e12] border-[#c1552a]/40 dark:bg-[#4a1b0c] dark:text-[#f5c4b3] dark:border-[#7c2d12]/60',
    chipClass:
      'bg-[#f5d6c9]/90 text-[#7a2e12] border-[#c1552a]/35 hover:bg-[#efc3b0] dark:bg-[#4a1b0c]/90 dark:text-[#f5c4b3] dark:border-[#7c2d12]/50 dark:hover:bg-[#61230f]',
    dotClass: 'bg-[#c1552a] dark:bg-orange-400',
    accentBorderClass: 'hover:border-orange-500/50',
    barClass: 'bg-orange-500 dark:bg-orange-400',
  },
  AtCoder: {
    shortCode: 'AC',
    homeUrl: 'https://atcoder.jp/contests/',
    badgeClass:
      'bg-[#e2dfd3] text-[#3a3a36] border-[#6e6c64]/40 dark:bg-[#2c2c2a] dark:text-[#d3d1c7] dark:border-[#52525b]/60',
    chipClass:
      'bg-[#e2dfd3]/90 text-[#3a3a36] border-[#6e6c64]/35 hover:bg-[#d6d2c3] dark:bg-[#2c2c2a]/90 dark:text-[#d3d1c7] dark:border-[#52525b]/50 dark:hover:bg-[#3a3a37]',
    dotClass: 'bg-[#52525b] dark:bg-zinc-300',
    accentBorderClass: 'hover:border-zinc-400/60',
    barClass: 'bg-zinc-600 dark:bg-zinc-300',
  },
  GeeksforGeeks: {
    shortCode: 'GFG',
    homeUrl: 'https://practice.geeksforgeeks.org/events',
    badgeClass:
      'bg-[#d3e8bb] text-[#2c5a0c] border-[#4c7f17]/40 dark:bg-[#143308] dark:text-[#a7f3d0] dark:border-[#15803d]/55',
    chipClass:
      'bg-[#d3e8bb]/90 text-[#2c5a0c] border-[#4c7f17]/35 hover:bg-[#c3df9f] dark:bg-[#143308]/90 dark:text-[#a7f3d0] dark:border-[#15803d]/45 dark:hover:bg-[#1b460b]',
    dotClass: 'bg-[#4c7f17] dark:bg-emerald-400',
    accentBorderClass: 'hover:border-emerald-500/50',
    barClass: 'bg-emerald-600 dark:bg-emerald-400',
  },
  HackerRank: {
    shortCode: 'HR',
    homeUrl: 'https://www.hackerrank.com/contests',
    badgeClass:
      'bg-[#dcfce7] text-[#15803d] border-[#22c55e]/40 dark:bg-[#052e16] dark:text-[#86efac] dark:border-[#16a34a]/55',
    chipClass:
      'bg-[#dcfce7]/90 text-[#15803d] border-[#22c55e]/35 hover:bg-[#bbf7d0] dark:bg-[#052e16]/90 dark:text-[#86efac] dark:border-[#16a34a]/45 dark:hover:bg-[#094421]',
    dotClass: 'bg-[#16a34a] dark:bg-lime-400',
    accentBorderClass: 'hover:border-lime-500/50',
    barClass: 'bg-green-600 dark:bg-lime-400',
  },
};

const CUSTOM_PLATFORM_META: PlatformMeta = {
  shortCode: 'EXT',
  homeUrl: '#',
  badgeClass:
    'bg-violet-100 text-violet-800 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-700/60',
  chipClass:
    'bg-violet-100/90 text-violet-800 border-violet-300 hover:bg-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-700/50 dark:hover:bg-violet-900/70',
  dotClass: 'bg-violet-500 dark:bg-violet-400',
  accentBorderClass: 'hover:border-violet-500/50',
  barClass: 'bg-violet-500 dark:bg-violet-400',
};

export function getPlatformMeta(platform: string): PlatformMeta {
  if (Object.prototype.hasOwnProperty.call(PLATFORM_META, platform)) {
    return PLATFORM_META[platform as Platform];
  }
  const clean = platform.trim();
  const shortCode =
    clean
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'EXT';
  return {
    ...CUSTOM_PLATFORM_META,
    shortCode,
  };
}
