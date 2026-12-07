import type { YouTubeApiTrack, YouTubeCatalogCheckResult, YouTubeSong } from '../shared/types.ts';
import {
  decodeBasicHtmlEntities,
  parseIso8601DurationSeconds,
  sanitizeYouTubeThumbnailUrl,
  splitYouTubeArtistTitle,
  suggestBlindStartSeconds,
} from '../shared/youtubeHelpers.ts';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const searchCache = new Map<string, CacheEntry<YouTubeApiTrack[]>>();
const videoCache = new Map<string, CacheEntry<YouTubeApiTrack | null>>();

export class YouTubeApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getYouTubeApiKey(): string {
  return (process.env.YOUTUBE_API_KEY ?? '').trim();
}

export function isYouTubeApiConfigured(): boolean {
  return getYouTubeApiKey().length > 0;
}

function readCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const hit = map.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return undefined;
  }
  return hit.value;
}

function writeCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (map.size > 150) {
    const oldest = map.keys().next().value;
    if (oldest) map.delete(oldest);
  }
  map.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
}

interface RawVideoItem {
  id?: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: {
      medium?: { url?: string };
      high?: { url?: string };
      default?: { url?: string };
    };
  };
  contentDetails?: {
    duration?: string;
    regionRestriction?: {
      blocked?: string[];
      allowed?: string[];
    };
  };
  status?: {
    embeddable?: boolean;
    privacyStatus?: string;
  };
}

async function fetchYouTubeJson<T>(
  endpoint: 'search' | 'videos' | 'playlistItems',
  params: Record<string, string>
): Promise<T> {
  const apiKey = getYouTubeApiKey();
  if (!apiKey) {
    throw new YouTubeApiError(
      503,
      'YOUTUBE_API_NOT_CONFIGURED',
      'YOUTUBE_API_KEY is not configured on the server.'
    );
  }

  // Always target strictly the official Google YouTube Data API v3 origin; pass key via header
  // so it never leaks in request URLs, logs, or upstream error messages.
  const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Goog-Api-Key': apiKey,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new YouTubeApiError(502, 'YOUTUBE_UPSTREAM_TIMEOUT', 'YouTube API request failed.');
  }

  const body = (await res.json().catch(() => ({}))) as {
    error?: { code?: number; message?: string; errors?: Array<{ reason?: string }> };
  };

  if (!res.ok) {
    const reason = body.error?.errors?.[0]?.reason ?? '';
    if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
      throw new YouTubeApiError(
        429,
        'YOUTUBE_QUOTA_EXCEEDED',
        'YouTube Data API daily quota exceeded. Try again tomorrow or add tracks manually.'
      );
    }
    if (res.status === 400 || res.status === 403) {
      if (reason === 'keyInvalid' || reason === 'accessNotConfigured' || reason === 'ipRefererBlocked') {
        throw new YouTubeApiError(
          502,
          'YOUTUBE_KEY_REJECTED',
          'YouTube Data API rejected the configured server key. Verify YOUTUBE_API_KEY and API enablement.'
        );
      }
    }
    if (res.status === 404) {
      throw new YouTubeApiError(404, 'YOUTUBE_NOT_FOUND', 'Requested YouTube resource not found.');
    }
    throw new YouTubeApiError(
      502,
      'YOUTUBE_UPSTREAM_ERROR',
      `YouTube Data API returned HTTP ${res.status}.`
    );
  }

  return body as T;
}

function normalizeVideoItem(item: RawVideoItem): YouTubeApiTrack | null {
  const youtubeId = String(item.id ?? '').trim();
  if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) return null;

  const rawTitle = decodeBasicHtmlEntities(item.snippet?.title ?? '');
  const channelTitle = decodeBasicHtmlEntities(item.snippet?.channelTitle ?? '');
  const { artist, title } = splitYouTubeArtistTitle(rawTitle, channelTitle);
  const publishedYear = Number(String(item.snippet?.publishedAt ?? '').slice(0, 4));
  const year =
    Number.isFinite(publishedYear) && publishedYear >= 1920 && publishedYear <= 2030
      ? publishedYear
      : new Date().getFullYear();

  const durationSeconds = parseIso8601DurationSeconds(item.contentDetails?.duration);
  const thumbCandidate =
    item.snippet?.thumbnails?.medium?.url ??
    item.snippet?.thumbnails?.high?.url ??
    item.snippet?.thumbnails?.default?.url;

  const regionRestriction = item.contentDetails?.regionRestriction;
  const blockedInES = Array.isArray(regionRestriction?.blocked)
    ? regionRestriction.blocked.includes('ES')
    : false;
  const restrictedAwayFromES = Array.isArray(regionRestriction?.allowed)
    ? !regionRestriction.allowed.includes('ES')
    : false;
  const regionBlocked = blockedInES || restrictedAwayFromES;

  const privacyStatus = String(item.status?.privacyStatus ?? 'public');
  const embeddable =
    item.status?.embeddable !== false &&
    (privacyStatus === 'public' || privacyStatus === 'unlisted') &&
    !regionBlocked;

  return {
    youtubeId,
    rawTitle,
    title,
    artist,
    channelTitle,
    year,
    durationSeconds,
    suggestedStartSeconds: suggestBlindStartSeconds(durationSeconds),
    thumbnailUrl: sanitizeYouTubeThumbnailUrl(thumbCandidate, youtubeId),
    embeddable,
    privacyStatus,
    regionBlocked,
  };
}

