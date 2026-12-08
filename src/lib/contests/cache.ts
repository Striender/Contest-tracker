import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ContestFeedPayload } from './types';

const CACHE_KEY = 'contests:feed:v1';
const CACHE_FILE_PATH = path.join(process.cwd(), 'data', 'contests-cache.json');

let memoryCache: ContestFeedPayload | null = null;

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

async function readFromUpstash(): Promise<ContestFeedPayload | null> {
  const cfg = getUpstashConfig();
  if (!cfg) return null;

  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(CACHE_KEY)}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) return null;
    const parsed = JSON.parse(json.result) as ContestFeedPayload;
    return { ...parsed, cacheBackend: 'redis' };
  } catch {
    return null;
  }
}

async function writeToUpstash(payload: ContestFeedPayload): Promise<boolean> {
  const cfg = getUpstashConfig();
  if (!cfg) return false;

  try {
    const body = JSON.stringify({ ...payload, cacheBackend: 'redis' });
    const res = await fetch(
      `${cfg.url}/set/${encodeURIComponent(CACHE_KEY)}?EX=86400`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'text/plain',
        },
        body,
        signal: AbortSignal.timeout(3000),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function readFromFile(): Promise<ContestFeedPayload | null> {
  try {
    const raw = await fs.readFile(CACHE_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as ContestFeedPayload;
    if (!Array.isArray(parsed.contests)) return null;
    return { ...parsed, cacheBackend: 'file' };
  } catch {
    return null;
  }
}

async function writeToFile(payload: ContestFeedPayload): Promise<boolean> {
  try {
    await fs.mkdir(path.dirname(CACHE_FILE_PATH), { recursive: true });
    await fs.writeFile(
      CACHE_FILE_PATH,
      JSON.stringify({ ...payload, cacheBackend: 'file' }, null, 2),
      'utf8'
    );
    return true;
  } catch {
    // Read-only filesystems (e.g. serverless) gracefully fall back to memory/Redis
    return false;
  }
}

export async function readCachedFeed(): Promise<ContestFeedPayload | null> {
  if (memoryCache) {
    return memoryCache;
  }

  const redisData = await readFromUpstash();
  if (redisData) {
    memoryCache = redisData;
    return redisData;
  }

  const fileData = await readFromFile();
  if (fileData) {
    memoryCache = fileData;
    return fileData;
  }

  return null;
}

export async function writeCachedFeed(
  payload: ContestFeedPayload
): Promise<ContestFeedPayload> {
  const wroteRedis = await writeToUpstash(payload);
  const wroteFile = await writeToFile(payload);

  const cacheBackend: ContestFeedPayload['cacheBackend'] = wroteRedis
    ? 'redis'
    : wroteFile
      ? 'file'
      : 'memory';

  const stored: ContestFeedPayload = {
    ...payload,
    cacheBackend,
  };
  memoryCache = stored;
  return stored;
}
