import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  arbitrateBuzzer,
  averageReactionMs,
  calculateMillionairePoints,
  clampNumber,
  computeFiftyFiftyRemoval,
  computeStealTransition,
  fillQuestionTranslations,
  parseYouTubeId,
  sanitizeGameModeConfig,
  sanitizeJoinUrl,
  sanitizeShowSettings,
  tallyAudienceVotes,
  validateBackupPayload,
  validateNickname,
} from './src/shared/gameLogic.ts';
import {
  parseYouTubePlaylistId,
  sanitizeYouTubeThumbnailUrl,
  suggestBlindStartSeconds,
} from './src/shared/youtubeHelpers.ts';
import {
  fetchYouTubePlaylistTracks,
  fetchYouTubeVideosByIds,
  isYouTubeApiConfigured,
  searchYouTubeSongs,
  verifySongCatalog,
  YouTubeApiError,
} from './src/server/youtubeApi.ts';
import { DEFAULT_TEAMS } from './src/shared/seedData.ts';
import type {
  ActiveReaction,
  BuzzerEntry,
  GameMode,
  GameModeConfig,
  GamePhase,
  HallOfFameEntry,
  Lang,
  LiveGameState,
  MillionaireState,
  Player,
  PlayerRole,
  QuestionCategory,
  QuizQuestion,
  ReactionKind,
  SoundEffectKind,
  Team,
  YouTubeSong,
} from './src/shared/types.ts';
import {
  AUDIENCE_VOTE_DURATION_MS,
  MILLIONAIRE_LADDER,
  REACTION_COOLDOWN_MS,
  TEAM_COLOR_PRESETS,
  TEAM_EMBLEM_PRESETS,
} from './src/shared/types.ts';
import {
  checkLoginRateLimit,
  createAdminSession,
  extractBearerToken,
  getEnvAdminPin,
  hashPin,
  isAdminConfigured,
  requireAdminAuth,
  revokeAdminToken,
  validateAdminToken,
  verifyAdminPin,
} from './src/server/auth.ts';
import { buildSafeExport, loadStore, saveStoreAtomic } from './src/server/store.ts';

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Persistent catalog & Hall of Fame store
const store = loadStore();

// Live authoritative game state (single source of truth)
function createInitialMillionaireState(): MillionaireState {
  return {
    stepIndex: 0,
    activeTeamId: null,
    fiftyFiftyUsed: false,
    fiftyFiftyRemoved: [],
    audienceUsed: false,
    audienceVotingActive: false,
    audienceVotingEndsAt: null,
    audienceVotes: {},
    audienceCounts: [0, 0, 0, 0],
    swapUsed: false,
    timeBonusUsed: false,
    questionOpenedAt: null,
    questionEndsAt: null,
    answers: {},
    revealCorrect: false,
  };
}

let activeModeId: string = store.gameModes[0]?.id ?? 'mode_team_song';
let mode: GameMode = store.gameModes[0]?.baseMode ?? 'TEAM_SONG';
let phase: GamePhase = 'LOBBY';
let roundNumber = 1;
let rosterLocked = false;
let beamerLang: Lang = 'de';
let beamerSubtitleLang: Lang | null = 'en';

function getActiveModeConfig(): GameModeConfig | undefined {
  return store.gameModes.find((m) => m.id === activeModeId) ?? store.gameModes[0];
}
let teams: Team[] = structuredClone(DEFAULT_TEAMS);
const playersMap = new Map<string, Player>();
let activeSong: YouTubeSong | null = store.songs[0] ?? null;
let activeQuestion: QuizQuestion | null = store.questions[0] ?? null;
let roundStartedAt: number | null = null;
let lockedOutIds: string[] = [];
let buzzerWinner: BuzzerEntry | null = null;
let buzzerLog: BuzzerEntry[] = [];
let stealEndsAt: number | null = null;
let stealTargetTeamId: string | null = null;
let songResult: LiveGameState['songResult'] = {
  status: 'NONE',
  winnerName: null,
  color: null,
  pointsAwarded: 0,
};
let youtube: LiveGameState['youtube'] = {
  songId: activeSong?.id ?? null,
  playing: false,
  videoRevealed: false,
  volume: 85,
  seekToken: 1,
  startAtSeconds: activeSong?.startSeconds ?? 0,
  embedErrorCode: null,
  fallbackRiffActive: false,
};
let millionaire: MillionaireState = createInitialMillionaireState();
let usedQuestionIds: string[] = [];
let usedSongIds: string[] = [];

// Reaction rate-limit tracking
const lastReactionByClient = new Map<string, number>();

// Authoritative server timers
let stealTimeout: ReturnType<typeof setTimeout> | null = null;
let audienceTimeout: ReturnType<typeof setTimeout> | null = null;

function clearStealTimer(): void {
  if (stealTimeout) {
    clearTimeout(stealTimeout);
    stealTimeout = null;
  }
}

function clearAudienceTimer(): void {
  if (audienceTimeout) {
    clearTimeout(audienceTimeout);
    audienceTimeout = null;
  }
}

function buildLiveState(): LiveGameState {
  const players = Array.from(playersMap.values()).sort((a, b) => b.score - a.score);
  const connectedPlayers = players.filter((p) => p.connected && p.role !== 'SPECTATOR').length;
  const connectedSpectators = players.filter((p) => p.connected && p.role === 'SPECTATOR').length;
  let connectedBeamers = 0;
  let unlockedBeamers = 0;
  for (const c of clients) {
    if (c.ws.readyState === WebSocket.OPEN && c.role === 'beamer' && !c.isPreview) {
      connectedBeamers += 1;
      if (c.audioReady) unlockedBeamers += 1;
    }
  }

  return {
    serverTime: Date.now(),
    mode,
    activeModeId,
    gameModes: store.gameModes,
    settings: store.settings,
    phase,
    roundNumber,
    rosterLocked,
    beamerLang,
    beamerSubtitleLang,
    lanJoinUrl: store.lanJoinUrl,
    wifiSsid: store.settings.wifiSsid,
    wifiPassword: store.settings.wifiPassword,
    teams,
    players,
    activeSong,
    activeQuestion,
    roundStartedAt,
    lockedOutIds,
    buzzerWinner,
    buzzerLog,
    stealEndsAt,
    stealTargetTeamId,
    songResult,
    youtube,
    millionaire,
    usedQuestionIds,
    usedSongIds,
    hallOfFame: [...store.hallOfFame].sort((a, b) => b.points - a.points).slice(0, 40),
    counts: {
      questions: store.questions.length,
      songs: store.songs.length,
      connectedPlayers,
      connectedSpectators,
      connectedBeamers,
      unlockedBeamers,
    },
  };
}

interface ClientMeta {
  ws: WebSocket;
  clientId: string | null;
  isAdmin: boolean;
  adminToken: string | null;
  role: 'unknown' | 'play' | 'beamer' | 'admin';
  isPreview: boolean;
  audioReady: boolean;
}

const clients = new Set<ClientMeta>();

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(payload: unknown): void {
  const serialized = JSON.stringify(payload);
  for (const c of clients) {
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(serialized);
    }
  }
}

function broadcastState(): void {
  broadcast({ type: 'state:sync', state: buildLiveState() });
}

function broadcastFx(kind: SoundEffectKind, meta?: Record<string, unknown>): void {
  broadcast({ type: 'fx:trigger', kind, meta: meta ?? {}, at: Date.now() });
}

function startStealTimer(endsAt: number): void {
  clearStealTimer();
  const delay = Math.max(200, endsAt - Date.now());
  stealTimeout = setTimeout(() => {
    stealTimeout = null;
    if (phase !== 'STEAL_WINDOW') return;
    stealEndsAt = null;
    stealTargetTeamId = null;
    phase = 'REVEAL';
    songResult = {
      status: 'TIMEOUT',
      winnerName: null,
      color: null,
      pointsAwarded: 0,
    };
    youtube = {
      ...youtube,
      playing: true,
      videoRevealed: true,
      fallbackRiffActive: false,
    };
    broadcastFx('WRONG');
    broadcastState();
  }, delay);
}

function startAudienceTimer(endsAt: number): void {
  clearAudienceTimer();
  const delay = Math.max(200, endsAt - Date.now());
  audienceTimeout = setTimeout(() => {
    audienceTimeout = null;
    if (!millionaire.audienceVotingActive) return;
    millionaire = {
      ...millionaire,
      audienceVotingActive: false,
      audienceVotingEndsAt: null,
    };
    broadcastFx('LOCK_IN');
    broadcastState();
  }, delay);
}

function pickNextUnusedSong(): YouTubeSong | null {
  if (!store.songs.length) return null;
  const unused = store.songs.find((s) => !usedSongIds.includes(s.id));
  if (unused) return unused;
  usedSongIds = [];
  return store.songs[0];
}

