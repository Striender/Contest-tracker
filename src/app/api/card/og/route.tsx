import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { fetchAllProfiles } from '@/lib/profiles/aggregator';
import { decodeShareCardSearchParams } from '@/lib/profiles/shareCard';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawParams: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    rawParams[key] = value;
  });

  const config = decodeShareCardSearchParams(rawParams);
  const hasHandles = Object.values(config.handles).some((v) =>
    Boolean(v?.trim())
  );
  const data = hasHandles ? await fetchAllProfiles(config.handles) : null;
  const okProfiles = data?.profiles.filter((p) => p.ok) ?? [];
  const summary = data?.summary;

  const username = config.username.trim() || okProfiles[0]?.handle || 'coder';
  const displayName =
    config.displayName?.trim() ||
    okProfiles.find((p) => p.displayName)?.displayName ||
    username;
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'S';

  const solved = summary?.totalSolved ?? 0;
  const activeDays = summary?.totalActiveDays ?? 0;
  const highest = summary?.highestRating;
  const connectedPlatforms = okProfiles.map((p) => p.platform);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#111010',
          color: '#F4F4F5',
          padding: '48px 56px',
          fontFamily: 'sans-serif',
          border: '2px solid #27272A',
        }}
      >
        {/* Top Row: Identity + SyncCP badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
            <div
              style={{
                width: '88px',
                height: '88px',
                borderRadius: '24px',
                background: 'linear-gradient(135deg, #FBBF24, #EA580C)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '36px',
                fontWeight: 800,
                color: '#111010',
              }}
            >
              {initials}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontSize: '38px', fontWeight: 800 }}>
                {displayName}
              </div>
              <div style={{ fontSize: '22px', color: '#FBBF24', fontWeight: 600 }}>
                @{username}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 20px',
              borderRadius: '999px',
              background: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: '#FCD34D',
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            SyncCP Card
          </div>
        </div>

        {/* Middle Stats Row */}
        <div style={{ display: 'flex', gap: '24px' }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              background: '#18181B',
              border: '1px solid #27272A',
              borderRadius: '22px',
              padding: '24px 28px',
            }}
          >
            <div style={{ fontSize: '18px', color: '#A1A1AA' }}>
              Questions Solved
            </div>
            <div style={{ fontSize: '48px', fontWeight: 800, marginTop: '8px' }}>
              {solved.toLocaleString('en-US')}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              background: '#18181B',
              border: '1px solid #27272A',
              borderRadius: '22px',
              padding: '24px 28px',
            }}
          >
            <div style={{ fontSize: '18px', color: '#A1A1AA' }}>Active Days</div>
            <div style={{ fontSize: '48px', fontWeight: 800, marginTop: '8px' }}>
              {activeDays.toLocaleString('en-US')}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              borderRadius: '22px',
              padding: '24px 28px',
            }}
          >
            <div style={{ fontSize: '18px', color: '#FCD34D' }}>
              Highest Rating
            </div>
            <div
              style={{
                fontSize: '48px',
                fontWeight: 800,
                color: '#FBBF24',
                marginTop: '8px',
              }}
            >
              {highest ? highest.rating.toLocaleString('en-US') : '—'}
            </div>
            <div style={{ fontSize: '18px', color: '#FDE68A' }}>
              {highest ? highest.platform : 'Unrated'}
            </div>
          </div>
        </div>

        {/* Footer: Connected Platforms */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #27272A',
            paddingTop: '20px',
            fontSize: '18px',
            color: '#A1A1AA',
          }}
        >
          <div>
            {connectedPlatforms.length > 0
              ? `Platforms: ${connectedPlatforms.join(' · ')}`
              : 'Competitive Programming Portfolio'}
          </div>
          <div style={{ color: '#FBBF24', fontWeight: 700 }}>SyncCP</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
