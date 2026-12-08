import { Contest, Platform } from '../types';
import { fetchAtCoderContests } from './atcoder';
import { fetchCodeChefContests } from './codechef';
import { fetchCodeforcesContests } from './codeforces';
import { fetchGeeksforGeeksContests } from './geeksforgeeks';
import { fetchHackerRankContests } from './hackerrank';
import { fetchLeetCodeContests } from './leetcode';

export const PLATFORM_FETCHERS: Record<Platform, () => Promise<Contest[]>> = {
  Codeforces: fetchCodeforcesContests,
  LeetCode: fetchLeetCodeContests,
  CodeChef: fetchCodeChefContests,
  AtCoder: fetchAtCoderContests,
  GeeksforGeeks: fetchGeeksforGeeksContests,
  HackerRank: fetchHackerRankContests,
};
