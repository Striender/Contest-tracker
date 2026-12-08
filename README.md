# SyncCP — CP & DSA Contest Tracker & Profile Hub

**SyncCP** is an automated competitive programming contest aggregator, unified coding profile analytics dashboard, and shareable developer card generator built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Cheerio**.

It pulls live schedules and profile statistics directly from **Codeforces**, **LeetCode**, **CodeChef**, **AtCoder**, **GeeksforGeeks**, and **HackerRank** with zero third-party aggregator API keys required.

---

## Features

### 1. Automated Contest & Event Tracker (`/`)
- **6 Built-in Platforms + Custom Contests:** Aggregates Codeforces, LeetCode, CodeChef, AtCoder, GeeksforGeeks, and HackerRank, plus lets users add and manage custom contests from any coding site (`Add Contest`).
- **Interactive Monthly Calendar & Queue Views:** Switch between **Split** (Calendar + Live Queue), **Monthly Calendar**, and **Cards** views.
- **Contest Site & Status Filters:** Filter by **Contest Site** (including custom sites), status (`Active & Upcoming`, `Live`, `24h`, `Past`, `Saved`, `All`), search query, and sort order.
- **Automatic Local Timezone & Live Countdowns:** Backend normalizes all times to UTC epoch seconds; client converts via `Intl.DateTimeFormat` with 1-second `setInterval` countdowns.
- **Light & Dark Theme:** Persistent theme toggle with platform-specific color chips.

### 2. Calendar Connector (`/api/calendar/feed.ics` & Google OAuth)
- **Zero-Auth Calendar Sync:** 1-click Google Calendar template links, client-side `.ics` event downloads, bulk `.ics` export, and a live auto-updating iCalendar subscription feed (`/api/calendar/feed.ics?platforms=...&ids=...`) for Google Calendar, Apple Calendar, and Outlook.
- **Optional Google Calendar API Push (OAuth 2.0):** Connect a Google account to insert upcoming contests directly into your primary calendar with 15-minute reminders (`/api/calendar/google/*`).

### 3. Unified Profile & Analytics (`/profiles`)
- **Multi-Platform Profile Sync (`POST /api/profiles`):** Connect handles across all 6 platforms (saved in `localStorage`) to aggregate:
  - **Total Questions Solved** & **Active Days**
  - **Highest Rating** & per-platform rating cards
  - **Platform Share Bar**, **Easy / Medium / Hard Donut Chart**, **Codeforces Rating Histogram**, and **Top DSA Topics**

### 4. Shareable Profile Card (`/card` & `/api/card/og`)
- Generate a live shareable `/card?d=...` URL displaying your avatar, username, **About Me**, **Questions Solved**, **Active Days**, **Highest Rating** (with platform logo), clickable icon row (**"You can find me on ..."** including LinkedIn), and an optional custom section (shown only when filled).
- Includes dynamic `1200×630` **OpenGraph PNG** generation (`/api/card/og`) for rich card previews when shared on WhatsApp, LinkedIn, or Discord, plus 1-click **Card PNG** download.

---

## Architecture

1. **Direct Platform Ingestion (`src/lib/contests/fetchers/`, `src/lib/profiles/fetchers/`):**
   - **Codeforces:** Official REST API (`contest.list`, `user.info`, `user.rating`, `user.status`)
   - **LeetCode:** Public GraphQL API (`allContests`, `topTwoContests`, `matchedUser`, `userCalendar`, `userContestRanking`)
   - **CodeChef:** Contest list JSON endpoint + profile HTML parsing via `cheerio`
   - **AtCoder:** Schedule HTML scraper via `cheerio`, official rating `history/json`, and Kenkoooo `ac_rank`
   - **GeeksforGeeks:** Events & profile JSON APIs with HTML fallback
   - **HackerRank:** Public REST contests, profile, badges, `scores_elo`, and `submission_histories`
2. **Resilient Caching & Sync (`src/lib/contests/aggregator.ts`, `src/lib/contests/cache.ts`):**
   - Concurrent per-platform fetching (`Promise.allSettled`) with per-platform cached fallback if an upstream temporarily fails.
   - 15-minute TTL with stale-while-revalidate refresh, supporting **Upstash Redis** (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), local JSON disk cache (`data/contests-cache.json`), and in-memory caching.
   - Scheduled cron support via **Vercel Cron** (`vercel.json`) or GitHub Actions hitting `/api/cron/sync`.

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Optional Environment Variables (`.env.local`)

See [.env.example](.env.example):
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — Persistent Redis cache for serverless deployments
- `CRON_SECRET` — Bearer token to protect `/api/cron/sync`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Enables direct Google Calendar OAuth event insertion (`<YOUR_ORIGIN>/api/calendar/google/callback`)

---

## Pages & API Endpoints

- `/` — Contest Tracker, Monthly Calendar, Add Contest & Calendar Connector
- `/profiles` — Connected Coding Profiles, Distributions & Share Card Builder
- `/card` — Shareable Developer Profile Card with dynamic OpenGraph metadata
- `GET /api/contests` — Cached normalized contests (`?platform=`, `?status=`, `?refresh=1`)
- `GET` / `POST /api/cron/sync` — Full 6-platform ingestion & cache refresh
- `POST /api/profiles` — Aggregates ratings, solved counts, active days, difficulty & topic stats
- `GET /api/calendar/feed.ics` — Live subscribable `.ics` calendar feed (`?platforms=`, `?ids=`)
- `GET /api/card/og` — Dynamic `1200×630` PNG card image generator
- `/api/calendar/google/*` — Optional Google Calendar OAuth 2.0 flow

---

## Optional: GitHub Actions Cron Sync

If not deploying on Vercel Cron, add `.github/workflows/sync-contests.yml` with repository variable `APP_URL` and secret `CRON_SECRET`:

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