function pickNextQuestion(targetDifficulty?: number, excludeId?: string): QuizQuestion | null {
  if (!store.questions.length) return null;
  const candidates = store.questions.filter(
    (q) => !usedQuestionIds.includes(q.id) && q.id !== excludeId
  );
  const pool =
    candidates.length > 0
      ? candidates
      : store.questions.filter((q) => q.id !== excludeId);
  if (!pool.length) return store.questions[0];
  if (typeof targetDifficulty === 'number') {
    const sorted = [...pool].sort(
      (a, b) => Math.abs(a.difficulty - targetDifficulty) - Math.abs(b.difficulty - targetDifficulty)
    );
    return sorted[0];
  }
  return pool[0];
}

function loadSong(song: YouTubeSong, autoPlayBlind: boolean): void {
  clearStealTimer();
  activeSong = song;
  lockedOutIds = [];
  buzzerWinner = null;
  buzzerLog = [];
  stealEndsAt = null;
  stealTargetTeamId = null;
  songResult = { status: 'NONE', winnerName: null, color: null, pointsAwarded: 0 };
  if (!usedSongIds.includes(song.id)) usedSongIds.push(song.id);

  youtube = {
    ...youtube,
    songId: song.id,
    playing: autoPlayBlind,
    videoRevealed: false,
    seekToken: youtube.seekToken + 1,
    startAtSeconds: song.startSeconds,
    embedErrorCode: null,
    fallbackRiffActive: false,
  };

  if (autoPlayBlind) {
    phase = 'SONG_PLAYING';
    roundStartedAt = Date.now();
    roundNumber += 1;
  }
}

function openQuestion(question: QuizQuestion): void {
  clearAudienceTimer();
  clearStealTimer();
  activeQuestion = question;
  if (!usedQuestionIds.includes(question.id)) usedQuestionIds.push(question.id);
  const now = Date.now();
  const durationMs = mode === 'SOLO_HYBRID' ? 25000 : 45000;
  phase = 'QUESTION_OPEN';
  roundNumber += 1;
  roundStartedAt = now;
  youtube = { ...youtube, playing: false, fallbackRiffActive: false };
  millionaire = {
    ...millionaire,
    fiftyFiftyRemoved: [],
    audienceVotingActive: false,
    audienceVotingEndsAt: null,
    audienceVotes: {},
    audienceCounts: [0, 0, 0, 0],
    questionOpenedAt: now,
    questionEndsAt: now + durationMs,
    answers: {},
    revealCorrect: false,
  };
}

