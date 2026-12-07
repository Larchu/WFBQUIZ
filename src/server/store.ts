import fs from 'node:fs';
import path from 'node:path';
import type { ExportBackupPayload, GameModeConfig, PersistedStore } from '../shared/types.ts';
import { DEFAULT_GAME_MODES, DEFAULT_SHOW_SETTINGS } from '../shared/types.ts';
import { sanitizeGameModeConfig, sanitizeShowSettings } from '../shared/gameLogic.ts';
import { SEED_HALL_OF_FAME, SEED_QUESTIONS, SEED_SONGS } from '../shared/seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const TMP_PATH = path.resolve(DATA_DIR, 'store.json.tmp');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function createDefaultStore(): PersistedStore {
  return {
    lanJoinUrl: '',
    settings: { ...DEFAULT_SHOW_SETTINGS },
    gameModes: structuredClone(DEFAULT_GAME_MODES),
    questions: structuredClone(SEED_QUESTIONS),
    songs: structuredClone(SEED_SONGS),
    hallOfFame: structuredClone(SEED_HALL_OF_FAME),
  };
}

export function loadStore(): PersistedStore {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createDefaultStore();
    saveStoreAtomic(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    const defaults = createDefaultStore();
    const loadedModes: GameModeConfig[] = [];
    if (Array.isArray(parsed.gameModes)) {
      for (const item of parsed.gameModes.slice(0, 12)) {
        const sanitized = sanitizeGameModeConfig(item, `mode_${loadedModes.length + 1}`);
        if (sanitized) loadedModes.push(sanitized);
      }
    }
    const rawSongs =
      Array.isArray(parsed.songs) && parsed.songs.length > 0
        ? parsed.songs
        : defaults.songs;
    let migratedSongs = false;
    const songs = rawSongs.map((s) => {
      if (s && s.youtubeId === 'CHekNnySAfM') {
        migratedSongs = true;
        return { ...s, youtubeId: 'HNBCVM4KbUM' };
      }
      return s;
    });
    const verifiedOpener = SEED_SONGS[0];
    if (
      verifiedOpener &&
      songs[0]?.id === 'song_queen_bohemian' &&
      !songs.some((s) => s.id === verifiedOpener.id || s.youtubeId === verifiedOpener.youtubeId)
    ) {
      songs.unshift(structuredClone(verifiedOpener));
      migratedSongs = true;
    }
    const loaded: PersistedStore = {
      adminPinHash:
        typeof parsed.adminPinHash === 'string' && parsed.adminPinHash.includes(':')
          ? parsed.adminPinHash
          : undefined,
      lanJoinUrl: typeof parsed.lanJoinUrl === 'string' ? parsed.lanJoinUrl : '',
      settings: sanitizeShowSettings(parsed.settings, defaults.settings),
      gameModes: loadedModes.length > 0 ? loadedModes : defaults.gameModes,
      questions:
        Array.isArray(parsed.questions) && parsed.questions.length > 0
          ? parsed.questions
          : defaults.questions,
      songs,
      hallOfFame: Array.isArray(parsed.hallOfFame)
        ? parsed.hallOfFame
        : defaults.hallOfFame,
    };
    if (migratedSongs) {
      try {
        saveStoreAtomic(loaded);
      } catch {
        // non-fatal
      }
    }
    return loaded;
  } catch (err) {
    console.error('[store] Failed to read store.json, using defaults:', err);
    return createDefaultStore();
  }
}

export function saveStoreAtomic(store: PersistedStore): void {
  ensureDataDir();
  const payload = JSON.stringify(store, null, 2);
  fs.writeFileSync(TMP_PATH, payload, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(TMP_PATH, STORE_PATH);
}

/**
 * Produces a clean export payload without sensitive server credentials (adminPinHash).
 */
export function buildSafeExport(store: PersistedStore): ExportBackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    lanJoinUrl: store.lanJoinUrl,
    settings: store.settings,
    gameModes: store.gameModes,
    questions: store.questions,
    songs: store.songs,
    hallOfFame: store.hallOfFame,
  };
}
