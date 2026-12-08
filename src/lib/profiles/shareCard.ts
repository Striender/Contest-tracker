import { ALL_PLATFORMS, Platform } from '@/lib/contests/types';

export interface ShareCardConfig {
  username: string;
  displayName?: string;
  avatarUrl?: string;
  aboutMe?: string;
  linkedinUrl?: string;
  otherTitle?: string;
  otherContent?: string;
  handles: Partial<Record<Platform, string>>;
}

function toBase64Url(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);

  if (typeof Buffer !== 'undefined') {
    return Buffer.from(base64, 'base64').toString('utf8');
  }
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function sanitizeExternalUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return undefined;
}

export function encodeShareCardPayload(config: ShareCardConfig): string {
  const cleanHandles: Partial<Record<Platform, string>> = {};
  for (const p of ALL_PLATFORMS) {
    const val = config.handles[p]?.trim();
    if (val) cleanHandles[p] = val;
  }

  const compact = {
    u: config.username.trim(),
    n: config.displayName?.trim() || undefined,
    a: config.avatarUrl?.trim() || undefined,
    ab: config.aboutMe?.trim() || undefined,
    l: config.linkedinUrl?.trim() || undefined,
    ot: config.otherTitle?.trim() || undefined,
    oc: config.otherContent?.trim() || undefined,
    h: cleanHandles,
  };

  return toBase64Url(JSON.stringify(compact));
}

export function buildShareCardPath(config: ShareCardConfig): string {
  const token = encodeShareCardPayload(config);
  return `/card?d=${encodeURIComponent(token)}`;
}

export function decodeShareCardSearchParams(
  params: Record<string, string | string[] | undefined>
): ShareCardConfig {
  const getOne = (key: string): string => {
    const val = params[key];
    return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
  };

  const token = getOne('d');
  if (token) {
    try {
      const parsed = JSON.parse(fromBase64Url(token)) as {
        u?: string;
        n?: string;
        a?: string;
        ab?: string;
        l?: string;
        ot?: string;
        oc?: string;
        h?: Partial<Record<Platform, string>>;
      };

      const handles: Partial<Record<Platform, string>> = {};
      for (const p of ALL_PLATFORMS) {
        const hv = parsed.h?.[p];
        if (typeof hv === 'string' && hv.trim()) {
          handles[p] = hv.trim();
        }
      }

      return {
        username: (parsed.u ?? '').trim(),
        displayName: parsed.n?.trim(),
        avatarUrl: parsed.a?.trim(),
        aboutMe: parsed.ab?.trim(),
        linkedinUrl: parsed.l?.trim(),
        otherTitle: parsed.ot?.trim(),
        otherContent: parsed.oc?.trim(),
        handles,
      };
    } catch {
      // Fall back to explicit query params below
    }
  }

  const handles: Partial<Record<Platform, string>> = {};
  const paramMap: Record<Platform, string[]> = {
    Codeforces: ['cf', 'Codeforces'],
    LeetCode: ['lc', 'LeetCode'],
    CodeChef: ['cc', 'CodeChef'],
    AtCoder: ['ac', 'AtCoder'],
    GeeksforGeeks: ['gfg', 'GeeksforGeeks'],
    HackerRank: ['hr', 'HackerRank'],
  };

  for (const platform of ALL_PLATFORMS) {
    for (const key of paramMap[platform]) {
      const v = getOne(key).trim();
      if (v) {
        handles[platform] = v;
        break;
      }
    }
  }

  return {
    username: getOne('username').trim() || getOne('u').trim(),
    displayName: getOne('name').trim() || undefined,
    avatarUrl: getOne('img').trim() || undefined,
    aboutMe: getOne('about').trim() || undefined,
    linkedinUrl: getOne('li').trim() || undefined,
    otherTitle: getOne('otherTitle').trim() || undefined,
    otherContent: getOne('otherText').trim() || undefined,
    handles,
  };
}