function handleAdminCommand(msg: Record<string, unknown>): void {
  const type = String(msg.type ?? '');

  switch (type) {
    case 'admin:setMode': {
      const byId =
        typeof msg.modeId === 'string'
          ? store.gameModes.find((m) => m.id === msg.modeId)
          : undefined;
      if (byId) {
        clearStealTimer();
        clearAudienceTimer();
        activeModeId = byId.id;
        mode = byId.baseMode;
        phase = 'LOBBY';
        youtube = { ...youtube, playing: false, videoRevealed: false, fallbackRiffActive: false };
        broadcastState();
        break;
      }
      const next = msg.mode;
      if (next === 'TEAM_SONG' || next === 'TEAM_MILLIONAIRE' || next === 'SOLO_HYBRID') {
        clearStealTimer();
        clearAudienceTimer();
        mode = next;
        const matched = store.gameModes.find((m) => m.baseMode === next);
        if (matched) activeModeId = matched.id;
        phase = 'LOBBY';
        youtube = { ...youtube, playing: false, videoRevealed: false, fallbackRiffActive: false };
        broadcastState();
      }
      break;
    }

    case 'admin:setRound': {
      const nextRound = clampNumber(Math.round(Number(msg.roundNumber ?? roundNumber)), 1, 999);
      roundNumber = nextRound;
      broadcastState();
      break;
    }

    case 'admin:resetScores': {
      for (const t of teams) {
        t.score = 0;
        t.streak = 0;
        t.correctCount = 0;
        t.reactionSamples = [];
        t.avgReactionMs = null;
      }
      for (const p of playersMap.values()) {
        p.score = 0;
        p.streak = 0;
        p.correctCount = 0;
        p.reactionSamples = [];
        p.avgReactionMs = null;
      }
      broadcastState();
      break;
    }

    case 'admin:resetUsedHistory': {
      usedQuestionIds = [];
      usedSongIds = [];
      broadcastState();
      break;
    }

    case 'admin:setPhase': {
      const next = msg.phase as GamePhase;
      const allowed: GamePhase[] = ['LOBBY', 'LEADERBOARD', 'PODIUM', 'REVEAL'];
      if (allowed.includes(next)) {
        clearStealTimer();
        clearAudienceTimer();
        phase = next;
        if (next === 'LOBBY' || next === 'LEADERBOARD' || next === 'PODIUM') {
          youtube = { ...youtube, playing: false, fallbackRiffActive: false };
        }
        if (next === 'PODIUM') {
          broadcastFx('FANFARE');
          broadcastFx('CONFETTI');
        }
        broadcastState();
      }
      break;
    }

    case 'admin:setBeamerLang': {
      const l = msg.lang;
      if (l === 'de' || l === 'en' || l === 'es') {
        beamerLang = l;
      }
      if (msg.subtitleLang === null || msg.subtitleLang === '') {
        beamerSubtitleLang = null;
      } else if (
        msg.subtitleLang === 'de' ||
        msg.subtitleLang === 'en' ||
        msg.subtitleLang === 'es'
      ) {
        beamerSubtitleLang = msg.subtitleLang === beamerLang ? null : msg.subtitleLang;
      }
      broadcastState();
      break;
    }

    case 'admin:toggleRosterLock': {
      rosterLocked = !rosterLocked;
      broadcastState();
      break;
    }

    case 'admin:teamCreate': {
      if (teams.length >= 8) return;
      const name = String(msg.name ?? '').trim().slice(0, 28);
      if (name.length < 2) return;
      const color =
        typeof msg.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(msg.color)
          ? msg.color
          : TEAM_COLOR_PRESETS[teams.length % TEAM_COLOR_PRESETS.length];
      const emblem =
        typeof msg.emblem === 'string' && msg.emblem.trim().length > 0
          ? msg.emblem.trim().slice(0, 4)
          : TEAM_EMBLEM_PRESETS[teams.length % TEAM_EMBLEM_PRESETS.length];
      const score =
        typeof msg.score === 'number' && Number.isFinite(msg.score)
          ? clampNumber(Math.round(msg.score), 0, 10000000)
          : 0;
      teams.push({
        id: `team_${crypto.randomUUID().slice(0, 8)}`,
        name,
        color,
        emblem,
        score,
        streak: 0,
        correctCount: 0,
        reactionSamples: [],
        avgReactionMs: null,
        locked: false,
      });
      broadcastState();
      break;
    }

    case 'admin:teamUpdate': {
      const team = teams.find((t) => t.id === msg.teamId);
      if (!team) return;
      if (typeof msg.name === 'string') {
        const cleaned = msg.name.trim().slice(0, 28);
        if (cleaned.length >= 2) team.name = cleaned;
      }
      if (typeof msg.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(msg.color)) {
        team.color = msg.color;
      }
      if (typeof msg.emblem === 'string' && msg.emblem.trim().length > 0) {
        team.emblem = msg.emblem.trim().slice(0, 4);
      }
      if (typeof msg.locked === 'boolean') {
        team.locked = msg.locked;
      }
      if (typeof msg.score === 'number' && Number.isFinite(msg.score)) {
        team.score = clampNumber(Math.round(msg.score), 0, 10000000);
      }
      broadcastState();
      break;
    }

    case 'admin:teamDelete': {
      if (teams.length <= 2) return;
      const id = String(msg.teamId ?? '');
      teams = teams.filter((t) => t.id !== id);
      for (const p of playersMap.values()) {
        if (p.teamId === id) p.teamId = null;
      }
      if (millionaire.activeTeamId === id) millionaire.activeTeamId = null;
      broadcastState();
      break;
    }

    case 'admin:playerCreate': {
      const nickname = validateNickname(String(msg.nickname ?? ''));
      if (!nickname) return;
      const rawRole = msg.role;
      const role: PlayerRole =
        rawRole === 'SOLO_PLAYER' || rawRole === 'SPECTATOR' ? rawRole : 'TEAM_PLAYER';
      const requestedTeamId = msg.teamId ? String(msg.teamId) : null;
      const teamId =
        role === 'TEAM_PLAYER' && requestedTeamId && teams.some((t) => t.id === requestedTeamId)
          ? requestedTeamId
          : null;
      const avatarColor =
        typeof msg.avatarColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(msg.avatarColor)
          ? msg.avatarColor
          : TEAM_COLOR_PRESETS[playersMap.size % TEAM_COLOR_PRESETS.length];
      const score =
        typeof msg.score === 'number' && Number.isFinite(msg.score)
          ? clampNumber(Math.round(msg.score), 0, 10000000)
          : 0;
      const id = `dj_p_${crypto.randomUUID().slice(0, 10)}`;
      playersMap.set(id, {
        id,
        nickname,
        role,
        teamId,
        country: String(msg.country ?? '').trim().slice(0, 32),
        caminoRoute: String(msg.caminoRoute ?? '').trim().slice(0, 48),
        avatarColor,
        score,
        streak: 0,
        correctCount: 0,
        avgReactionMs: null,
        reactionSamples: [],
        wifiConfirmed: true,
        connected: true,
        lastSeenAt: Date.now(),
      });
      broadcastState();
      break;
    }

    case 'admin:playerUpdate': {
      const p = playersMap.get(String(msg.playerId ?? ''));
      if (!p) return;
      if (typeof msg.nickname === 'string') {
        const cleaned = validateNickname(msg.nickname);
        if (cleaned) p.nickname = cleaned;
      }
      if (msg.role === 'TEAM_PLAYER' || msg.role === 'SOLO_PLAYER' || msg.role === 'SPECTATOR') {
        p.role = msg.role;
        if (p.role !== 'TEAM_PLAYER') p.teamId = null;
      }
      if (msg.teamId !== undefined) {
        const tid = msg.teamId ? String(msg.teamId) : null;
        if (tid && teams.some((t) => t.id === tid)) {
          p.teamId = tid;
          p.role = 'TEAM_PLAYER';
        } else if (!tid) {
          p.teamId = null;
        }
      }
      if (typeof msg.score === 'number' && Number.isFinite(msg.score)) {
        p.score = clampNumber(Math.round(msg.score), 0, 10000000);
      }
      if (typeof msg.avatarColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(msg.avatarColor)) {
        p.avatarColor = msg.avatarColor;
      }
      if (typeof msg.country === 'string') {
        p.country = msg.country.trim().slice(0, 32);
      }
      if (typeof msg.caminoRoute === 'string') {
        p.caminoRoute = msg.caminoRoute.trim().slice(0, 48);
      }
      broadcastState();
      break;
    }

    case 'admin:playerAssignTeam': {
      const p = playersMap.get(String(msg.playerId ?? ''));
      if (!p) return;
      const targetTeamId = msg.teamId ? String(msg.teamId) : null;
      if (targetTeamId && !teams.some((t) => t.id === targetTeamId)) return;
      p.teamId = targetTeamId;
      if (targetTeamId) p.role = 'TEAM_PLAYER';
      broadcastState();
      break;
    }

    case 'admin:playerKick': {
      const pid = String(msg.playerId ?? '');
      playersMap.delete(pid);
      broadcastState();
      break;
    }

    case 'admin:adjustScore': {
      const delta = clampNumber(Math.round(Number(msg.delta ?? 0)), -1000000, 1000000);
      if (msg.teamId) {
        const t = teams.find((x) => x.id === msg.teamId);
        if (t) t.score = Math.max(0, t.score + delta);
      } else if (msg.playerId) {
        const p = playersMap.get(String(msg.playerId));
        if (p) p.score = Math.max(0, p.score + delta);
      }
      broadcastState();
      break;
    }

    case 'admin:songLoad': {
      const song = store.songs.find((s) => s.id === msg.songId);
      if (!song) return;
      loadSong(song, false);
      broadcastState();
      break;
    }

    case 'admin:songPlayBlind': {
      const target = msg.songId
        ? store.songs.find((s) => s.id === msg.songId)
        : activeSong ?? store.songs[0];
      if (!target) return;
      if (typeof msg.startSeconds === 'number' && Number.isFinite(msg.startSeconds)) {
        target.startSeconds = clampNumber(Math.round(msg.startSeconds), 0, 3600);
      }
      loadSong(target, true);
      broadcastState();
      break;
    }

    case 'admin:songTogglePlay': {
      if (!activeSong) return;
      const nextPlaying = !youtube.playing;
      youtube = { ...youtube, playing: nextPlaying };
      if (nextPlaying && phase === 'LOBBY') {
        phase = 'SONG_PLAYING';
        roundStartedAt = Date.now();
      }
      broadcastState();
      break;
    }

    case 'admin:songReveal': {
      if (!activeSong) return;
      clearStealTimer();
      stealEndsAt = null;
      stealTargetTeamId = null;
      phase = 'REVEAL';
      youtube = { ...youtube, playing: true, videoRevealed: true, fallbackRiffActive: false };
      broadcastState();
      break;
    }

    case 'admin:songSetVolume': {
      youtube = {
        ...youtube,
        volume: clampNumber(Math.round(Number(msg.volume ?? 85)), 0, 100),
      };
      broadcastState();
      break;
    }

    case 'admin:songToggleRiff': {
      if (!activeSong) return;
      const nextRiff = !youtube.fallbackRiffActive;
      youtube = { ...youtube, fallbackRiffActive: nextRiff };
      if (nextRiff) {
        broadcastFx('RIFF', { preset: activeSong.riffPreset ?? 0 });
      }
      broadcastState();
      break;
    }

    case 'admin:songNext': {
      const next = pickNextUnusedSong();
      if (!next) return;
      loadSong(next, Boolean(msg.autoPlay));
      broadcastState();
      break;
    }

    case 'admin:buzzerJudge': {
      if (phase !== 'BUZZED' || !buzzerWinner) return;
      const verdict = msg.verdict;
      if (verdict === 'CORRECT') {
        clearStealTimer();
        const isSteal = buzzerWinner.isSteal;
        const activeCfg = getActiveModeConfig();
        const pts = isSteal
          ? (activeCfg?.stealPoints ?? store.settings.defaultStealPoints ?? 150)
          : (activeCfg?.songPoints ?? store.settings.defaultSongPoints ?? 100);
        if (mode === 'SOLO_HYBRID') {
          const p = playersMap.get(buzzerWinner.playerId);
          if (p) {
            p.score += pts;
            p.streak += 1;
            p.correctCount += 1;
            p.reactionSamples.push(buzzerWinner.reactionMs);
            p.avgReactionMs = averageReactionMs(p.reactionSamples);
          }
        } else if (buzzerWinner.teamId) {
          const t = teams.find((x) => x.id === buzzerWinner!.teamId);
          if (t) {
            t.score += pts;
            t.streak += 1;
            t.correctCount += 1;
            t.reactionSamples.push(buzzerWinner.reactionMs);
            t.avgReactionMs = averageReactionMs(t.reactionSamples);
          }
        }
        songResult = {
          status: isSteal ? 'STEAL_CORRECT' : 'CORRECT',
          winnerName: buzzerWinner.teamName ?? buzzerWinner.playerName,
          color: buzzerWinner.color,
          pointsAwarded: pts,
        };
        phase = 'REVEAL';
        stealEndsAt = null;
        stealTargetTeamId = null;
        youtube = { ...youtube, playing: true, videoRevealed: true, fallbackRiffActive: false };
        broadcastFx('CORRECT');
        broadcastFx('CONFETTI', { color: buzzerWinner.color });
        broadcastState();
      } else if (verdict === 'WRONG') {
        // Reset streak on miss
        if (mode === 'SOLO_HYBRID') {
          const p = playersMap.get(buzzerWinner.playerId);
          if (p) p.streak = 0;
        } else if (buzzerWinner.teamId) {
          const t = teams.find((x) => x.id === buzzerWinner!.teamId);
          if (t) t.streak = 0;
        }

        const activeSoloIds = Array.from(playersMap.values())
          .filter((p) => p.connected && p.role !== 'SPECTATOR')
          .map((p) => p.id);

        const activeCfg = getActiveModeConfig();
        const stealDurationMs =
          (activeCfg?.stealDurationSec ?? store.settings.defaultStealDurationSec ?? 5) * 1000;

        const transition = computeStealTransition({
          mode,
          failedEntityId: buzzerWinner.entityId,
          lockedOutIds,
          teams,
          activeSoloIds,
          now: Date.now(),
          stealDurationMs,
        });

        lockedOutIds = transition.nextLockedOutIds;
        buzzerWinner = null;

        if (transition.shouldStartSteal && transition.stealEndsAt) {
          phase = 'STEAL_WINDOW';
          stealEndsAt = transition.stealEndsAt;
          stealTargetTeamId = transition.stealTargetTeamId;
          roundStartedAt = Date.now();
          youtube = { ...youtube, playing: false };
          broadcastFx('STEAL_ALARM');
          startStealTimer(transition.stealEndsAt);
        } else {
          phase = 'REVEAL';
          stealEndsAt = null;
          stealTargetTeamId = null;
          songResult = {
            status: 'MISSED',
            winnerName: null,
            color: null,
            pointsAwarded: 0,
          };
          youtube = { ...youtube, playing: true, videoRevealed: true, fallbackRiffActive: false };
          broadcastFx('WRONG');
        }
        broadcastState();
      }
      break;
    }

    case 'admin:buzzerReopen': {
      if (!activeSong) return;
      clearStealTimer();
      buzzerWinner = null;
      buzzerLog = [];
      stealEndsAt = null;
      stealTargetTeamId = null;
      phase = 'SONG_PLAYING';
      roundStartedAt = Date.now();
      youtube = { ...youtube, playing: true, videoRevealed: false };
      broadcastState();
      break;
    }

    case 'admin:questionOpen': {
      const q = msg.questionId
        ? store.questions.find((x) => x.id === msg.questionId)
        : pickNextQuestion(millionaire.stepIndex + 1);
      if (!q) return;
      openQuestion(q);
      broadcastState();
      break;
    }

    case 'admin:questionLock': {
      if (phase !== 'QUESTION_OPEN') return;
      clearAudienceTimer();
      millionaire = { ...millionaire, audienceVotingActive: false, audienceVotingEndsAt: null };
      phase = 'QUESTION_LOCKED';
      broadcastFx('DRUMROLL');
      broadcastState();
      break;
    }

    case 'admin:questionReveal': {
      if (!activeQuestion) return;
      if (millionaire.revealCorrect) return;
      clearAudienceTimer();
      millionaire = {
        ...millionaire,
        audienceVotingActive: false,
        audienceVotingEndsAt: null,
        revealCorrect: true,
      };
      phase = 'REVEAL';

      let anyCorrect = false;
      const correctIdx = activeQuestion.correctIndex;
      const isSoloSpeed = mode === 'SOLO_HYBRID';

      for (const sub of Object.values(millionaire.answers)) {
        const isCorrect = sub.choiceIndex === correctIdx;
        if (isSoloSpeed) {
          const p = playersMap.get(sub.playerId);
          if (!p) continue;
          if (isCorrect) {
            anyCorrect = true;
            const pts = calculateMillionairePoints({
              stepIndex: millionaire.stepIndex,
              responseMs: sub.responseMs,
              streak: p.streak,
              isSoloSpeed: true,
            });
            p.score += pts;
            p.streak += 1;
            p.correctCount += 1;
          } else {
            p.streak = 0;
          }
        } else if (sub.teamId) {
          const t = teams.find((x) => x.id === sub.teamId);
          if (!t) continue;
          if (isCorrect) {
            anyCorrect = true;
            const pts = calculateMillionairePoints({
              stepIndex: millionaire.stepIndex,
              responseMs: sub.responseMs,
              streak: t.streak,
              isSoloSpeed: false,
            });
            t.score += pts;
            t.streak += 1;
            t.correctCount += 1;
          } else {
            t.streak = 0;
          }
        }
      }

      if (anyCorrect) {
        broadcastFx('CORRECT');
        broadcastFx('CONFETTI');
      } else {
        broadcastFx('WRONG');
      }
      broadcastState();
      break;
    }

    case 'admin:questionStep': {
      const nextIdx =
        typeof msg.index === 'number'
          ? clampNumber(Math.round(msg.index), 0, MILLIONAIRE_LADDER.length - 1)
          : clampNumber(
              millionaire.stepIndex + Math.round(Number(msg.delta ?? 1)),
              0,
              MILLIONAIRE_LADDER.length - 1
            );
      millionaire = { ...millionaire, stepIndex: nextIdx };
      broadcastState();
      break;
    }

    case 'admin:setHotseatTeam': {
      const tid = msg.teamId ? String(msg.teamId) : null;
      millionaire = {
        ...millionaire,
        activeTeamId: tid && teams.some((t) => t.id === tid) ? tid : null,
      };
      broadcastState();
      break;
    }

    case 'admin:joker5050': {
      if (!activeQuestion || (phase !== 'QUESTION_OPEN' && phase !== 'QUESTION_LOCKED')) return;
      if (millionaire.fiftyFiftyRemoved.length > 0) return;
      const removed = computeFiftyFiftyRemoval(activeQuestion.correctIndex);
      millionaire = {
        ...millionaire,
        fiftyFiftyUsed: true,
        fiftyFiftyRemoved: removed,
      };
      broadcastFx('LOCK_IN');
      broadcastState();
      break;
    }

    case 'admin:jokerAudience': {
      if (!activeQuestion || phase !== 'QUESTION_OPEN') return;
      const activeCfg = getActiveModeConfig();
      const voteDurationMs = activeCfg
        ? activeCfg.audienceVoteSec * 1000
        : AUDIENCE_VOTE_DURATION_MS;
      const endsAt = Date.now() + voteDurationMs;
      millionaire = {
        ...millionaire,
        audienceUsed: true,
        audienceVotingActive: true,
        audienceVotingEndsAt: endsAt,
        audienceVotes: {},
        audienceCounts: [0, 0, 0, 0],
      };
      startAudienceTimer(endsAt);
      broadcastFx('LOCK_IN');
      broadcastState();
      break;
    }

    case 'admin:jokerSwap': {
      const replacement = pickNextQuestion(millionaire.stepIndex + 1, activeQuestion?.id);
      if (!replacement) return;
      millionaire = { ...millionaire, swapUsed: true };
      openQuestion(replacement);
      broadcastState();
      break;
    }

    case 'admin:jokerTime': {
      if (phase !== 'QUESTION_OPEN') return;
      const base = Math.max(Date.now(), millionaire.questionEndsAt ?? Date.now());
      millionaire = {
        ...millionaire,
        timeBonusUsed: true,
        questionEndsAt: base + 15000,
      };
      broadcastFx('LOCK_IN');
      broadcastState();
      break;
    }

    case 'admin:resetJokers': {
      millionaire = {
        ...millionaire,
        fiftyFiftyUsed: false,
        fiftyFiftyRemoved: [],
        audienceUsed: false,
        swapUsed: false,
        timeBonusUsed: false,
      };
      broadcastState();
      break;
    }

    case 'admin:fxTrigger': {
      const allowedFx = new Set<SoundEffectKind>([
        'CONFETTI',
        'LIGHTHOUSE_FLASH',
        'DRUMROLL',
        'APPLAUSE',
        'AIRHORN',
        'FANFARE',
        'BUZZER',
        'CORRECT',
        'WRONG',
      ]);
      const kind = msg.kind as SoundEffectKind;
      if (allowedFx.has(kind)) {
        broadcastFx(kind);
      }
      break;
    }

    case 'admin:saveWinnerToHall': {
      const isSolo = mode === 'SOLO_HYBRID';
      let winnerName = '';
      let points = 0;
      if (isSolo) {
        const sorted = Array.from(playersMap.values())
          .filter((p) => p.role !== 'SPECTATOR')
          .sort((a, b) => b.score - a.score);
        if (!sorted.length || sorted[0].score <= 0) return;
        winnerName = sorted[0].nickname;
        points = sorted[0].score;
      } else {
        const sorted = [...teams].sort((a, b) => b.score - a.score);
        if (!sorted.length || sorted[0].score <= 0) return;
        winnerName = sorted[0].name;
        points = sorted[0].score;
      }
      const highlight =
        mode === 'TEAM_SONG'
          ? 'Songtitel erraten'
          : mode === 'TEAM_MILLIONAIRE'
            ? 'Wer wird Millionär'
            : 'Jeder gegen Jeden';

      const entry: HallOfFameEntry = {
        id: `hof_${crypto.randomUUID().slice(0, 8)}`,
        date: new Date().toISOString(),
        mode: isSolo ? 'SOLO' : 'TEAM',
        winnerName,
        points,
        categoryHighlight: highlight,
        playersCount: Math.max(1, playersMap.size),
      };
      store.hallOfFame.unshift(entry);
      saveStoreAtomic(store);
      broadcastFx('FANFARE');
      broadcastFx('CONFETTI');
      broadcastState();
      break;
    }

    case 'admin:resetSession': {
      clearStealTimer();
      clearAudienceTimer();
      phase = 'LOBBY';
      roundNumber = 1;
      rosterLocked = false;
      lockedOutIds = [];
      buzzerWinner = null;
      buzzerLog = [];
      stealEndsAt = null;
      stealTargetTeamId = null;
      usedQuestionIds = [];
      usedSongIds = [];
      songResult = { status: 'NONE', winnerName: null, color: null, pointsAwarded: 0 };
      youtube = {
        ...youtube,
        playing: false,
        videoRevealed: false,
        embedErrorCode: null,
        fallbackRiffActive: false,
      };
      millionaire = createInitialMillionaireState();
      for (const t of teams) {
        t.score = 0;
        t.streak = 0;
        t.correctCount = 0;
        t.reactionSamples = [];
        t.avgReactionMs = null;
      }
      for (const p of playersMap.values()) {
        p.score = 0;
        p.streak = 0;
        p.correctCount = 0;
        p.reactionSamples = [];
        p.avgReactionMs = null;
      }
      broadcastState();
      break;
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Basic security headers (do not set X-Frame-Options because AI Studio renders in an iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public state snapshot
  app.get('/api/state', (_req, res) => {
    res.json(buildLiveState());
  });

  app.get('/api/hall-of-fame', (_req, res) => {
    const sorted = [...store.hallOfFame].sort((a, b) => b.points - a.points);
    res.json({ entries: sorted });
  });

  // Admin auth status & bootstrap
  app.get('/api/admin/status', (req, res) => {
    const token = extractBearerToken(req);
    res.json({
      configured: isAdminConfigured(store.adminPinHash),
      envConfigured: getEnvAdminPin().length > 0,
      authenticated: validateAdminToken(token),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (isAdminConfigured(store.adminPinHash)) {
      res.status(409).json({ error: 'Admin PIN is already configured.' });
      return;
    }
    const pin = String(req.body?.pin ?? '').trim();
    if (pin.length < 4 || pin.length > 32) {
      res.status(400).json({ error: 'PIN must be between 4 and 32 characters.' });
      return;
    }
    store.adminPinHash = hashPin(pin);
    saveStoreAtomic(store);
    const token = createAdminSession();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    if (!checkLoginRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
      return;
    }
    if (!isAdminConfigured(store.adminPinHash)) {
      res.status(409).json({ error: 'Admin PIN not configured yet.' });
      return;
    }
    const pin = String(req.body?.pin ?? '').trim();
    if (!verifyAdminPin(pin, store.adminPinHash)) {
      res.status(401).json({ error: 'Invalid PIN.' });
      return;
    }
    const token = createAdminSession();
    res.json({ token });
  });

  app.post('/api/admin/logout', (req, res) => {
    revokeAdminToken(extractBearerToken(req));
    res.json({ ok: true });
  });

  app.post('/api/admin/change-pin', requireAdminAuth, (req, res) => {
    if (getEnvAdminPin().length > 0) {
      res.status(409).json({
        error: 'PIN is managed by the server ADMIN_PIN secret and cannot be changed in the UI.',
      });
      return;
    }
    const currentPin = String(req.body?.currentPin ?? '').trim();
    const newPin = String(req.body?.newPin ?? '').trim();
    if (!verifyAdminPin(currentPin, store.adminPinHash)) {
      res.status(401).json({ error: 'Current PIN is incorrect.' });
      return;
    }
    if (newPin.length < 4 || newPin.length > 32) {
      res.status(400).json({ error: 'New PIN must be between 4 and 32 characters.' });
      return;
    }
    store.adminPinHash = hashPin(newPin);
    saveStoreAtomic(store);
    res.json({ ok: true });
  });

  // Protected Game Mode CRUD
  app.get('/api/modes', requireAdminAuth, (_req, res) => {
    res.json({ gameModes: store.gameModes, activeModeId });
  });

  app.post('/api/modes', requireAdminAuth, (req, res) => {
    if (store.gameModes.length >= 12) {
      res.status(400).json({ error: 'Maximum of 12 game modes reached.' });
      return;
    }
    const created = sanitizeGameModeConfig(
      req.body,
      `mode_${crypto.randomUUID().slice(0, 8)}`
    );
    if (!created) {
      res.status(400).json({ error: 'Mode name must be at least 2 characters.' });
      return;
    }
    created.isBuiltIn = false;
    store.gameModes.push(created);
    saveStoreAtomic(store);
    broadcastState();
    res.status(201).json({ mode: created });
  });

  app.put('/api/modes/:id', requireAdminAuth, (req, res) => {
    const idx = store.gameModes.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Game mode not found.' });
      return;
    }
    const existing = store.gameModes[idx];
    const updated = sanitizeGameModeConfig(req.body, existing.id, existing);
    if (!updated) {
      res.status(400).json({ error: 'Mode name must be at least 2 characters.' });
      return;
    }
    store.gameModes[idx] = updated;
    if (activeModeId === updated.id) {
      mode = updated.baseMode;
    }
    saveStoreAtomic(store);
    broadcastState();
    res.json({ mode: updated });
  });

  app.delete('/api/modes/:id', requireAdminAuth, (req, res) => {
    if (store.gameModes.length <= 1) {
      res.status(400).json({ error: 'At least one game mode must remain.' });
      return;
    }
    const before = store.gameModes.length;
    store.gameModes = store.gameModes.filter((m) => m.id !== req.params.id);
    if (store.gameModes.length === before) {
      res.status(404).json({ error: 'Game mode not found.' });
      return;
    }
    if (activeModeId === req.params.id) {
      const fallback = store.gameModes[0];
      activeModeId = fallback.id;
      mode = fallback.baseMode;
    }
    saveStoreAtomic(store);
    broadcastState();
    res.json({ ok: true });
  });

  // Protected Question CRUD
  app.get('/api/questions', requireAdminAuth, (_req, res) => {
    res.json({ questions: store.questions });
  });

  app.post('/api/questions', requireAdminAuth, (req, res) => {
    const validCategories = new Set<QuestionCategory>([
      'WORLD_FAMILY_BAR',
      'FISTERRA',
      'CAMINOS',
    ]);
    const category = validCategories.has(req.body?.category)
      ? (req.body.category as QuestionCategory)
      : 'WORLD_FAMILY_BAR';
    const difficulty = clampNumber(Math.round(Number(req.body?.difficulty ?? 1)), 1, 15);
    const correctIndex = clampNumber(Math.round(Number(req.body?.correctIndex ?? 0)), 0, 3) as
      | 0
      | 1
      | 2
      | 3;
    const translations = fillQuestionTranslations(req.body?.translations ?? {});
    if (!translations) {
      res.status(400).json({ error: 'Provide prompt and 4 options in at least one language.' });
      return;
    }
    const question: QuizQuestion = {
      id: `q_${crypto.randomUUID().slice(0, 8)}`,
      category,
      difficulty,
      correctIndex,
      translations,
      isCustom: true,
    };
    store.questions.unshift(question);
    saveStoreAtomic(store);
    broadcastState();
    res.status(201).json({ question });
  });

  app.put('/api/questions/:id', requireAdminAuth, (req, res) => {
    const idx = store.questions.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    const validCategories = new Set<QuestionCategory>([
      'WORLD_FAMILY_BAR',
      'FISTERRA',
      'CAMINOS',
    ]);
    const existing = store.questions[idx];
    const translations = fillQuestionTranslations(req.body?.translations ?? existing.translations);
    if (!translations) {
      res.status(400).json({ error: 'Invalid translations.' });
      return;
    }
    const updated: QuizQuestion = {
      ...existing,
      category: validCategories.has(req.body?.category) ? req.body.category : existing.category,
      difficulty: clampNumber(
        Math.round(Number(req.body?.difficulty ?? existing.difficulty)),
        1,
        15
      ),
      correctIndex: clampNumber(
        Math.round(Number(req.body?.correctIndex ?? existing.correctIndex)),
        0,
        3
      ) as 0 | 1 | 2 | 3,
      translations,
    };
    store.questions[idx] = updated;
    if (activeQuestion?.id === updated.id) activeQuestion = updated;
    saveStoreAtomic(store);
    broadcastState();
    res.json({ question: updated });
  });

  app.delete('/api/questions/:id', requireAdminAuth, (req, res) => {
    const before = store.questions.length;
    store.questions = store.questions.filter((q) => q.id !== req.params.id);
    if (store.questions.length === before) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    if (activeQuestion?.id === req.params.id) {
      activeQuestion = store.questions[0] ?? null;
    }
    saveStoreAtomic(store);
    broadcastState();
    res.json({ ok: true });
  });

  // Protected Song CRUD
  app.get('/api/songs', requireAdminAuth, (_req, res) => {
    res.json({ songs: store.songs });
  });

  app.post('/api/songs', requireAdminAuth, (req, res) => {
    const ytId = parseYouTubeId(String(req.body?.youtubeUrl ?? req.body?.youtubeId ?? ''));
    if (!ytId) {
      res.status(400).json({ error: 'Invalid YouTube link or 11-character ID.' });
      return;
    }
    const title = String(req.body?.title ?? '').trim().slice(0, 120);
    const artist = String(req.body?.artist ?? '').trim().slice(0, 120);
    if (!title || !artist) {
      res.status(400).json({ error: 'Title and artist are required.' });
      return;
    }
    const rawHint = (req.body?.hint ?? {}) as Partial<Record<Lang, string>>;
    const fbHint = String(rawHint.de ?? rawHint.en ?? rawHint.es ?? '').trim().slice(0, 200);
    const song: YouTubeSong = {
      id: `song_${crypto.randomUUID().slice(0, 8)}`,
      youtubeId: ytId,
      title,
      artist,
      year: clampNumber(Math.round(Number(req.body?.year ?? new Date().getFullYear())), 1920, 2030),
      genre: String(req.body?.genre ?? 'Bar Classic').trim().slice(0, 48),
      startSeconds: clampNumber(Math.round(Number(req.body?.startSeconds ?? 0)), 0, 3600),
      clipSeconds: clampNumber(Math.round(Number(req.body?.clipSeconds ?? 35)), 5, 180),
      hint: {
        de: String(rawHint.de ?? fbHint).trim().slice(0, 200),
        en: String(rawHint.en ?? fbHint).trim().slice(0, 200),
        es: String(rawHint.es ?? fbHint).trim().slice(0, 200),
      },
      riffPreset: clampNumber(Math.round(Number(req.body?.riffPreset ?? 0)), 0, 5),
      ...(req.body?.thumbnailUrl
        ? {
            thumbnailUrl: sanitizeYouTubeThumbnailUrl(String(req.body.thumbnailUrl), ytId),
          }
        : {}),
      ...(typeof req.body?.durationSeconds === 'number' &&
      Number.isFinite(req.body.durationSeconds) &&
      req.body.durationSeconds > 0
        ? { durationSeconds: clampNumber(Math.round(req.body.durationSeconds), 1, 86400) }
        : {}),
      ...(typeof req.body?.channelTitle === 'string' && req.body.channelTitle.trim()
        ? { channelTitle: req.body.channelTitle.trim().slice(0, 120) }
        : {}),
      isCustom: true,
    };
    store.songs.unshift(song);
    saveStoreAtomic(store);
    broadcastState();
    res.status(201).json({ song });
  });

  app.put('/api/songs/:id', requireAdminAuth, (req, res) => {
    const idx = store.songs.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Song not found.' });
      return;
    }
    const existing = store.songs[idx];
    const ytId =
      req.body?.youtubeId || req.body?.youtubeUrl
        ? parseYouTubeId(String(req.body?.youtubeUrl ?? req.body?.youtubeId))
        : existing.youtubeId;
    if (!ytId) {
      res.status(400).json({ error: 'Invalid YouTube link or ID.' });
      return;
    }
    const title = String(req.body?.title ?? existing.title).trim().slice(0, 120);
    const artist = String(req.body?.artist ?? existing.artist).trim().slice(0, 120);
    if (!title || !artist) {
      res.status(400).json({ error: 'Title and artist are required.' });
      return;
    }
    const rawHint = (req.body?.hint ?? existing.hint) as Partial<Record<Lang, string>>;
    const fbHint = String(rawHint.de ?? rawHint.en ?? rawHint.es ?? '').trim().slice(0, 200);
    const updated: YouTubeSong = {
      ...existing,
      youtubeId: ytId,
      title,
      artist,
      year: clampNumber(Math.round(Number(req.body?.year ?? existing.year)), 1920, 2030),
      genre: String(req.body?.genre ?? existing.genre).trim().slice(0, 48),
      startSeconds: clampNumber(
        Math.round(Number(req.body?.startSeconds ?? existing.startSeconds)),
        0,
        3600
      ),
      clipSeconds: clampNumber(
        Math.round(Number(req.body?.clipSeconds ?? existing.clipSeconds)),
        5,
        180
      ),
      hint: {
        de: String(rawHint.de ?? fbHint).trim().slice(0, 200),
        en: String(rawHint.en ?? fbHint).trim().slice(0, 200),
        es: String(rawHint.es ?? fbHint).trim().slice(0, 200),
      },
    };
    store.songs[idx] = updated;
    if (activeSong?.id === updated.id) activeSong = updated;
    saveStoreAtomic(store);
    broadcastState();
    res.json({ song: updated });
  });

  app.delete('/api/songs/:id', requireAdminAuth, (req, res) => {
    const before = store.songs.length;
    store.songs = store.songs.filter((s) => s.id !== req.params.id);
    if (store.songs.length === before) {
      res.status(404).json({ error: 'Song not found.' });
      return;
    }
    if (activeSong?.id === req.params.id) {
      activeSong = store.songs[0] ?? null;
    }
    saveStoreAtomic(store);
    broadcastState();
    res.json({ ok: true });
  });

  // Protected YouTube Data API v3 Server-Side Proxy Routes (key never exposed to client)
  const ytRateWindow = new Map<string, { count: number; resetAt: number }>();
  const checkYouTubeRateLimit = (key: string): boolean => {
    const now = Date.now();
    const cur = ytRateWindow.get(key);
    if (!cur || now > cur.resetAt) {
      ytRateWindow.set(key, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (cur.count >= 45) return false;
    cur.count += 1;
    return true;
  };

  const handleYouTubeError = (res: express.Response, err: unknown) => {
    if (err instanceof YouTubeApiError) {
      res.status(err.status).json({ error: err.message, code: err.code });
      return;
    }
    res.status(502).json({ error: 'YouTube Data API error.', code: 'YOUTUBE_UPSTREAM_ERROR' });
  };

  app.get('/api/youtube/status', requireAdminAuth, (_req, res) => {
    res.json({ configured: isYouTubeApiConfigured() });
  });

  app.get('/api/youtube/search', requireAdminAuth, async (req, res) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'admin';
    if (!checkYouTubeRateLimit(ip)) {
      res.status(429).json({ error: 'Too many YouTube searches. Wait a minute.', code: 'RATE_LIMITED' });
      return;
    }
    const q = String(req.query.q ?? '').trim();
    if (q.length < 2 || q.length > 120) {
      res.status(400).json({ error: 'Search query must be between 2 and 120 characters.' });
      return;
    }
    const maxResults = clampNumber(Number(req.query.maxResults ?? 8), 1, 15);
    const musicOnly = String(req.query.musicOnly ?? '1') !== '0';
    try {
      const tracks = await searchYouTubeSongs({ query: q, maxResults, musicOnly });
      res.json({ tracks });
    } catch (err) {
      handleYouTubeError(res, err);
    }
  });

  app.get('/api/youtube/video/:id', requireAdminAuth, async (req, res) => {
    const ytId = parseYouTubeId(String(req.params.id ?? ''));
    if (!ytId) {
      res.status(400).json({ error: 'Invalid YouTube video ID.' });
      return;
    }
    try {
      const map = await fetchYouTubeVideosByIds([ytId]);
      const track = map.get(ytId);
      if (!track) {
        res.status(404).json({ error: 'Video not found or unavailable.', code: 'YOUTUBE_NOT_FOUND' });
        return;
      }
      res.json({ track });
    } catch (err) {
      handleYouTubeError(res, err);
    }
  });

  app.get('/api/youtube/playlist', requireAdminAuth, async (req, res) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'admin';
    if (!checkYouTubeRateLimit(ip)) {
      res.status(429).json({ error: 'Too many YouTube requests. Wait a minute.', code: 'RATE_LIMITED' });
      return;
    }
    const raw = String(req.query.url ?? req.query.list ?? '').trim();
    const playlistId = parseYouTubePlaylistId(raw);
    if (!playlistId) {
      res.status(400).json({ error: 'Invalid YouTube playlist URL or ID.' });
      return;
    }
    const maxResults = clampNumber(Number(req.query.maxResults ?? 25), 1, 50);
    try {
      const tracks = await fetchYouTubePlaylistTracks(playlistId, maxResults);
      res.json({ playlistId, tracks });
    } catch (err) {
      handleYouTubeError(res, err);
    }
  });

  app.post('/api/youtube/playlist/import', requireAdminAuth, async (req, res) => {
    const raw = String(req.body?.url ?? req.body?.playlistId ?? '').trim();
    const playlistId = parseYouTubePlaylistId(raw);
    if (!playlistId) {
      res.status(400).json({ error: 'Invalid YouTube playlist URL or ID.' });
      return;
    }
    const maxResults = clampNumber(Number(req.body?.maxResults ?? 25), 1, 50);
    const onlyEmbeddable = req.body?.onlyEmbeddable !== false;
    const genre = String(req.body?.genre ?? 'YouTube Playlist').trim().slice(0, 48) || 'YouTube Playlist';
    try {
      const tracks = await fetchYouTubePlaylistTracks(playlistId, maxResults);
      const existingIds = new Set(store.songs.map((s) => s.youtubeId));
      const added: YouTubeSong[] = [];
      let skippedDuplicate = 0;
      let skippedBlocked = 0;

      for (const tr of tracks) {
        if (onlyEmbeddable && !tr.embeddable) {
          skippedBlocked += 1;
          continue;
        }
        if (existingIds.has(tr.youtubeId)) {
          skippedDuplicate += 1;
          continue;
        }
        const song: YouTubeSong = {
          id: `song_${crypto.randomUUID().slice(0, 8)}`,
          youtubeId: tr.youtubeId,
          title: tr.title,
          artist: tr.artist,
          year: tr.year,
          genre,
          startSeconds: tr.suggestedStartSeconds || suggestBlindStartSeconds(tr.durationSeconds),
          clipSeconds: 35,
          hint: {
            de: `${tr.year} · ${genre}`,
            en: `${tr.year} · ${genre}`,
            es: `${tr.year} · ${genre}`,
          },
          riffPreset: added.length % 6,
          thumbnailUrl: tr.thumbnailUrl,
          durationSeconds: tr.durationSeconds,
          channelTitle: tr.channelTitle,
          isCustom: true,
        };
        existingIds.add(tr.youtubeId);
        added.push(song);
      }

      if (added.length > 0) {
        store.songs = [...added, ...store.songs].slice(0, 500);
        saveStoreAtomic(store);
        broadcastState();
      }
      res.status(201).json({
        addedCount: added.length,
        skippedDuplicate,
        skippedBlocked,
        totalScanned: tracks.length,
        songs: added,
      });
    } catch (err) {
      handleYouTubeError(res, err);
    }
  });

  app.post('/api/youtube/verify-catalog', requireAdminAuth, async (_req, res) => {
    try {
      const results = await verifySongCatalog(store.songs);
      let enriched = false;
      const byId = new Map(results.map((r) => [r.songId, r]));
      for (const s of store.songs) {
        const hit = byId.get(s.id);
        if (hit && hit.status === 'OK') {
          if (hit.thumbnailUrl && !s.thumbnailUrl) {
            s.thumbnailUrl = hit.thumbnailUrl;
            enriched = true;
          }
          if (hit.durationSeconds && !s.durationSeconds) {
            s.durationSeconds = hit.durationSeconds;
            enriched = true;
          }
        }
      }
      if (enriched) {
        saveStoreAtomic(store);
        broadcastState();
      }
      res.json({ results });
    } catch (err) {
      handleYouTubeError(res, err);
    }
  });

  app.post('/api/hall-of-fame', requireAdminAuth, (req, res) => {
    const winnerName = String(req.body?.winnerName ?? '').trim().slice(0, 60);
    if (winnerName.length < 2) {
      res.status(400).json({ error: 'Winner name must be at least 2 characters.' });
      return;
    }
    const entry: HallOfFameEntry = {
      id: `hof_${crypto.randomUUID().slice(0, 8)}`,
      date:
        typeof req.body?.date === 'string' && req.body.date.trim()
          ? req.body.date.trim().slice(0, 32)
          : new Date().toISOString(),
      mode: req.body?.mode === 'SOLO' ? 'SOLO' : 'TEAM',
      winnerName,
      points: clampNumber(Math.round(Number(req.body?.points ?? 0)), 0, 10000000),
      categoryHighlight:
        String(req.body?.categoryHighlight ?? 'Fisterra').trim().slice(0, 80) || 'Fisterra',
      playersCount: clampNumber(Math.round(Number(req.body?.playersCount ?? 1)), 1, 500),
    };
    store.hallOfFame.unshift(entry);
    store.hallOfFame = store.hallOfFame.sort((a, b) => b.points - a.points).slice(0, 100);
    saveStoreAtomic(store);
    broadcastState();
    res.status(201).json({ entry });
  });

  app.put('/api/hall-of-fame/:id', requireAdminAuth, (req, res) => {
    const idx = store.hallOfFame.findIndex((h) => h.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Entry not found.' });
      return;
    }
    const existing = store.hallOfFame[idx];
    const winnerName = String(req.body?.winnerName ?? existing.winnerName).trim().slice(0, 60);
    if (winnerName.length < 2) {
      res.status(400).json({ error: 'Winner name must be at least 2 characters.' });
      return;
    }
    const updated: HallOfFameEntry = {
      ...existing,
      winnerName,
      mode: req.body?.mode === 'SOLO' ? 'SOLO' : req.body?.mode === 'TEAM' ? 'TEAM' : existing.mode,
      points: clampNumber(Math.round(Number(req.body?.points ?? existing.points)), 0, 10000000),
      categoryHighlight:
        String(req.body?.categoryHighlight ?? existing.categoryHighlight)
          .trim()
          .slice(0, 80) || existing.categoryHighlight,
      playersCount: clampNumber(
        Math.round(Number(req.body?.playersCount ?? existing.playersCount)),
        1,
        500
      ),
    };
    store.hallOfFame[idx] = updated;
    store.hallOfFame = store.hallOfFame.sort((a, b) => b.points - a.points);
    saveStoreAtomic(store);
    broadcastState();
    res.json({ entry: updated });
  });

  app.delete('/api/hall-of-fame/:id', requireAdminAuth, (req, res) => {
    store.hallOfFame = store.hallOfFame.filter((h) => h.id !== req.params.id);
    saveStoreAtomic(store);
    broadcastState();
    res.json({ ok: true });
  });

  // Settings: Bar profile, Wi-Fi QR credentials, default scoring/timers & LAN URL
  app.get('/api/settings', requireAdminAuth, (_req, res) => {
    res.json({ settings: store.settings, lanJoinUrl: store.lanJoinUrl });
  });

  app.put('/api/settings', requireAdminAuth, (req, res) => {
    if (req.body?.lanJoinUrl !== undefined) {
      const sanitizedUrl = sanitizeJoinUrl(String(req.body.lanJoinUrl ?? ''));
      if (sanitizedUrl === null) {
        res.status(400).json({ error: 'URL must start with http:// or https://.' });
        return;
      }
      store.lanJoinUrl = sanitizedUrl;
    }
    store.settings = sanitizeShowSettings(req.body?.settings ?? req.body, store.settings);
    saveStoreAtomic(store);
    broadcastState();
    res.json({ settings: store.settings, lanJoinUrl: store.lanJoinUrl });
  });

  // Settings: LAN join URL (kept for backwards compatibility)
  app.post('/api/settings/lan-url', requireAdminAuth, (req, res) => {
    const sanitized = sanitizeJoinUrl(String(req.body?.lanJoinUrl ?? ''));
    if (sanitized === null) {
      res.status(400).json({ error: 'URL must start with http:// or https://.' });
      return;
    }
    store.lanJoinUrl = sanitized;
    saveStoreAtomic(store);
    broadcastState();
    res.json({ lanJoinUrl: sanitized });
  });

  // JSON Export & Import (never exports adminPinHash!)
  app.get('/api/data/export', requireAdminAuth, (_req, res) => {
    const safe = buildSafeExport(store);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="world-family-bar-backup-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.send(JSON.stringify(safe, null, 2));
  });

  app.post('/api/data/import', requireAdminAuth, (req, res) => {
    const validated = validateBackupPayload(req.body);
    if (!validated) {
      res.status(400).json({ error: 'Invalid backup JSON payload.' });
      return;
    }
    store.lanJoinUrl = validated.lanJoinUrl;
    if (validated.settings) store.settings = validated.settings;
    if (validated.gameModes && validated.gameModes.length > 0) {
      store.gameModes = validated.gameModes;
      if (!store.gameModes.some((m) => m.id === activeModeId)) {
        activeModeId = store.gameModes[0].id;
        mode = store.gameModes[0].baseMode;
      }
    }
    if (validated.questions.length > 0) store.questions = validated.questions;
    if (validated.songs.length > 0) store.songs = validated.songs;
    if (validated.hallOfFame.length > 0) store.hallOfFame = validated.hallOfFame;
    saveStoreAtomic(store);
    activeSong = store.songs[0] ?? null;
    activeQuestion = store.questions[0] ?? null;
    broadcastState();
    res.json({
      ok: true,
      questions: store.questions.length,
      songs: store.songs.length,
      hallOfFame: store.hallOfFame.length,
    });
  });

  // Create HTTP server & attach WebSocket server ONLY for /ws upgrades
  // (using noServer prevents ws from aborting other upgrade paths such as Vite HMR)
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      ws,
      clientId: null,
      isAdmin: false,
      adminToken: null,
      role: 'unknown',
      isPreview: false,
      audioReady: false,
    };
    clients.add(meta);

    // Send initial authoritative state snapshot
    sendJson(ws, { type: 'state:sync', state: buildLiveState() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      const type = String(msg.type ?? '');

      if (type === 'ping') {
        sendJson(ws, { type: 'pong', serverTime: Date.now() });
        return;
      }

      if (type === 'client:hello') {
        const r = msg.role;
        const prevBeamer = meta.role === 'beamer' && !meta.isPreview;
        if (r === 'play' || r === 'beamer' || r === 'admin') meta.role = r;
        meta.isPreview = Boolean(msg.isPreview);
        if (typeof msg.audioReady === 'boolean') {
          meta.audioReady = !meta.isPreview && msg.audioReady;
        }
        const nowBeamer = meta.role === 'beamer' && !meta.isPreview;
        let shouldBroadcast = prevBeamer !== nowBeamer;
        if (typeof msg.clientId === 'string' && msg.clientId.length >= 6 && msg.clientId.length <= 64) {
          meta.clientId = msg.clientId;
          const existing = playersMap.get(msg.clientId);
          if (existing) {
            existing.connected = true;
            existing.lastSeenAt = Date.now();
            shouldBroadcast = true;
          }
        }
        if (shouldBroadcast) broadcastState();
        return;
      }

      if (type === 'beamer:audioState') {
        if (meta.role === 'beamer' && !meta.isPreview) {
          const nextReady = Boolean(msg.audioReady);
          if (meta.audioReady !== nextReady) {
            meta.audioReady = nextReady;
            broadcastState();
          }
        }
        return;
      }

      if (type === 'admin:auth') {
        const token = typeof msg.token === 'string' ? msg.token : null;
        if (validateAdminToken(token)) {
          meta.isAdmin = true;
          meta.adminToken = token;
          meta.role = 'admin';
          sendJson(ws, { type: 'admin:authResult', ok: true });
        } else {
          meta.isAdmin = false;
          meta.adminToken = null;
          sendJson(ws, { type: 'admin:authResult', ok: false });
        }
        return;
      }

      if (type.startsWith('admin:')) {
        if (!meta.isAdmin || !validateAdminToken(meta.adminToken)) {
          sendJson(ws, { type: 'error', message: 'Unauthorized admin action' });
          return;
        }
        handleAdminCommand(msg);
        return;
      }

      if (type === 'player:register') {
        const clientId = String(msg.clientId ?? '').trim().slice(0, 64);
        const nickname = validateNickname(String(msg.nickname ?? ''));
        if (clientId.length < 6 || !nickname) {
          sendJson(ws, { type: 'error', code: 'INVALID_NICKNAME' });
          return;
        }
        meta.clientId = clientId;
        meta.role = 'play';
        const existing = playersMap.get(clientId);
        const requestedRole: PlayerRole =
          msg.role === 'SOLO_PLAYER' || msg.role === 'SPECTATOR' ? msg.role : 'TEAM_PLAYER';
        const requestedTeamId =
          typeof msg.teamId === 'string' && teams.some((t) => t.id === msg.teamId)
            ? msg.teamId
            : null;
        const avatarColor =
          typeof msg.avatarColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(msg.avatarColor)
            ? msg.avatarColor
            : TEAM_COLOR_PRESETS[playersMap.size % TEAM_COLOR_PRESETS.length];

        const nextTeamId = rosterLocked && existing ? existing.teamId : requestedRole === 'TEAM_PLAYER' ? requestedTeamId : null;

        const player: Player = existing
          ? {
              ...existing,
              nickname,
              role: rosterLocked ? existing.role : requestedRole,
              teamId: nextTeamId,
              country: String(msg.country ?? existing.country).trim().slice(0, 40),
              caminoRoute: String(msg.caminoRoute ?? existing.caminoRoute).trim().slice(0, 40),
              avatarColor,
              wifiConfirmed: Boolean(msg.wifiConfirmed),
              connected: true,
              lastSeenAt: Date.now(),
            }
          : {
              id: clientId,
              nickname,
              role: requestedRole,
              teamId: rosterLocked ? null : nextTeamId,
              country: String(msg.country ?? '').trim().slice(0, 40),
              caminoRoute: String(msg.caminoRoute ?? '').trim().slice(0, 40),
              avatarColor,
              score: 0,
              streak: 0,
              correctCount: 0,
              avgReactionMs: null,
              reactionSamples: [],
              wifiConfirmed: Boolean(msg.wifiConfirmed),
              connected: true,
              lastSeenAt: Date.now(),
            };

        playersMap.set(clientId, player);
        sendJson(ws, { type: 'player:registered', player });
        broadcastState();
        return;
      }

      if (type === 'buzzer:press') {
        const clientId = meta.clientId ?? String(msg.clientId ?? '');
        const player = playersMap.get(clientId);
        if (!player || player.role === 'SPECTATOR') return;

        const isSolo = mode === 'SOLO_HYBRID';
        const team = !isSolo && player.teamId ? teams.find((t) => t.id === player.teamId) ?? null : null;
        if (!isSolo && !team) return;

        const entityId = isSolo ? player.id : team!.id;
        const result = arbitrateBuzzer({
          phase,
          roundStartedAt,
          now: Date.now(),
          entityId,
          playerId: player.id,
          playerName: player.nickname,
          teamId: team?.id ?? null,
          teamName: team?.name ?? null,
          color: team?.color ?? player.avatarColor,
          lockedOutIds,
          existingWinner: buzzerWinner,
          stealTargetTeamId,
        });

        if (!result.accepted) return;

        if (result.isFirst) {
          clearStealTimer();
          phase = 'BUZZED';
          buzzerWinner = result.entry;
          buzzerLog = [result.entry];
          stealEndsAt = null;
          youtube = { ...youtube, playing: false, fallbackRiffActive: false };
          broadcastFx('BUZZER', { color: result.entry.color, teamId: result.entry.teamId });
          broadcastState();
        } else {
          // Idempotent runner-up log
          if (!buzzerLog.some((e) => e.entityId === result.entry.entityId)) {
            buzzerLog.push(result.entry);
            broadcastState();
          }
        }
        return;
      }

      if (type === 'answer:submit') {
        if (phase !== 'QUESTION_OPEN' || !activeQuestion) return;
        const clientId = meta.clientId ?? String(msg.clientId ?? '');
        const player = playersMap.get(clientId);
        if (!player || player.role === 'SPECTATOR') return;

        const choice = Number(msg.choiceIndex);
        if (!Number.isInteger(choice) || choice < 0 || choice > 3) return;
        if (millionaire.fiftyFiftyRemoved.includes(choice)) return;

        const isSolo = mode === 'SOLO_HYBRID';
        if (!isSolo) {
          if (!player.teamId) return;
          if (millionaire.activeTeamId && player.teamId !== millionaire.activeTeamId) return;
        }
        const entityId = isSolo ? player.id : player.teamId!;
        const now = Date.now();
        millionaire = {
          ...millionaire,
          answers: {
            ...millionaire.answers,
            [entityId]: {
              entityId,
              playerId: player.id,
              playerName: player.nickname,
              teamId: isSolo ? null : player.teamId,
              choiceIndex: choice as 0 | 1 | 2 | 3,
              submittedAt: now,
              responseMs: Math.max(0, millionaire.questionOpenedAt ? now - millionaire.questionOpenedAt : 0),
            },
          },
        };
        broadcastFx('LOCK_IN');
        broadcastState();
        return;
      }

      if (type === 'audience:vote') {
        if (!millionaire.audienceVotingActive) return;
        const voterId = meta.clientId ?? String(msg.clientId ?? '').slice(0, 64);
        if (!voterId) return;
        const choice = Number(msg.choiceIndex);
        if (!Number.isInteger(choice) || choice < 0 || choice > 3) return;
        if (millionaire.fiftyFiftyRemoved.includes(choice)) return;

        const nextVotes = { ...millionaire.audienceVotes, [voterId]: choice };
        const tallied = tallyAudienceVotes(nextVotes);
        millionaire = {
          ...millionaire,
          audienceVotes: nextVotes,
          audienceCounts: tallied.counts,
        };
        broadcastState();
        return;
      }

      if (type === 'audience:reaction') {
        const senderKey = meta.clientId ?? 'anon';
        const now = Date.now();
        const last = lastReactionByClient.get(senderKey) ?? 0;
        if (now - last < REACTION_COOLDOWN_MS) return;
        lastReactionByClient.set(senderKey, now);

        const allowedKinds = new Set<ReactionKind>([
          'APPLAUSE',
          'LANTERN',
          'CHEERS',
          'SHELL',
          'MUSIC',
        ]);
        const kind = msg.kind as ReactionKind;
        if (!allowedKinds.has(kind)) return;

        const player = meta.clientId ? playersMap.get(meta.clientId) : undefined;
        const reaction: ActiveReaction = {
          id: crypto.randomUUID().slice(0, 8),
          kind,
          senderName: player?.nickname ?? 'Fisterra',
          x: 10 + Math.round(Math.random() * 80),
          createdAt: now,
        };
        broadcast({ type: 'reaction:burst', reaction });
        return;
      }

      if (type === 'beamer:ytError') {
        if (!activeSong) return;
        const code = clampNumber(Math.round(Number(msg.code ?? 150)), 1, 999);
        if (youtube.embedErrorCode !== code) {
          youtube = { ...youtube, embedErrorCode: code, playing: false };
          broadcastState();
        }
        return;
      }
    });

    ws.on('close', () => {
      const wasRealBeamer = meta.role === 'beamer' && !meta.isPreview;
      clients.delete(meta);
      let shouldBroadcast = wasRealBeamer;
      if (meta.clientId) {
        // Only mark disconnected if no other socket holds the same clientId
        const stillOpen = Array.from(clients).some((c) => c.clientId === meta.clientId);
        if (!stillOpen) {
          const p = playersMap.get(meta.clientId);
          if (p) {
            p.connected = false;
            p.lastSeenAt = Date.now();
            shouldBroadcast = true;
          }
        }
      }
      if (shouldBroadcast) broadcastState();
    });
  });

  // Mount Vite middleware in dev, or static dist/ in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !hmrDisabled,
        ws: { server, path: '/__vite_hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/ws')) {
        next();
        return;
      }
      const indexPath = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[world-family-bar] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[world-family-bar] Fatal startup error:', err);
  process.exit(1);
});
