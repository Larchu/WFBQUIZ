import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arbitrateBuzzer,
  averageReactionMs,
  calculateMillionairePoints,
  computeFiftyFiftyRemoval,
  computeStealTransition,
  fillQuestionTranslations,
  formatWifiQrPayload,
  getQuestionTranslation,
  parseYouTubeId,
  parseYouTubeStartSeconds,
  resolvePublicJoinUrl,
  sanitizeJoinUrl,
  tallyAudienceVotes,
  validateBackupPayload,
  validateNickname,
} from './gameLogic';
import { DEFAULT_TEAMS, SEED_QUESTIONS, SEED_SONGS } from './seedData';
import { STEAL_DURATION_MS } from './types';

test('parseYouTubeId parses standard, short, shorts, music, embed URLs and raw 11-char IDs', () => {
  assert.equal(parseYouTubeId('fJ9rUzIMcZQ'), 'fJ9rUzIMcZQ');
  assert.equal(parseYouTubeId('https://www.youtube.com/watch?v=fJ9rUzIMcZQ&t=42s'), 'fJ9rUzIMcZQ');
  assert.equal(parseYouTubeId('https://youtu.be/rs6Y4kZ8qtw?t=18'), 'rs6Y4kZ8qtw');
  assert.equal(parseYouTubeId('https://youtube.com/shorts/djV11Xbc914'), 'djV11Xbc914');
  assert.equal(parseYouTubeId('https://music.youtube.com/watch?v=Gs069dndIYk'), 'Gs069dndIYk');
  assert.equal(parseYouTubeId('https://www.youtube-nocookie.com/embed/FTQbiNvZqaY'), 'FTQbiNvZqaY');
  // Invalid / hostile inputs
  assert.equal(parseYouTubeId('javascript:alert(1)'), null);
  assert.equal(parseYouTubeId('https://evil.example/watch?v=fJ9rUzIMcZQ'), null);
  assert.equal(parseYouTubeId('too_short'), null);
  assert.equal(parseYouTubeId(''), null);
});

test('parseYouTubeStartSeconds extracts numeric and m/s timestamps', () => {
  assert.equal(parseYouTubeStartSeconds('https://youtu.be/rs6Y4kZ8qtw?t=18'), 18);
  assert.equal(parseYouTubeStartSeconds('https://youtube.com/watch?v=fJ9rUzIMcZQ&t=1m15s'), 75);
  assert.equal(parseYouTubeStartSeconds('https://youtu.be/rs6Y4kZ8qtw'), null);
});

test('sanitizeJoinUrl blocks unsafe protocols and trims trailing slashes', () => {
  assert.equal(sanitizeJoinUrl('http://192.168.1.42:3000/'), 'http://192.168.1.42:3000');
  assert.equal(sanitizeJoinUrl('https://bar.example.com'), 'https://bar.example.com');
  assert.equal(sanitizeJoinUrl(''), '');
  assert.equal(sanitizeJoinUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeJoinUrl('data:text/html,hi'), null);
});

test('formatWifiQrPayload encodes WPA network credentials correctly', () => {
  assert.equal(
    formatWifiQrPayload('WORLD FAMILY BAR', 'buscamadera'),
    'WIFI:T:WPA;S:WORLD FAMILY BAR;P:buscamadera;;'
  );
  assert.equal(
    formatWifiQrPayload('Bar;Name', 'p:a\\ss'),
    'WIFI:T:WPA;S:Bar\\;Name;P:p\\:a\\\\ss;;'
  );
});

test('arbitrateBuzzer locks first buzzer, logs runner-up delta ms, and rejects locked-out entities', () => {
  const first = arbitrateBuzzer({
    phase: 'SONG_PLAYING',
    roundStartedAt: 1000,
    now: 2450,
    entityId: 'team_faro',
    playerId: 'p1',
    playerName: 'Lukas',
    teamId: 'team_faro',
    teamName: 'Faro Fisterra',
    color: '#F5A524',
    lockedOutIds: [],
    existingWinner: null,
    stealTargetTeamId: null,
  });
  assert.equal(first.accepted, true);
  if (!first.accepted) throw new Error('expected accepted');
  assert.equal(first.isFirst, true);
  assert.equal(first.entry.reactionMs, 1450);
  assert.equal(first.entry.deltaFromFirstMs, 0);

  const runnerUp = arbitrateBuzzer({
    phase: 'BUZZED',
    roundStartedAt: 1000,
    now: 2534,
    entityId: 'team_atlantico',
    playerId: 'p2',
    playerName: 'Maya',
    teamId: 'team_atlantico',
    teamName: 'Atlántico',
    color: '#2EC4B6',
    lockedOutIds: [],
    existingWinner: first.entry,
    stealTargetTeamId: null,
  });
  assert.equal(runnerUp.accepted, true);
  if (!runnerUp.accepted) throw new Error('expected runnerUp accepted');
  assert.equal(runnerUp.isFirst, false);
  assert.equal(runnerUp.entry.deltaFromFirstMs, 84);

  const locked = arbitrateBuzzer({
    phase: 'STEAL_WINDOW',
    roundStartedAt: 1000,
    now: 4000,
    entityId: 'team_faro',
    playerId: 'p1',
    playerName: 'Lukas',
    teamId: 'team_faro',
    teamName: 'Faro Fisterra',
    color: '#F5A524',
    lockedOutIds: ['team_faro'],
    existingWinner: null,
    stealTargetTeamId: 'team_atlantico',
  });
  assert.deepEqual(locked, { accepted: false, reason: 'LOCKED_OUT' });
});