/**
 * Fetches rich metadata + embeddability status for up to 50 video IDs per API call (1 quota unit).
 */
export async function fetchYouTubeVideosByIds(ids: string[]): Promise<Map<string, YouTubeApiTrack>> {
  const validUnique = Array.from(
    new Set(ids.filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id)))
  );
  const result = new Map<string, YouTubeApiTrack>();
  const toFetch: string[] = [];

  for (const id of validUnique) {
    const cached = readCache(videoCache, id);
    if (cached !== undefined) {
      if (cached) result.set(id, cached);
    } else {
      toFetch.push(id);
    }
  }

  for (let i = 0; i < toFetch.length; i += 50) {
    const batch = toFetch.slice(i, i + 50);
    const data = await fetchYouTubeJson<{ items?: RawVideoItem[] }>('videos', {
      part: 'snippet,contentDetails,status',
      id: batch.join(','),
      maxResults: String(batch.length),
    });
    const foundIds = new Set<string>();
    for (const item of data.items ?? []) {
      const track = normalizeVideoItem(item);
      if (track) {
        foundIds.add(track.youtubeId);
        result.set(track.youtubeId, track);
        writeCache(videoCache, track.youtubeId, track);
      }
    }
    for (const id of batch) {
      if (!foundIds.has(id)) {
        writeCache(videoCache, id, null);
      }
    }
  }

  return result;
}

/**
 * Searches YouTube Data API v3 for embeddable songs and enriches every item via videos.list.
 */
export async function searchYouTubeSongs(opts: {
  query: string;
  maxResults?: number;
  musicOnly?: boolean;
}): Promise<YouTubeApiTrack[]> {
  const q = opts.query.trim().slice(0, 120);
  if (q.length < 2) return [];
  const maxResults = Math.max(1, Math.min(15, Math.round(opts.maxResults ?? 8)));
  const musicOnly = opts.musicOnly !== false;

  const cacheKey = `${q.toLowerCase()}|${maxResults}|${musicOnly ? 'm' : 'a'}`;
  const cached = readCache(searchCache, cacheKey);
  if (cached) return cached;

  const searchParams: Record<string, string> = {
    part: 'snippet',
    type: 'video',
    videoEmbeddable: 'true',
    videoSyndicated: 'true',
    regionCode: 'ES',
    maxResults: String(maxResults),
    q,
  };
  if (musicOnly) {
    searchParams.videoCategoryId = '10'; // Music category
  }

  const searchData = await fetchYouTubeJson<{
    items?: Array<{ id?: { videoId?: string } }>;
  }>('search', searchParams);

  const ids = (searchData.items ?? [])
    .map((it) => String(it.id?.videoId ?? '').trim())
    .filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id));

  if (ids.length === 0) {
    writeCache(searchCache, cacheKey, []);
    return [];
  }

  const detailMap = await fetchYouTubeVideosByIds(ids);
  const ordered: YouTubeApiTrack[] = [];
  for (const id of ids) {
    const track = detailMap.get(id);
    if (track) ordered.push(track);
  }
  // Prefer verified embeddable tracks first
  ordered.sort((a, b) => Number(b.embeddable) - Number(a.embeddable));

  writeCache(searchCache, cacheKey, ordered);
  return ordered;
}

/**
 * Fetches up to 25 items from a public YouTube playlist and checks embeddability for each.
 */
export async function fetchYouTubePlaylistTracks(
  playlistId: string,
  maxResults = 25
): Promise<YouTubeApiTrack[]> {
  const limit = Math.max(1, Math.min(50, Math.round(maxResults)));
  const plData = await fetchYouTubeJson<{
    items?: Array<{ contentDetails?: { videoId?: string } }>;
  }>('playlistItems', {
    part: 'contentDetails',
    playlistId,
    maxResults: String(limit),
  });

  const ids = (plData.items ?? [])
    .map((it) => String(it.contentDetails?.videoId ?? '').trim())
    .filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id));

  if (ids.length === 0) return [];
  const detailMap = await fetchYouTubeVideosByIds(ids);
  const tracks: YouTubeApiTrack[] = [];
  for (const id of ids) {
    const t = detailMap.get(id);
    if (t) tracks.push(t);
  }
  return tracks;
}

/**
 * Audits all existing songs in the bar library in quota-friendly batches of 50 (1 unit per batch).
 */
export async function verifySongCatalog(
  songs: YouTubeSong[]
): Promise<YouTubeCatalogCheckResult[]> {
  const ids = songs.map((s) => s.youtubeId);
  const detailMap = await fetchYouTubeVideosByIds(ids);
  return songs.map((s) => {
    const track = detailMap.get(s.youtubeId);
    if (!track) {
      return { songId: s.id, youtubeId: s.youtubeId, status: 'UNAVAILABLE' };
    }
    return {
      songId: s.id,
      youtubeId: s.youtubeId,
      status: track.embeddable ? 'OK' : 'NOT_EMBEDDABLE',
      durationSeconds: track.durationSeconds,
      thumbnailUrl: track.thumbnailUrl,
    };
  });
}
