import { Contest } from './types';

function toUtcCompactString(epochSeconds: number): string {
  const iso = new Date(epochSeconds * 1000).toISOString();
  // "2025-03-08T12:00:00.000Z" -> "20250308T120000Z"
  return iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildGoogleCalendarUrl(contest: Contest): string {
  const start = toUtcCompactString(contest.startTimeUtc);
  const end = toUtcCompactString(contest.endTimeUtc);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `[${contest.platform}] ${contest.title}`,
    dates: `${start}/${end}`,
    details: `Platform: ${contest.platform}\nContest URL: ${contest.url}`,
    location: contest.url,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildVEventLines(contest: Contest, nowStamp: string): string[] {
  const start = toUtcCompactString(contest.startTimeUtc);
  const end = toUtcCompactString(contest.endTimeUtc);

  return [
    'BEGIN:VEVENT',
    `UID:${contest.id}@contest-tracker.local`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(`[${contest.platform}] ${contest.title}`)}`,
    `DESCRIPTION:${escapeIcsText(`Platform: ${contest.platform}\nLink: ${contest.url}`)}`,
    `URL:${contest.url}`,
    `LOCATION:${escapeIcsText(contest.url)}`,
    'END:VEVENT',
  ];
}

export function buildMultiContestIcsContent(
  contests: Contest[],
  calendarName = 'CP & DSA Contests'
): string {
  const nowStamp = toUtcCompactString(Math.floor(Date.now() / 1000));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ContestTracker//DSA CP Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    'X-PUBLISHED-TTL:PT15M',
    'REFRESH-INTERVAL;VALUE=DURATION:PT15M',
  ];

  for (const contest of contests) {
    lines.push(...buildVEventLines(contest, nowStamp));
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildIcsContent(contest: Contest): string {
  return buildMultiContestIcsContent(
    [contest],
    `[${contest.platform}] ${contest.title}`
  );
}

function triggerIcsDownload(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}

export function downloadContestIcs(contest: Contest): void {
  triggerIcsDownload(buildIcsContent(contest), `${contest.id}.ics`);
}

export function downloadContestsBundleIcs(
  contests: Contest[],
  filename = 'cp-contests-schedule.ics'
): void {
  triggerIcsDownload(buildMultiContestIcsContent(contests), filename);
}

export function formatLocalDateTime(
  epochSeconds: number,
  timeZone?: string
): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(new Date(epochSeconds * 1000));
}

export function formatUtcDateTime(epochSeconds: number): string {
  return (
    new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }).format(new Date(epochSeconds * 1000)) + ' UTC'
  );
}

export function formatDuration(durationSeconds: number): string {
  const totalMinutes = Math.max(1, Math.round(durationSeconds / 60));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);
  return parts.join(' ');
}

export function formatCountdown(
  targetEpochSeconds: number,
  nowEpochSeconds: number
): string {
  const diff = Math.max(0, Math.floor(targetEpochSeconds - nowEpochSeconds));
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  if (days > 0) {
    return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  }
  if (hours > 0) {
    return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  }
  return `${pad(minutes)}m ${pad(seconds)}s`;
}

export function formatRelativeAge(
  pastEpochSeconds: number,
  nowEpochSeconds: number
): string {
  const diff = Math.max(0, Math.floor(nowEpochSeconds - pastEpochSeconds));
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ago`;
}