test('computeStealTransition assigns direct opponent in 2-team duel and ends when all locked out', () => {
  const step1 = computeStealTransition({
    mode: 'TEAM_SONG',
    failedEntityId: 'team_faro',
    lockedOutIds: [],
    teams: DEFAULT_TEAMS,
    activeSoloIds: [],
    now: 10000,
  });
  assert.equal(step1.shouldStartSteal, true);
  assert.equal(step1.stealEndsAt, 10000 + STEAL_DURATION_MS);
  assert.equal(step1.stealTargetTeamId, 'team_atlantico');

  const step2 = computeStealTransition({
    mode: 'TEAM_SONG',
    failedEntityId: 'team_atlantico',
    lockedOutIds: step1.nextLockedOutIds,
    teams: DEFAULT_TEAMS,
    activeSoloIds: [],
    now: 12000,
  });
  assert.equal(step2.shouldStartSteal, false);
  assert.equal(step2.stealEndsAt, null);
});

test('computeFiftyFiftyRemoval removes exactly 2 distinct wrong indices', () => {
  for (const correct of [0, 1, 2, 3] as const) {
    const removed = computeFiftyFiftyRemoval(correct, 7);
    assert.equal(removed.length, 2);
    assert.notEqual(removed[0], removed[1]);
    assert.equal(removed.includes(correct), false);
  }
});

test('tallyAudienceVotes calculates counts and percentages accurately', () => {
  const res = tallyAudienceVotes({ c1: 0, c2: 0, c3: 2, c4: 3 });
  assert.deepEqual(res.counts, [2, 0, 1, 1]);
  assert.deepEqual(res.percentages, [50, 0, 25, 25]);
  assert.equal(res.total, 4);
});

test('calculateMillionairePoints handles team ladder and solo speed streaks', () => {
  assert.equal(calculateMillionairePoints({ stepIndex: 0, responseMs: 3000, streak: 0, isSoloSpeed: false }), 100);
  assert.equal(calculateMillionairePoints({ stepIndex: 4, responseMs: 3000, streak: 0, isSoloSpeed: false }), 1100);
  const fastSolo = calculateMillionairePoints({ stepIndex: 2, responseMs: 1000, streak: 2, isSoloSpeed: true });
  const slowSolo = calculateMillionairePoints({ stepIndex: 2, responseMs: 14000, streak: 0, isSoloSpeed: true });
  assert.ok(fastSolo > slowSolo);
});

test('fillQuestionTranslations automatically fills missing languages from provided one', () => {
  const filled = fillQuestionTranslations({
    es: {
      prompt: '¿Dónde está el faro?',
      options: ['Fisterra', 'Madrid', 'Sevilla', 'Bilbao'],
      fact: 'En el fin del mundo.',
    },
  });
  assert.ok(filled);
  assert.equal(filled.de.prompt, '¿Dónde está el faro?');
  assert.equal(filled.en.options[0], 'Fisterra');
});

test('all seed questions have DE/EN/ES translations and all seed songs have valid 11-char YouTube IDs', () => {
  assert.ok(SEED_QUESTIONS.length >= 18);
  for (const q of SEED_QUESTIONS) {
    for (const lang of ['de', 'en', 'es'] as const) {
      const tr = getQuestionTranslation(q, lang);
      assert.ok(tr.prompt.length > 5);
      assert.equal(tr.options.length, 4);
    }
  }
  assert.ok(SEED_SONGS.length >= 12);
  for (const s of SEED_SONGS) {
    assert.equal(parseYouTubeId(s.youtubeId), s.youtubeId);
  }
});

