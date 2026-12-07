export type Lang = 'de' | 'en' | 'es';

export type GameMode = 'TEAM_SONG' | 'TEAM_MILLIONAIRE' | 'SOLO_HYBRID';

export interface GameModeConfig {
  id: string;
  baseMode: GameMode;
  name: Record<Lang, string>;
  description: Record<Lang, string>;
  defaultDeck: 'song' | 'quiz';
  songPoints: number; // points for correct song buzzer
  stealPoints: number; // points for correct steal buzzer
  stealDurationSec: number; // 2..30 seconds
  audienceVoteSec: number; // 5..60 seconds
  accentColor: string;
  isBuiltIn?: boolean;
}

export interface ShowSettings {
  barName: string;
  barSubtitle: string;
  wifiSsid: string;
  wifiPassword: string;
  defaultSongPoints: number;
  defaultStealPoints: number;
  defaultStealDurationSec: number;
  defaultAudienceVoteSec: number;
}

export type GamePhase =
  | 'LOBBY'
  | 'SONG_PLAYING'
  | 'BUZZED'
  | 'STEAL_WINDOW'
  | 'QUESTION_OPEN'
  | 'QUESTION_LOCKED'
  | 'REVEAL'
  | 'LEADERBOARD'
  | 'PODIUM';

export type PlayerRole = 'TEAM_PLAYER' | 'SOLO_PLAYER' | 'SPECTATOR';

export type QuestionCategory = 'WORLD_FAMILY_BAR' | 'FISTERRA' | 'CAMINOS';

export type ReactionKind = 'APPLAUSE' | 'LANTERN' | 'CHEERS' | 'SHELL' | 'MUSIC';

export type SoundEffectKind =
  | 'BUZZER'
  | 'CORRECT'
  | 'WRONG'
  | 'STEAL_TICK'
  | 'STEAL_ALARM'
  | 'LOCK_IN'
  | 'FANFARE'
  | 'DRUMROLL'
  | 'AIRHORN'
  | 'APPLAUSE'
  | 'LIGHTHOUSE_FLASH'
  | 'CONFETTI'
  | 'RIFF';

export interface QuestionTranslation {
  prompt: string;
  options: [string, string, string, string];
  fact: string;
}

export interface QuizQuestion {
  id: string;
  category: QuestionCategory;
  difficulty: number; // 1..15
  translations: Record<Lang, QuestionTranslation>;
  correctIndex: 0 | 1 | 2 | 3;
  isCustom?: boolean;
}

export interface YouTubeSong {
  id: string;
  youtubeId: string; // strict 11 chars
  title: string;
  artist: string;
  year: number;
  genre: string;
  startSeconds: number;
  clipSeconds: number;
  hint: Record<Lang, string>;
  riffPreset?: number; // fallback procedural Web Audio riff (0..5)
  thumbnailUrl?: string; // validated i.ytimg.com thumbnail
  durationSeconds?: number;
  channelTitle?: string;
  isCustom?: boolean;
}

export interface YouTubeApiTrack {
  youtubeId: string;
  rawTitle: string;
  title: string;
  artist: string;
  channelTitle: string;
  year: number;
  durationSeconds: number;
  suggestedStartSeconds: number;
  thumbnailUrl: string;
  embeddable: boolean;
  privacyStatus: string;
  regionBlocked: boolean;
}

export type YouTubeEmbedStatus = 'OK' | 'NOT_EMBEDDABLE' | 'UNAVAILABLE';

export interface YouTubeCatalogCheckResult {
  songId: string;
  youtubeId: string;
  status: YouTubeEmbedStatus;
  durationSeconds?: number;
  thumbnailUrl?: string;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  emblem: string;
  score: number;
  streak: number;
  correctCount: number;
  reactionSamples: number[];
  avgReactionMs: number | null;
  locked: boolean;
}

export interface Player {
  id: string; // persistent client UUID
  nickname: string;
  role: PlayerRole;
  teamId: string | null;
  country: string;
  caminoRoute: string;
  avatarColor: string;
  score: number;
  streak: number;
  correctCount: number;
  avgReactionMs: number | null;
  reactionSamples: number[];
  wifiConfirmed: boolean;
  connected: boolean;
  lastSeenAt: number;
}

