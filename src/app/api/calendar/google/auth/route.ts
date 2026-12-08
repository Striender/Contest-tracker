import { NextRequest, NextResponse } from 'next/server';
import { isGoogleCalendarConfigured } from '../status/route';

export async function GET(request: NextRequest) {
  if (!isGoogleCalendarConfigured()) {
    return NextResponse.redirect(
      new URL('/?calendar=unconfigured', request.url)
    );
  }

  const origin = new URL(request.url).origin;
  const redirectUri = `${origin}/api/calendar/google/callback`;

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/calendar.events',
    access_type: 'online',
    prompt: 'consent',
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
