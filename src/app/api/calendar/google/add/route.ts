import { NextRequest, NextResponse } from 'next/server';
import { Contest } from '@/lib/contests/types';
import { GOOGLE_TOKEN_COOKIE } from '../status/route';

export async function POST(request: NextRequest) {
  const token = request.cookies.get(GOOGLE_TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { error: 'Google Calendar is not connected' },
      { status: 401 }
    );
  }

  const body = (await request.json()) as { contests?: Contest[] };
  const contests = Array.isArray(body?.contests) ? body.contests.slice(0, 25) : [];

  if (contests.length === 0) {
    return NextResponse.json(
      { error: 'No contests provided' },
      { status: 400 }
    );
  }

  let added = 0;
  const errors: string[] = [];

  for (const contest of contests) {
    const startIso = new Date(contest.startTimeUtc * 1000).toISOString();
    const endIso = new Date(contest.endTimeUtc * 1000).toISOString();

    const eventPayload = {
      summary: `[${contest.platform}] ${contest.title}`,
      location: contest.url,
      description: `Platform: ${contest.platform}\nContest URL: ${contest.url}`,
      start: { dateTime: startIso, timeZone: 'UTC' },
      end: { dateTime: endIso, timeZone: 'UTC' },
      reminders: {
        useDefault: false,
        overrides: [{ method: 'popup', minutes: 15 }],
      },
    };

    const res = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventPayload),
      }
    );

    if (res.ok) {
      added += 1;
    } else {
      const errText = await res.text();
      errors.push(`${contest.title}: HTTP ${res.status} ${errText.slice(0, 120)}`);
      if (res.status === 401) {
        break;
      }
    }
  }

  return NextResponse.json({
    ok: added > 0,
    added,
    total: contests.length,
    errors,
  });
}
