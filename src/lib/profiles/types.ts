import { Platform } from '@/lib/contests/types';

export interface DifficultyBreakdown {
  easy: number;
  medium: number;
  hard: number;
}

export interface TopicCount {
  topic: string;
  count: number;
}

export interface RatingBucketCount {
  bucket: string;
  count: number;
}

export interface PlatformProfileStats {
  platform: Platform;
  handle: string;
  ok: boolean;
  error?: string;
  profileUrl: string;
  avatarUrl?: string;
  displayName?: string;
  rating: number | null;
  maxRating: number | null;
  rankLabel: string | null;
  contestsAttended: number | null;
  totalSolved: number;
  activeDays?: number;
  activeDates?: string[];
  difficulty?: DifficultyBreakdown;
  ratingBuckets?: RatingBucketCount[];
  topics: TopicCount[];
  fetchedAt: number;
}

export interface AggregatedProfilesResponse {
  profiles: PlatformProfileStats[];
  summary: {
    connectedCount: number;
    totalSolved: number;
    totalActiveDays: number;
    highestRating: {
      platform: Platform;
      rating: number;
      rankLabel?: string | null;
    } | null;
    totalContestsAttended: number;
    combinedDifficulty: DifficultyBreakdown;
    topTopics: TopicCount[];
    codeforcesRatingBuckets: RatingBucketCount[];
  };
  fetchedAt: number;
}
