import { NextRequest, NextResponse } from 'next/server';
import { GOOGLE_TOKEN_COOKIE, isGoogleCalendarConfigured } from '../status/route';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error || !code || !isGoogleCalendarConfigured()) {
    return NextResponse.redirect(new URL('/?calendar=error', request.url));
  }

  const redirectUri = `${origin}/api/calendar/google/callback`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL('/?calendar=error', request.url));
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!tokenData.access_token) {
    return NextResponse.redirect(new URL('/?calendar=error', request.url));
  }

  const response = NextResponse.redirect(
    new URL('/?calendar=connected', request.url)
  );
  response.cookies.set(GOOGLE_TOKEN_COOKIE, tokenData.access_token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https://'),
    maxAge: tokenData.expires_in ?? 3500,
    path: '/',
  });

  return response;
}
