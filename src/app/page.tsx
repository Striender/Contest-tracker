import { Suspense } from 'react';
import { connection } from 'next/server';
import { ContestTrackerDashboard } from '@/components/ContestTrackerDashboard';
import { getContestFeed } from '@/lib/contests/aggregator';

async function ContestFeedShell() {
  await connection();
  const initialFeed = await getContestFeed();
  return <ContestTrackerDashboard initialFeed={initialFeed} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
          Loading contest schedule...
        </div>
      }
    >
      <ContestFeedShell />
    </Suspense>
  );
}