export interface BuzzerEntry {
  entityId: string; // teamId in team mode, playerId in solo mode
  playerId: string;
  playerName: string;
  teamId: string | null;
  teamName: string | null;
  color: string;
  pressedAt: number;
  reactionMs: number;
  deltaFromFirstMs: number;
  isSteal: boolean;
}

export interface AnswerSubmission {
  entityId: string; // teamId or playerId
  playerId: string;
  playerName: string;
  teamId: string | null;
  choiceIndex: 0 | 1 | 2 | 3;
  submittedAt: number;
  responseMs: number;
}

export interface HallOfFameEntry {
  id: string;
  date: string; // ISO date string
  mode: 'TEAM' | 'SOLO';
  winnerName: string;
  points: number;
  categoryHighlight: string;
  playersCount: number;
}

export interface ActiveReaction {
  id: string;
  kind: ReactionKind;
  senderName: string;
  x: number; // 8..92 viewport percentage
  createdAt: number;
}

export interface YouTubePlaybackState {
  songId: string | null;
  playing: boolean;
  videoRevealed: boolean;
  volume: number; // 0..100
  seekToken: number;
  startAtSeconds: number;
  embedErrorCode: number | null;
  fallbackRiffActive: boolean;
}

export interface MillionaireState {
  stepIndex: number; // 0..14 (100 .. 1,000,000)
  activeTeamId: string | null; // optional hotseat team
  fiftyFiftyUsed: boolean;
  fiftyFiftyRemoved: number[]; // indices removed
  audienceUsed: boolean;
  audienceVotingActive: boolean;
  audienceVotingEndsAt: number | null;
  audienceVotes: Record<string, number>; // clientId -> 0..3
  audienceCounts: [number, number, number, number];
  swapUsed: boolean;
  timeBonusUsed: boolean;
  questionOpenedAt: number | null;
  questionEndsAt: number | null;
  answers: Record<string, AnswerSubmission>; // entityId -> submission
  revealCorrect: boolean;
}

export interface LiveGameState {
  serverTime: number;
  mode: GameMode;
  activeModeId: string;
  gameModes: GameModeConfig[];
  settings: ShowSettings;
  phase: GamePhase;
  roundNumber: number;
  rosterLocked: boolean;
  beamerLang: Lang;
  beamerSubtitleLang: Lang | null;
  lanJoinUrl: string;
  wifiSsid: string;
  wifiPassword: string;
  teams: Team[];
  players: Player[];
  activeSong: YouTubeSong | null;
  activeQuestion: QuizQuestion | null;
  roundStartedAt: number | null;
  lockedOutIds: string[]; // teamIds or playerIds locked out of current song buzzer
  buzzerWinner: BuzzerEntry | null;
  buzzerLog: BuzzerEntry[];
  stealEndsAt: number | null;
  stealTargetTeamId: string | null; // in 2-team duel, directly names opponent
  songResult: {
    status: 'NONE' | 'CORRECT' | 'STEAL_CORRECT' | 'MISSED' | 'TIMEOUT';
    winnerName: string | null;
    color: string | null;
    pointsAwarded: number;
  };
  youtube: YouTubePlaybackState;
  millionaire: MillionaireState;
  usedQuestionIds: string[];
  usedSongIds: string[];
  hallOfFame: HallOfFameEntry[];
  counts: {
    questions: number;
    songs: number;
    connectedPlayers: number;
    connectedSpectators: number;
    connectedBeamers: number;
    unlockedBeamers: number;
  };
}

export interface PersistedStore {
  adminPinHash?: string; // salt:scryptHex (NEVER exported to clients!)
  lanJoinUrl: string;
  settings: ShowSettings;
  gameModes: GameModeConfig[];
  questions: QuizQuestion[];
  songs: YouTubeSong[];
  hallOfFame: HallOfFameEntry[];
}

export interface ExportBackupPayload {
  version: number;
  exportedAt: string;
  lanJoinUrl: string;
  settings?: ShowSettings;
  gameModes?: GameModeConfig[];
  questions: QuizQuestion[];
  songs: YouTubeSong[];
  hallOfFame: HallOfFameEntry[];
}

export const MILLIONAIRE_LADDER = [
  100,
  200,
  300,
  500,
  1000, // Safety net 1 (index 4)
  2000,
  4000,
  8000,
  16000,
  32000, // Safety net 2 (index 9)
  64000,
  125000,
  250000,
  500000,
  1000000, // Top prize (index 14)
] as const;

