import { NextRequest, NextResponse } from 'next/server';

export const GOOGLE_TOKEN_COOKIE = 'gcal_access_token';

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export async function GET(request: NextRequest) {
  const configured = isGoogleCalendarConfigured();
  const token = request.cookies.get(GOOGLE_TOKEN_COOKIE)?.value;
  return NextResponse.json({
    configured,
    connected: Boolean(configured && token),
  });
}
