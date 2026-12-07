const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,64}$/;
const ALLOWED_THUMB_HOSTS = new Set(['i.ytimg.com', 'i9.ytimg.com', 'img.youtube.com']);

const NOISE_PARENS_RE =
  /\s*[\(\[]\s*(?:(?:official|music|lyric|lyrics|audio|hd|4k|hq|visualizer|video|mv|remaster(?:ed)?|oficial|letra|explicit|clean|full\s+song|clip\s+officiel|version|versión|\d{4})(?:\s+|[-/]\s*))+(?:official|music|lyric|lyrics|audio|hd|4k|hq|visualizer|video|mv|remaster(?:ed)?|oficial|letra|explicit|clean|version|versión|\d{4})?\s*[\)\]]|\s*[\(\[]\s*(?:official|lyrics?|audio|hd|4k|hq|visualizer|remaster(?:ed)?|letra|explicit|clean|mv|live(?:\s+at[^\)\]]*)?)\s*[\)\]]/gi;

const TRAILING_NOISE_RE = /\s*(?:\||\/\/)\s*(?:official|vevo|lyrics?|audio|hd|4k).*$/i;

/**
 * Decodes basic HTML entities returned by YouTube Data API v3 snippet strings into plain text.
 */
export function decodeBasicHtmlEntities(input: string): string {
  return String(input ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d{1,6});/g, (_m, code: string) => {
      const n = Number(code);
      return Number.isFinite(n) && n >= 32 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    });
}

/**
 * Extracts a strict YouTube playlist ID from a URL or raw ID string.
 */
export function parseYouTubePlaylistId(input: string): string | null {
  const trimmed = String(input ?? '').trim();
  if (!trimmed) return null;
  if (PLAYLIST_ID_RE.test(trimmed) && !trimmed.includes('.')) {
    return trimmed;
  }
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    if (
      host !== 'youtube.com' &&
      host !== 'm.youtube.com' &&
      host !== 'music.youtube.com' &&
      host !== 'youtu.be'
    ) {
      return null;
    }
    const list = u.searchParams.get('list')?.trim() ?? '';
    return PLAYLIST_ID_RE.test(list) ? list : null;
  } catch {
    return null;
  }
}

/**
 * Parses an ISO 8601 duration string (e.g. "PT3M45S", "PT1H2M5S") into total whole seconds.
 */
export function parseIso8601DurationSeconds(iso: string | undefined | null): number {
  const raw = String(iso ?? '').trim();
  const match = raw.match(/^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return 0;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);
  return Math.max(0, days * 86400 + hours * 3600 + minutes * 60 + seconds);
}

/**
 * Formats seconds into mm:ss (or h:mm:ss when >= 1 hour).
 */
export function formatDurationSeconds(totalSeconds: number | undefined | null): string {
  const s = Math.max(0, Math.round(Number(totalSeconds ?? 0)));
  if (!s) return '0:00';
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

/**
 * Cleans up a YouTube channel title for fallback artist attribution.
 */
export function cleanChannelArtist(channelTitle: string): string {
  return decodeBasicHtmlEntities(channelTitle)
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s+Official$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

/**
 * Splits a YouTube video title into clean { artist, title } strings, falling back to channelTitle.
 */
export function splitYouTubeArtistTitle(
  rawTitle: string,
  channelTitle: string
): { artist: string; title: string } {
  const decoded = decodeBasicHtmlEntities(rawTitle)
    .replace(NOISE_PARENS_RE, '')
    .replace(TRAILING_NOISE_RE, '')
    .replace(/\s+/g, ' ')
    .trim();

  const separators = [' - ', ' – ', ' — ', ' : '];
  for (const sep of separators) {
    const idx = decoded.indexOf(sep);
    if (idx > 0 && idx < decoded.length - sep.length) {
      const left = decoded.slice(0, idx).trim().replace(/^["']|["']$/g, '');
      const right = decoded
        .slice(idx + sep.length)
        .trim()
        .replace(/^["']|["']$/g, '')
        .replace(NOISE_PARENS_RE, '')
        .trim();
      if (left.length >= 1 && right.length >= 1) {
        return {
          artist: left.slice(0, 120),
          title: right.slice(0, 120),
        };
      }
    }
  }

  return {
    artist: cleanChannelArtist(channelTitle) || 'YouTube',
    title: (decoded || 'Untitled Track').slice(0, 120),
  };
}

/**
 * Picks a sensible blind-listening start second (usually near the first verse/chorus ~22% in).
 */
export function suggestBlindStartSeconds(durationSeconds: number, clipSeconds = 35): number {
  const dur = Math.max(0, Math.round(durationSeconds));
  if (dur <= clipSeconds + 10) return 0;
  const quarter = Math.round(dur * 0.22);
  const clamped = Math.min(quarter, Math.max(0, dur - clipSeconds - 5), 90);
  return Math.max(10, clamped);
}

/**
 * Restricts thumbnail URLs strictly to HTTPS YouTube CDN image hosts.
 */
export function sanitizeYouTubeThumbnailUrl(
  rawUrl: string | undefined | null,
  fallbackVideoId?: string
): string {
  const candidate = String(rawUrl ?? '').trim();
  if (candidate) {
    try {
      const u = new URL(candidate);
      if (u.protocol === 'https:' && ALLOWED_THUMB_HOSTS.has(u.hostname.toLowerCase())) {
        return u.toString();
      }
    } catch {
      // fall through
    }
  }
  if (fallbackVideoId && /^[A-Za-z0-9_-]{11}$/.test(fallbackVideoId)) {
    return `https://i.ytimg.com/vi/${fallbackVideoId}/mqdefault.jpg`;
  }
  return '';
}

export type YouTubeEmbedErrorCategory = 'BLOCKED' | 'NOT_FOUND' | 'INVALID' | 'PLAYER';

/**
 * Classifies YouTube IFrame Player API onError codes into actionable categories.
 */
export function classifyYouTubeEmbedError(code: number): YouTubeEmbedErrorCategory {
  if (code === 101 || code === 150 || code === 152 || code === 153) return 'BLOCKED';
  if (code === 100) return 'NOT_FOUND';
  if (code === 2) return 'INVALID';
  return 'PLAYER';
}

export type DjAudioPreference = 'auto' | 'on' | 'off';

/**
 * Determines whether the DJ desk should play audio locally:
 * - 'on': always play on DJ device (e.g. single-laptop or monitoring setup)
 * - 'off': always muted on DJ device
 * - 'auto': play locally when no external /beamer window has unlocked unmuted audio
 */
export function resolveDjAudioActive(
  preference: DjAudioPreference,
  unlockedBeamers: number
): boolean {
  if (preference === 'on') return true;
  if (preference === 'off') return false;
  return unlockedBeamers <= 0;
}