export const SAFETY_NET_INDICES = new Set([4, 9, 14]);

export const WIFI_SSID = 'WORLD FAMILY BAR';
export const WIFI_PASSWORD = 'buscamadera';
export const LOGO_ASSET_PATH =
  '/assets/aistudio/ChatGPT-Bild_4._Nov._2026__19_18_41_9b05d7e0.png';

export const TEAM_COLOR_PRESETS = [
  '#F5A524', // Sunset Gold
  '#2EC4B6', // Atlantic Bioluminescence
  '#E85D3F', // Campfire Coral
  '#A78BFA', // Pilgrim Twilight
  '#22C55E', // Galician Pine
  '#38BDF8', // Finis Terrae Sky
  '#F472B6', // Sunset Rose
  '#FACC15', // Lighthouse Beam
] as const;

export const TEAM_EMBLEM_PRESETS = [
  '☀',
  '〰',
  '★',
  '✦',
  '♪',
  '⚓',
  '⚡',
  '❖',
] as const;

export const DEFAULT_SHOW_SETTINGS: ShowSettings = {
  barName: 'World Family Bar',
  barSubtitle: 'Avenida da Coruña 63 · Fisterra',
  wifiSsid: WIFI_SSID,
  wifiPassword: WIFI_PASSWORD,
  defaultSongPoints: 100,
  defaultStealPoints: 150,
  defaultStealDurationSec: 5,
  defaultAudienceVoteSec: 15,
};

export const DEFAULT_GAME_MODES: GameModeConfig[] = [
  {
    id: 'mode_team_song',
    baseMode: 'TEAM_SONG',
    name: {
      de: 'Songtitel erraten',
      en: 'Guess the Song',
      es: 'Adivina la canción',
    },
    description: {
      de: 'Blinde YouTube-Wiedergabe, Buzzer & 5-s-Steal',
      en: 'Blind YouTube audio, buzzer & 5s steal',
      es: 'Audio YouTube a ciegas, pulsador y robo 5 s',
    },
    defaultDeck: 'song',
    songPoints: 100,
    stealPoints: 150,
    stealDurationSec: 5,
    audienceVoteSec: 15,
    accentColor: '#E85D3F',
    isBuiltIn: true,
  },
  {
    id: 'mode_team_millionaire',
    baseMode: 'TEAM_MILLIONAIRE',
    name: {
      de: 'Wer wird Millionär',
      en: 'Millionaire Quiz',
      es: '¿Quién quiere ser millonario?',
    },
    description: {
      de: '15 Gewinnstufen, A/B/C/D & 4 Joker',
      en: '15 prize tiers, A/B/C/D & 4 lifelines',
      es: '15 niveles, A/B/C/D y 4 comodines',
    },
    defaultDeck: 'quiz',
    songPoints: 100,
    stealPoints: 150,
    stealDurationSec: 5,
    audienceVoteSec: 15,
    accentColor: '#F5A524',
    isBuiltIn: true,
  },
  {
    id: 'mode_solo_hybrid',
    baseMode: 'SOLO_HYBRID',
    name: {
      de: 'Jeder gegen Jeden',
      en: 'Free-for-All',
      es: 'Todos contra todos',
    },
    description: {
      de: 'Solo-Mix aus Speed-Quiz & Song-Buzzer',
      en: 'Solo mix of speed trivia & song buzzers',
      es: 'Mezcla individual de quiz rápido y canciones',
    },
    defaultDeck: 'song',
    songPoints: 100,
    stealPoints: 150,
    stealDurationSec: 5,
    audienceVoteSec: 15,
    accentColor: '#2EC4B6',
    isBuiltIn: true,
  },
];

export const CAMINO_ROUTES = [
  'Camino Francés',
  'Camino Portugués',
  'Camino del Norte',
  'Camino Primitivo',
  'Vía de la Plata',
  'Camino Inglés',
  'Fisterra–Muxía',
] as const;

export const GUEST_ORIGIN_LOCAL = '__LOCAL__';
export const GUEST_ORIGIN_VISITOR = '__VISITOR__';

export const STEAL_DURATION_MS = 5000;
export const AUDIENCE_VOTE_DURATION_MS = 15000;
export const REACTION_COOLDOWN_MS = 1500;
