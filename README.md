# CP & DSA Contest Tracker

Automated competitive programming and DSA contest aggregator built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Cheerio**.

## How It Works

1. **Direct Platform Ingestion (`src/lib/contests/fetchers/`)**:
   - **Codeforces**: Official REST API (`https://codeforces.com/api/contest.list?gym=false`)
   - **LeetCode**: Public GraphQL endpoint (`https://leetcode.com/graphql`)
   - **CodeChef**: JSON contest list API (`https://www.codechef.com/api/list/contests/all`)
   - **AtCoder**: HTML schedule scraper via `cheerio` (`https://atcoder.jp/contests/?lang=en`)
   - **GeeksforGeeks**: Practice events JSON endpoint with HTML `__NEXT_DATA__` fallback
   - **HackerRank**: Public REST contests API (`https://www.hackerrank.com/rest/contests/upcoming`)

2. **Normalization & Caching (`src/lib/contests/aggregator.ts`, `src/lib/contests/cache.ts`)**:
   - Normalizes all platform timestamps (epochs, ISO strings, JST `+09:00`, IST `+05:30`) into UTC Unix epoch seconds.
   - Multi-tier caching:
     - **Upstash Redis** (when `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` are set)
     - **Local JSON cache** (`data/contests-cache.json`) + in-memory cache
     - **Per-platform fallback**: if one platform fails temporarily, its previous cached contests are preserved.
   - Scheduled cron configuration included for **Vercel Cron** (`vercel.json`) hitting `/api/cron/sync` every 15 minutes (see optional GitHub Actions snippet below).

3. **Frontend & Zero-Auth Calendar Sync (`src/components/`)**:
   - Automatic browser timezone conversion via `Intl.DateTimeFormat`
   - 1-second live countdown timers (`setInterval`)
   - Status buckets (`Active & Upcoming`, `Live`, `24h`, `Past`, `Saved`), platform filters, search & sorting
   - `localStorage` contest bookmarking
   - **Google Calendar** pre-filled template links & instant client-side **`.ics`** downloads

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Endpoints & Pages

- `/` — Contest Tracker dashboard with live countdowns, local timezone conversion, filtering, bookmarking, and **Calendar Connector**
- `/profiles` — Connect handles across all 6 platforms to aggregate total problems solved, ratings, difficulty breakdowns, Codeforces rating buckets, and top topics
- `GET /api/contests` — Returns cached normalized contests & per-platform sync health (`?platform=Codeforces`, `?status=upcoming`, `?refresh=1`)
- `GET` / `POST /api/cron/sync` — Runs a full ingestion pass across all 6 platforms (supports `Authorization: Bearer $CRON_SECRET` when `CRON_SECRET` is configured)
- `POST /api/profiles` — Fetches and aggregates ratings, solved counts, difficulty breakdowns, and topic distributions for connected handles
- `GET /api/calendar/feed.ics` — Live auto-updating iCalendar subscription feed (`?platforms=Codeforces,LeetCode`, `?ids=...`) for Google Calendar, Apple Calendar, and Outlook
- `/api/calendar/google/*` — Optional Google Calendar OAuth 2.0 direct event insertion (set `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`)

## Optional: GitHub Actions Cron Sync

If you are not deploying on Vercel Cron, add `.github/workflows/sync-contests.yml` with repository variable `APP_URL` and secret `CRON_SECRET`:

```yaml
name: Sync Contest Schedules

on:
  schedule:
    - cron: '*/15 * * * *'
  workflow_dispatch:

jobs:
  trigger-sync:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Contest Sync Endpoint
        if: ${{ vars.APP_URL != '' }}
        run: |
          curl -fsS -X POST "${{ vars.APP_URL }}/api/cron/sync" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
```
