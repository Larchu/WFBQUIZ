import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyYouTubeEmbedError,
  decodeBasicHtmlEntities,
  formatDurationSeconds,
  parseIso8601DurationSeconds,
  parseYouTubePlaylistId,
  resolveDjAudioActive,
  sanitizeYouTubeThumbnailUrl,
  splitYouTubeArtistTitle,
  suggestBlindStartSeconds,
} from './youtubeHelpers';
import { SEED_SONGS } from './seedData';

test('parseYouTubePlaylistId parses standard playlist URLs, watch+list URLs, raw IDs, and rejects unsafe hosts', () => {
  assert.equal(
    parseYouTubePlaylistId('https://www.youtube.com/playlist?list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI'),
    'PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI'
  );
  assert.equal(
    parseYouTubePlaylistId('https://music.youtube.com/watch?v=fJ9rUzIMcZQ&list=OLAK5uy_k9test12345'),
    'OLAK5uy_k9test12345'
  );
  assert.equal(parseYouTubePlaylistId('PL1234567890abcdef'), 'PL1234567890abcdef');
  assert.equal(parseYouTubePlaylistId('https://evil.example.com/playlist?list=PL1234567890abcdef'), null);
  assert.equal(parseYouTubePlaylistId('javascript:alert(1)'), null);
  assert.equal(parseYouTubePlaylistId('short'), null);
});

test('parseIso8601DurationSeconds & formatDurationSeconds handle standard and long tracks', () => {
  assert.equal(parseIso8601DurationSeconds('PT3M45S'), 225);
  assert.equal(parseIso8601DurationSeconds('PT1H2M5S'), 3725);
  assert.equal(parseIso8601DurationSeconds('PT42S'), 42);
  assert.equal(parseIso8601DurationSeconds('invalid'), 0);

  assert.equal(formatDurationSeconds(225), '3:45');
  assert.equal(formatDurationSeconds(3725), '1:02:05');
  assert.equal(formatDurationSeconds(0), '0:00');
});

test('splitYouTubeArtistTitle cleans official tags, entities, and falls back to cleaned channel name', () => {
  const pair1 = splitYouTubeArtistTitle(
    'Queen - Bohemian Rhapsody (Official Video Remastered)',
    'Queen Official'
  );
  assert.deepEqual(pair1, { artist: 'Queen', title: 'Bohemian Rhapsody' });

  const pair2 = splitYouTubeArtistTitle(
    'Simon &amp; Garfunkel – The Sound of Silence [Lyrics]',
    'Classic Rock'
  );
  assert.deepEqual(pair2, { artist: 'Simon & Garfunkel', title: 'The Sound of Silence' });

  const fallback = splitYouTubeArtistTitle('Clandestino (Audio)', 'Manu Chao - Topic');
  assert.deepEqual(fallback, { artist: 'Manu Chao', title: 'Clandestino' });

  assert.equal(decodeBasicHtmlEntities('Rock &#39;n&#39; Roll &quot;80s&quot;'), `Rock 'n' Roll "80s"`);
});

test('suggestBlindStartSeconds picks safe chorus offset inside video bounds', () => {
  assert.equal(suggestBlindStartSeconds(220), 48);
  assert.equal(suggestBlindStartSeconds(600), 90);
  assert.equal(suggestBlindStartSeconds(30), 0);
});

test('sanitizeYouTubeThumbnailUrl restricts thumbnails strictly to HTTPS ytimg CDN hosts', () => {
  assert.equal(
    sanitizeYouTubeThumbnailUrl('https://i.ytimg.com/vi/fJ9rUzIMcZQ/mqdefault.jpg'),
    'https://i.ytimg.com/vi/fJ9rUzIMcZQ/mqdefault.jpg'
  );
  assert.equal(
    sanitizeYouTubeThumbnailUrl('http://i.ytimg.com/vi/fJ9rUzIMcZQ/mqdefault.jpg', 'fJ9rUzIMcZQ'),
    'https://i.ytimg.com/vi/fJ9rUzIMcZQ/mqdefault.jpg'
  );
  assert.equal(
    sanitizeYouTubeThumbnailUrl('https://evil.example.com/x.png', 'fJ9rUzIMcZQ'),
    'https://i.ytimg.com/vi/fJ9rUzIMcZQ/mqdefault.jpg'
  );
  assert.equal(sanitizeYouTubeThumbnailUrl('javascript:alert(1)'), '');
});

test('classifyYouTubeEmbedError categorizes embed restriction, missing, and invalid codes', () => {
  assert.equal(classifyYouTubeEmbedError(101), 'BLOCKED');
  assert.equal(classifyYouTubeEmbedError(150), 'BLOCKED');
  assert.equal(classifyYouTubeEmbedError(153), 'BLOCKED');
  assert.equal(classifyYouTubeEmbedError(100), 'NOT_FOUND');
  assert.equal(classifyYouTubeEmbedError(2), 'INVALID');
  assert.equal(classifyYouTubeEmbedError(5), 'PLAYER');
});

test('resolveDjAudioActive plays locally when no external beamer is unlocked and avoids echo once beamer unlocks', () => {
  assert.equal(resolveDjAudioActive('auto', 0), true);
  assert.equal(resolveDjAudioActive('auto', 1), false);
  assert.equal(resolveDjAudioActive('on', 2), true);
  assert.equal(resolveDjAudioActive('off', 0), false);
});

test('SEED_SONGS starts with verified embeddable opener and contains no deprecated 404 Bob Marley ID', () => {
  assert.equal(SEED_SONGS[0]?.youtubeId, 'dQw4w9WgXcQ');
  assert.equal(SEED_SONGS.some((s) => s.youtubeId === 'CHekNnySAfM'), false);
  const marley = SEED_SONGS.find((s) => s.id === 'song_bob_marley');
  assert.equal(marley?.youtubeId, 'HNBCVM4KbUM');
});