test('validateBackupPayload sanitizes valid backup and rejects malformed input', () => {
  const ok = validateBackupPayload({
    version: 1,
    lanJoinUrl: 'http://192.168.0.10:3000',
    questions: [SEED_QUESTIONS[0]],
    songs: [SEED_SONGS[0]],
    hallOfFame: [],
  });
  assert.ok(ok);
  assert.equal(ok.questions.length, 1);
  assert.equal(ok.songs.length, 1);
  assert.equal(validateBackupPayload({ bad: true }), null);
});

test('validateNickname & averageReactionMs enforce rules', () => {
  assert.equal(validateNickname('A'), null);
  assert.equal(validateNickname('  Lukas   T4 '), 'Lukas T4');
  assert.equal(averageReactionMs([]), null);
  assert.equal(averageReactionMs([400, 600]), 500);
});

test('sanitizeGameModeConfig auto-fills missing languages and clamps scoring/timers', async () => {
  const { sanitizeGameModeConfig } = await import('./gameLogic.ts');
  const created = sanitizeGameModeConfig(
    {
      baseMode: 'TEAM_SONG',
      name: { de: '80er Rock Blitz' },
      description: { de: 'Schnelle Runde' },
      songPoints: 250,
      stealPoints: 99999,
      stealDurationSec: 9,
      audienceVoteSec: 2,
      accentColor: '#2EC4B6',
    },
    'mode_custom_1'
  );
  assert.ok(created);
  assert.equal(created.id, 'mode_custom_1');
  assert.equal(created.name.en, '80er Rock Blitz');
  assert.equal(created.name.es, '80er Rock Blitz');
  assert.equal(created.songPoints, 250);
  assert.equal(created.stealPoints, 10000);
  assert.equal(created.stealDurationSec, 9);
  assert.equal(created.audienceVoteSec, 5);
  assert.equal(created.defaultDeck, 'song');
  assert.equal(sanitizeGameModeConfig({ name: { de: 'X' } }, 'm2'), null);
});

test('sanitizeShowSettings falls back safely and computeStealTransition honors custom stealDurationMs', async () => {
  const { sanitizeShowSettings } = await import('./gameLogic.ts');
  const s = sanitizeShowSettings({
    barName: '  Sunset Bar Fisterra ',
    wifiSsid: 'BAR_WIFI',
    wifiPassword: 'secret',
    defaultStealDurationSec: 8,
  });
  assert.equal(s.barName, 'Sunset Bar Fisterra');
  assert.equal(s.wifiSsid, 'BAR_WIFI');
  assert.equal(s.defaultStealDurationSec, 8);

  const tr = computeStealTransition({
    mode: 'TEAM_SONG',
    failedEntityId: 't1',
    lockedOutIds: [],
    teams: [
      { id: 't1', name: 'A', color: '#F5A524', emblem: '☀', score: 0, streak: 0, correctCount: 0, reactionSamples: [], avgReactionMs: null, locked: false },
      { id: 't2', name: 'B', color: '#2EC4B6', emblem: '〰', score: 0, streak: 0, correctCount: 0, reactionSamples: [], avgReactionMs: null, locked: false },
    ],
    activeSoloIds: [],
    now: 10000,
    stealDurationMs: 8000,
  });
  assert.equal(tr.shouldStartSteal, true);
  assert.equal(tr.stealEndsAt, 18000);
});

test('resolvePublicJoinUrl keeps active origin, flags private ais-dev preview, and honors lanJoinUrl', () => {
  const dev = resolvePublicJoinUrl(
    '',
    'https://ais-dev-7bryuwono6bfnhdzyx34hh-479865745711.europe-west2.run.app'
  );
  assert.equal(
    dev.url,
    'https://ais-dev-7bryuwono6bfnhdzyx34hh-479865745711.europe-west2.run.app/play'
  );
  assert.equal(dev.isPrivateDevPreview, true);

  const shared = resolvePublicJoinUrl(
    '',
    'https://ais-pre-7bryuwono6bfnhdzyx34hh-479865745711.europe-west2.run.app'
  );
  assert.equal(
    shared.url,
    'https://ais-pre-7bryuwono6bfnhdzyx34hh-479865745711.europe-west2.run.app/play'
  );
  assert.equal(shared.isPrivateDevPreview, false);

  const custom = resolvePublicJoinUrl(
    'http://192.168.1.50:3000/',
    'https://ais-dev-xyz.run.app'
  );
  assert.equal(custom.url, 'http://192.168.1.50:3000/play');
  assert.equal(custom.isPrivateDevPreview, false);

  const customPlay = resolvePublicJoinUrl(
    'https://quiz.worldfamilybar.es/play',
    'https://quiz.worldfamilybar.es'
  );
  assert.equal(customPlay.url, 'https://quiz.worldfamilybar.es/play');
});


