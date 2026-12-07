import type {
  BuzzerEntry,
  ExportBackupPayload,
  GameMode,
  GameModeConfig,
  HallOfFameEntry,
  Lang,
  QuestionCategory,
  QuestionTranslation,
  QuizQuestion,
  ShowSettings,
  Team,
  YouTubeSong,
} from './types.ts';
import {
  DEFAULT_SHOW_SETTINGS,
  MILLIONAIRE_LADDER,
  SAFETY_NET_INDICES,
  STEAL_DURATION_MS,
  TEAM_COLOR_PRESETS,
} from './types.ts';

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts and strictly validates an 11-character YouTube video ID from:
 * - plain 11-char ID
 * - youtube.com/watch?v=...
 * - youtu.be/...
 * - youtube.com/shorts/...
 * - youtube.com/embed/...
 * - music.youtube.com/watch?v=...
 */
export function parseYouTubeId(input: string): string | null {
  const trimmed = String(input ?? '').trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let url: URL;
  try {
    url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const allowedHosts = new Set([
    'youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtu.be',
    'youtube-nocookie.com',
  ]);
  if (!allowedHosts.has(host)) return null;

  let candidate: string | null = null;
  if (host === 'youtu.be') {
    candidate = url.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (url.pathname === '/watch') {
    candidate = url.searchParams.get('v');
  } else {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live')) {
      candidate = parts[1];
    }
  }

  if (candidate && YOUTUBE_ID_REGEX.test(candidate)) {
    return candidate;
  }
  return null;
}

/**
 * Parses an optional `t=` start time parameter from a YouTube URL (e.g. `t=45`, `t=1m15s`).
 */
export function parseYouTubeStartSeconds(input: string): number | null {
  const trimmed = String(input ?? '').trim();
  if (!trimmed.includes('t=')) return null;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const raw = url.searchParams.get('t') ?? url.searchParams.get('start');
    if (!raw) return null;
    if (/^\d+$/.test(raw)) {
      return clampNumber(parseInt(raw, 10), 0, 3600);
    }
    const match = raw.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
    if (!match) return null;
    const h = parseInt(match[1] ?? '0', 10);
    const m = parseInt(match[2] ?? '0', 10);
    const s = parseInt(match[3] ?? '0', 10);
    const total = h * 3600 + m * 60 + s;
    return total > 0 ? clampNumber(total, 0, 3600) : null;
  } catch {
    return null;
  }
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Validates optional LAN join URL: strictly http: or https:, never javascript: or data:.
 */
export function sanitizeJoinUrl(input: string): string | null {
  const trimmed = String(input ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 260) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Escapes WPA QR-code payload characters per ZXing Wi-Fi specification.
 */
export function formatWifiQrPayload(ssid: string, password: string): string {
  const escapeWifi = (v: string) => v.replace(/([\\;,:"])/g, '\\$1');
  return `WIFI:T:WPA;S:${escapeWifi(ssid)};P:${escapeWifi(password)};;`;
}

/**
 * Resolves a translation with automatic fallback to whichever language is filled in.
 */
export function getQuestionTranslation(
  question: QuizQuestion,
  lang: Lang
): QuestionTranslation {
  const preferred = question.translations[lang];
  if (preferred && preferred.prompt.trim().length > 0) {
    return preferred;
  }
  const order: Lang[] = ['de', 'en', 'es'];
  for (const fb of order) {
    const t = question.translations[fb];
    if (t && t.prompt.trim().length > 0) return t;
  }
  return preferred;
}

export function getSongHint(song: YouTubeSong, lang: Lang): string {
  const primary = song.hint[lang]?.trim();
  if (primary) return primary;
  return song.hint.en?.trim() || song.hint.de?.trim() || song.hint.es?.trim() || '';
}

/**
 * Fills empty language slots in a custom question with fallback from the first populated language.
 */
export function fillQuestionTranslations(
  partial: Partial<Record<Lang, Partial<QuestionTranslation>>>
): Record<Lang, QuestionTranslation> | null {
  const order: Lang[] = ['de', 'en', 'es'];
  let source: QuestionTranslation | null = null;

  for (const lang of order) {
    const entry = partial[lang];
    const prompt = entry?.prompt?.trim() ?? '';
    const opts = entry?.options;
    if (
      prompt.length >= 4 &&
      Array.isArray(opts) &&
      opts.length === 4 &&
      opts.every((o) => typeof o === 'string' && o.trim().length > 0)
    ) {
      source = {
        prompt: prompt.slice(0, 260),
        options: [
          opts[0].trim().slice(0, 120),
          opts[1].trim().slice(0, 120),
          opts[2].trim().slice(0, 120),
          opts[3].trim().slice(0, 120),
        ],
        fact: (entry?.fact ?? '').trim().slice(0, 320),
      };
      break;
    }
  }

  if (!source) return null;

  const result = {} as Record<Lang, QuestionTranslation>;
  for (const lang of order) {
    const entry = partial[lang];
    const prompt = entry?.prompt?.trim() || source.prompt;
    const rawOpts = entry?.options;
    const options: [string, string, string, string] = [
      rawOpts?.[0]?.trim() || source.options[0],
      rawOpts?.[1]?.trim() || source.options[1],
      rawOpts?.[2]?.trim() || source.options[2],
      rawOpts?.[3]?.trim() || source.options[3],
    ];
    const fact = entry?.fact?.trim() || source.fact;
    result[lang] = {
      prompt: prompt.slice(0, 260),
      options,
      fact: fact.slice(0, 320),
    };
  }
  return result;
}

export interface BuzzerArbitrationInput {
  phase: string;
  roundStartedAt: number | null;
  now: number;
  entityId: string;
  playerId: string;
  playerName: string;
  teamId: string | null;
  teamName: string | null;
  color: string;
  lockedOutIds: string[];
  existingWinner: BuzzerEntry | null;
  stealTargetTeamId: string | null;
}

export type BuzzerArbitrationResult =
  | { accepted: true; isFirst: true; entry: BuzzerEntry }
  | { accepted: true; isFirst: false; entry: BuzzerEntry } // recorded in ms log if within runner-up window
  | { accepted: false; reason: 'WRONG_PHASE' | 'LOCKED_OUT' | 'NOT_STEAL_TARGET' | 'DUPLICATE' };

/**
 * Pure server-authoritative buzzer arbiter with millisecond precision.
 * Accepts runner-up presses during the first 1200ms after the lock so the UI can show "+84 ms" gaps!
 */
export function arbitrateBuzzer(input: BuzzerArbitrationInput): BuzzerArbitrationResult {
  const {
    phase,
    roundStartedAt,
    now,
    entityId,
    playerId,
    playerName,
    teamId,
    teamName,
    color,
    lockedOutIds,
    existingWinner,
    stealTargetTeamId,
  } = input;

  if (lockedOutIds.includes(entityId)) {
    return { accepted: false, reason: 'LOCKED_OUT' };
  }

  if (phase === 'BUZZED' && existingWinner) {
    if (existingWinner.entityId === entityId) {
      return { accepted: false, reason: 'DUPLICATE' };
    }
    const delta = Math.max(1, now - existingWinner.pressedAt);
    if (delta <= 1500) {
      const reactionMs = Math.max(0, roundStartedAt ? now - roundStartedAt : 0);
      return {
        accepted: true,
        isFirst: false,
        entry: {
          entityId,
          playerId,
          playerName,
          teamId,
          teamName,
          color,
          pressedAt: now,
          reactionMs,
          deltaFromFirstMs: delta,
          isSteal: existingWinner.isSteal,
        },
      };
    }
    return { accepted: false, reason: 'WRONG_PHASE' };
  }

  if (phase !== 'SONG_PLAYING' && phase !== 'STEAL_WINDOW') {
    return { accepted: false, reason: 'WRONG_PHASE' };
  }

  if (phase === 'STEAL_WINDOW' && stealTargetTeamId && entityId !== stealTargetTeamId) {
    return { accepted: false, reason: 'NOT_STEAL_TARGET' };
  }

  const reactionMs = Math.max(0, roundStartedAt ? now - roundStartedAt : 0);
  const entry: BuzzerEntry = {
    entityId,
    playerId,
    playerName,
    teamId,
    teamName,
    color,
    pressedAt: now,
    reactionMs,
    deltaFromFirstMs: 0,
    isSteal: phase === 'STEAL_WINDOW',
  };
  return { accepted: true, isFirst: true, entry };
}

/**
 * Determines the next state when the moderator marks a buzzer answer WRONG.
 * Automatically computes 2-team duel direct steal target or open steal for 3+ teams / solo.
 */
export function computeStealTransition(params: {
  mode: 'TEAM_SONG' | 'TEAM_MILLIONAIRE' | 'SOLO_HYBRID';
  failedEntityId: string;
  lockedOutIds: string[];
  teams: Team[];
  activeSoloIds: string[];
  now: number;
  stealDurationMs?: number;
}): {
  shouldStartSteal: boolean;
  nextLockedOutIds: string[];
  stealEndsAt: number | null;
  stealTargetTeamId: string | null;
} {
  const durationMs =
    typeof params.stealDurationMs === 'number' && Number.isFinite(params.stealDurationMs)
      ? clampNumber(Math.round(params.stealDurationMs), 2000, 30000)
      : STEAL_DURATION_MS;

  const nextLockedOutIds = params.lockedOutIds.includes(params.failedEntityId)
    ? [...params.lockedOutIds]
    : [...params.lockedOutIds, params.failedEntityId];

  if (params.mode === 'SOLO_HYBRID') {
    const remaining = params.activeSoloIds.filter((id) => !nextLockedOutIds.includes(id));
    if (remaining.length === 0) {
      return {
        shouldStartSteal: false,
        nextLockedOutIds,
        stealEndsAt: null,
        stealTargetTeamId: null,
      };
    }
    return {
      shouldStartSteal: true,
      nextLockedOutIds,
      stealEndsAt: params.now + durationMs,
      stealTargetTeamId: null,
    };
  }

  const remainingTeams = params.teams.filter((t) => !nextLockedOutIds.includes(t.id));
  if (remainingTeams.length === 0) {
    return {
      shouldStartSteal: false,
      nextLockedOutIds,
      stealEndsAt: null,
      stealTargetTeamId: null,
    };
  }

  // In a classic 2-team duel (or when only 1 opponent remains), assign directly
  const stealTargetTeamId = remainingTeams.length === 1 ? remainingTeams[0].id : null;
  return {
    shouldStartSteal: true,
    nextLockedOutIds,
    stealEndsAt: params.now + durationMs,
    stealTargetTeamId,
  };
}

/**
 * Computes which 2 wrong option indices to eliminate for the 50:50 lifeline.
 * Deterministic when a seed integer is passed.
 */
export function computeFiftyFiftyRemoval(
  correctIndex: 0 | 1 | 2 | 3,
  seed?: number
): [number, number] {
  const wrongs = [0, 1, 2, 3].filter((i) => i !== correctIndex);
  const keepIdx =
    typeof seed === 'number'
      ? Math.abs(Math.floor(seed)) % wrongs.length
      : Math.floor(Math.random() * wrongs.length);
  const removed = wrongs.filter((_, idx) => idx !== keepIdx);
  return [removed[0], removed[1]];
}

/**
 * Tallies audience vote counts and percentages for the 4 A/B/C/D options.
 */
export function tallyAudienceVotes(
  votes: Record<string, number>
): { counts: [number, number, number, number]; percentages: [number, number, number, number]; total: number } {
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  let total = 0;
  for (const choice of Object.values(votes)) {
    if (choice >= 0 && choice <= 3 && Number.isInteger(choice)) {
      counts[choice] += 1;
      total += 1;
    }
  }
  const percentages: [number, number, number, number] =
    total === 0
      ? [0, 0, 0, 0]
      : [
          Math.round((counts[0] / total) * 100),
          Math.round((counts[1] / total) * 100),
          Math.round((counts[2] / total) * 100),
          Math.round((counts[3] / total) * 100),
        ];
  return { counts, percentages, total };
}

/**
 * Calculates points awarded for a correct Millionaire / speed answer.
 * Fast responses and active streaks grant transparent bonus points.
 */
export function calculateMillionairePoints(params: {
  stepIndex: number;
  responseMs: number;
  streak: number;
  isSoloSpeed: boolean;
}): number {
  const safeStep = clampNumber(Math.floor(params.stepIndex), 0, MILLIONAIRE_LADDER.length - 1);
  if (!params.isSoloSpeed) {
    // Classic team step points (scaled nicely for readable bar totals)
    const ladderVal = MILLIONAIRE_LADDER[safeStep];
    const safetyBonus = SAFETY_NET_INDICES.has(safeStep) ? 100 : 0;
    return ladderVal + safetyBonus;
  }
  const base = 100 + safeStep * 50;
  const speedRatio = clampNumber(1 - params.responseMs / 15000, 0, 1);
  const speedBonus = Math.round(speedRatio * 100);
  const streakMultiplier = 1 + Math.min(params.streak, 5) * 0.15;
  return Math.round((base + speedBonus) * streakMultiplier);
}

/**
 * Computes average reaction time in integer ms.
 */
export function averageReactionMs(samples: number[]): number | null {
  if (!samples.length) return null;
  const valid = samples.filter((n) => Number.isFinite(n) && n >= 0);
  if (!valid.length) return null;
  const sum = valid.reduce((a, b) => a + b, 0);
  return Math.round(sum / valid.length);
}

/**
 * Validates and sanitizes a JSON backup payload before persisting on the server.
 */
export function validateBackupPayload(raw: unknown): ExportBackupPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (!Array.isArray(obj.questions) || !Array.isArray(obj.songs)) {
    return null;
  }
  if (obj.questions.length > 400 || obj.songs.length > 400) {
    return null;
  }

  const validCategories = new Set<QuestionCategory>([
    'WORLD_FAMILY_BAR',
    'FISTERRA',
    'CAMINOS',
  ]);

  const questions: QuizQuestion[] = [];
  for (const item of obj.questions) {
    if (!item || typeof item !== 'object') continue;
    const q = item as Record<string, unknown>;
    const category = validCategories.has(q.category as QuestionCategory)
      ? (q.category as QuestionCategory)
      : 'WORLD_FAMILY_BAR';
    const difficulty = clampNumber(Math.round(Number(q.difficulty ?? 1)), 1, 15);
    const correctIndex = clampNumber(Math.round(Number(q.correctIndex ?? 0)), 0, 3) as
      | 0
      | 1
      | 2
      | 3;
    const translations = fillQuestionTranslations(
      (q.translations as Partial<Record<Lang, Partial<QuestionTranslation>>>) ?? {}
    );
    if (!translations) continue;
    const id =
      typeof q.id === 'string' && q.id.trim().length > 0
        ? q.id.trim().slice(0, 64)
        : `q_imp_${questions.length + 1}`;
    questions.push({
      id,
      category,
      difficulty,
      translations,
      correctIndex,
      isCustom: Boolean(q.isCustom),
    });
  }

  const songs: YouTubeSong[] = [];
  for (const item of obj.songs) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    const ytId = parseYouTubeId(String(s.youtubeId ?? ''));
    const title = String(s.title ?? '').trim().slice(0, 120);
    const artist = String(s.artist ?? '').trim().slice(0, 120);
    if (!ytId || !title || !artist) continue;
    const rawHint = (s.hint ?? {}) as Partial<Record<Lang, string>>;
    const fallbackHint =
      String(rawHint.de ?? rawHint.en ?? rawHint.es ?? '').trim().slice(0, 200);
    songs.push({
      id:
        typeof s.id === 'string' && s.id.trim().length > 0
          ? s.id.trim().slice(0, 64)
          : `s_imp_${songs.length + 1}`,
      youtubeId: ytId,
      title,
      artist,
      year: clampNumber(Math.round(Number(s.year ?? 2000)), 1920, 2030),
      genre: String(s.genre ?? 'Pop').trim().slice(0, 48),
      startSeconds: clampNumber(Math.round(Number(s.startSeconds ?? 0)), 0, 3600),
      clipSeconds: clampNumber(Math.round(Number(s.clipSeconds ?? 35)), 5, 180),
      hint: {
        de: String(rawHint.de ?? fallbackHint).trim().slice(0, 200),
        en: String(rawHint.en ?? fallbackHint).trim().slice(0, 200),
        es: String(rawHint.es ?? fallbackHint).trim().slice(0, 200),
      },
      riffPreset: clampNumber(Math.round(Number(s.riffPreset ?? 0)), 0, 5),
      isCustom: Boolean(s.isCustom),
    });
  }

  const hallOfFame: HallOfFameEntry[] = [];
  if (Array.isArray(obj.hallOfFame)) {
    for (const item of obj.hallOfFame.slice(0, 200)) {
      if (!item || typeof item !== 'object') continue;
      const h = item as Record<string, unknown>;
      const winnerName = String(h.winnerName ?? '').trim().slice(0, 60);
      if (!winnerName) continue;
      hallOfFame.push({
        id:
          typeof h.id === 'string' && h.id.trim().length > 0
            ? h.id.trim().slice(0, 64)
            : `hof_${hallOfFame.length + 1}`,
        date: typeof h.date === 'string' ? h.date.slice(0, 32) : new Date().toISOString(),
        mode: h.mode === 'SOLO' ? 'SOLO' : 'TEAM',
        winnerName,
        points: clampNumber(Math.round(Number(h.points ?? 0)), 0, 10000000),
        categoryHighlight: String(h.categoryHighlight ?? 'Fisterra').trim().slice(0, 80),
        playersCount: clampNumber(Math.round(Number(h.playersCount ?? 1)), 1, 500),
      });
    }
  }

  const lanJoinUrl = sanitizeJoinUrl(String(obj.lanJoinUrl ?? '')) ?? '';
  const settings = obj.settings ? sanitizeShowSettings(obj.settings) : undefined;
  let gameModes: GameModeConfig[] | undefined;
  if (Array.isArray(obj.gameModes)) {
    const parsedModes: GameModeConfig[] = [];
    for (const rawMode of obj.gameModes.slice(0, 12)) {
      const m = sanitizeGameModeConfig(rawMode, `mode_imp_${parsedModes.length + 1}`);
      if (m) parsedModes.push(m);
    }
    if (parsedModes.length > 0) gameModes = parsedModes;
  }

  if (questions.length === 0 && songs.length === 0) {
    return null;
  }

  return {
    version: 2,
    exportedAt:
      typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    lanJoinUrl,
    ...(settings ? { settings } : {}),
    ...(gameModes ? { gameModes } : {}),
    questions,
    songs,
    hallOfFame,
  };
}

export function getModeLabel(mode: GameModeConfig, lang: Lang): string {
  return (
    mode.name[lang]?.trim() ||
    mode.name.de?.trim() ||
    mode.name.en?.trim() ||
    mode.name.es?.trim() ||
    mode.baseMode
  );
}

export function getModeDescription(mode: GameModeConfig, lang: Lang): string {
  return (
    mode.description[lang]?.trim() ||
    mode.description.de?.trim() ||
    mode.description.en?.trim() ||
    mode.description.es?.trim() ||
    ''
  );
}

/**
 * Validates and normalizes a DJ-created or edited GameModeConfig (auto-filling missing languages).
 */
export function sanitizeGameModeConfig(
  raw: unknown,
  fallbackId: string,
  existing?: GameModeConfig
): GameModeConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawBase = obj.baseMode ?? existing?.baseMode ?? 'TEAM_SONG';
  const baseMode: GameMode =
    rawBase === 'TEAM_SONG' || rawBase === 'TEAM_MILLIONAIRE' || rawBase === 'SOLO_HYBRID'
      ? rawBase
      : 'TEAM_SONG';

  const rawName =
    typeof obj.name === 'string'
      ? { de: obj.name, en: obj.name, es: obj.name }
      : ((obj.name ?? existing?.name ?? {}) as Partial<Record<Lang, string>>);
  const nameFallback = String(rawName.de ?? rawName.en ?? rawName.es ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  if (nameFallback.length < 2) return null;

  const rawDesc =
    typeof obj.description === 'string'
      ? { de: obj.description, en: obj.description, es: obj.description }
      : ((obj.description ?? existing?.description ?? {}) as Partial<Record<Lang, string>>);
  const descFallback = String(rawDesc.de ?? rawDesc.en ?? rawDesc.es ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

  const defaultDeck: 'song' | 'quiz' =
    obj.defaultDeck === 'song' || obj.defaultDeck === 'quiz'
      ? obj.defaultDeck
      : baseMode === 'TEAM_MILLIONAIRE'
        ? 'quiz'
        : 'song';

  const colorCandidate = String(obj.accentColor ?? existing?.accentColor ?? TEAM_COLOR_PRESETS[0]);
  const accentColor = /^#[0-9A-Fa-f]{6}$/.test(colorCandidate)
    ? colorCandidate
    : TEAM_COLOR_PRESETS[0];

  const id =
    existing?.id ??
    (typeof obj.id === 'string' && /^[A-Za-z0-9_-]{3,48}$/.test(obj.id.trim())
      ? obj.id.trim()
      : fallbackId);

  return {
    id,
    baseMode,
    name: {
      de: String(rawName.de ?? '').trim().slice(0, 40) || nameFallback,
      en: String(rawName.en ?? '').trim().slice(0, 40) || nameFallback,
      es: String(rawName.es ?? '').trim().slice(0, 40) || nameFallback,
    },
    description: {
      de: String(rawDesc.de ?? '').trim().slice(0, 120) || descFallback,
      en: String(rawDesc.en ?? '').trim().slice(0, 120) || descFallback,
      es: String(rawDesc.es ?? '').trim().slice(0, 120) || descFallback,
    },
    defaultDeck,
    songPoints: clampNumber(
      Math.round(Number(obj.songPoints ?? existing?.songPoints ?? 100)),
      10,
      10000
    ),
    stealPoints: clampNumber(
      Math.round(Number(obj.stealPoints ?? existing?.stealPoints ?? 150)),
      10,
      10000
    ),
    stealDurationSec: clampNumber(
      Math.round(Number(obj.stealDurationSec ?? existing?.stealDurationSec ?? 5)),
      2,
      30
    ),
    audienceVoteSec: clampNumber(
      Math.round(Number(obj.audienceVoteSec ?? existing?.audienceVoteSec ?? 15)),
      5,
      60
    ),
    accentColor,
    isBuiltIn: existing?.isBuiltIn ?? Boolean(obj.isBuiltIn),
  };
}

/**
 * Validates and normalizes editable bar/show settings.
 */
export function sanitizeShowSettings(
  raw: unknown,
  current: ShowSettings = DEFAULT_SHOW_SETTINGS
): ShowSettings {
  if (!raw || typeof raw !== 'object') return { ...current };
  const obj = raw as Record<string, unknown>;
  const cleanStr = (val: unknown, fallback: string, max: number) => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.replace(/\s+/g, ' ').trim().slice(0, max);
    return trimmed.length > 0 ? trimmed : fallback;
  };
  return {
    barName: cleanStr(obj.barName, current.barName, 48),
    barSubtitle: cleanStr(obj.barSubtitle, current.barSubtitle, 80),
    wifiSsid: cleanStr(obj.wifiSsid, current.wifiSsid, 48),
    wifiPassword:
      typeof obj.wifiPassword === 'string'
        ? obj.wifiPassword.trim().slice(0, 64)
        : current.wifiPassword,
    defaultSongPoints: clampNumber(
      Math.round(Number(obj.defaultSongPoints ?? current.defaultSongPoints)),
      10,
      10000
    ),
    defaultStealPoints: clampNumber(
      Math.round(Number(obj.defaultStealPoints ?? current.defaultStealPoints)),
      10,
      10000
    ),
    defaultStealDurationSec: clampNumber(
      Math.round(Number(obj.defaultStealDurationSec ?? current.defaultStealDurationSec)),
      2,
      30
    ),
    defaultAudienceVoteSec: clampNumber(
      Math.round(Number(obj.defaultAudienceVoteSec ?? current.defaultAudienceVoteSec)),
      5,
      60
    ),
  };
}

export function validateNickname(input: string): string | null {
  const cleaned = String(input ?? '').replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2 || cleaned.length > 24) return null;
  return cleaned;
}

export function formatScore(value: number): string {
  return Math.round(value).toLocaleString('de-DE');
}

/**
 * Resolves the smartphone QR join URL (/play).
 * - Uses the DJ's explicit lanJoinUrl (deployed public URL or local bar Wi-Fi IP) when configured.
 * - Otherwise uses `currentOrigin/play` so the Beamer, DJ desk, and phones stay on the exact same
 *   live WebSocket server instance. Flags `isPrivateDevPreview` on `ais-dev-*.run.app` where
 *   external phones are blocked (HTTP 403) until the app is opened via Share/Deploy or local LAN.
 */
export function resolvePublicJoinUrl(
  lanJoinUrl: string | undefined | null,
  currentOrigin: string | undefined | null
): { url: string; isPrivateDevPreview: boolean } {
  const custom = (lanJoinUrl ?? '').trim().replace(/\/+$/, '');
  if (custom) {
    const withPlay = custom.endsWith('/play') ? custom : `${custom}/play`;
    return {
      url: withPlay,
      isPrivateDevPreview: /^https:\/\/ais-dev-[^/]+\.run\.app(\/|$)/i.test(custom),
    };
  }
  const origin = (currentOrigin ?? '').trim().replace(/\/+$/, '');
  if (!origin) {
    return { url: '/play', isPrivateDevPreview: false };
  }
  return {
    url: `${origin}/play`,
    isPrivateDevPreview: /^https:\/\/ais-dev-[^/]+\.run\.app$/i.test(origin),
  };
}

