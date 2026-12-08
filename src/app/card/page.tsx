import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { ArrowLeft, Code2 } from 'lucide-react';
import { ProfileShareCard } from '@/components/ProfileShareCard';
import { fetchAllProfiles } from '@/lib/profiles/aggregator';
import { decodeShareCardSearchParams } from '@/lib/profiles/shareCard';

interface CardPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  searchParams,
}: CardPageProps): Promise<Metadata> {
  const params = await searchParams;
  const config = decodeShareCardSearchParams(params);
  const name = config.displayName || config.username || 'Developer';

  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    const first = Array.isArray(v) ? v[0] : v;
    if (first) query.set(k, first);
  }
  const ogUrl = `/api/card/og${query.toString() ? `?${query.toString()}` : ''}`;

  return {
    title: `${name} · SyncCP Profile Card`,
    description: `Coding profile card for @${config.username || name}: questions solved, active days, highest rating, and coding links.`,
    openGraph: {
      title: `${name} · SyncCP Profile Card`,
      description: `Questions solved, active days, highest rating & coding links for @${config.username || name}.`,
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${name} · SyncCP Profile Card`,
      images: [ogUrl],
    },
  };
}

async function ShareCardShell({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const config = decodeShareCardSearchParams(params);
  const hasHandles = Object.values(config.handles).some((v) => Boolean(v?.trim()));
  const data = hasHandles ? await fetchAllProfiles(config.handles) : null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div className="flex items-center justify-between">
        <Link
          href="/profiles"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Profiles
        </Link>

        <Link
          href="/profiles"
          className="inline-flex items-center gap-2 text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
        >
          <Code2 className="h-4 w-4" />
          Build your own SyncCP Card
        </Link>
      </div>

      <ProfileShareCard config={config} data={data} />
    </div>
  );
}

export default function ShareCardPage({ searchParams }: CardPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-10">
      <Suspense
        fallback={
          <div className="text-sm text-zinc-500 dark:text-zinc-400">
            Loading shareable profile card...
          </div>
        }
      >
        <ShareCardShell searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
