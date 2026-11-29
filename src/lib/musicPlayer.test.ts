import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_MUSIC_TRACKS,
  DEFAULT_MUSIC_PREFS,
  MUSIC_PREFS_KEY,
  clampVolume,
  getNextTrackIndex,
  getPrevTrackIndex,
  loadMusicPrefs,
  normalizeTrackIndex,
  resolveNextTrackOnEnded,
  resolveTrackByIndex,
  sanitizeMusicPrefs,
  saveMusicPrefs,
  selectMusicTrackPrefs,
  toggleMusicPlaybackPrefs
} from './musicPlayer';

test('BUILTIN_MUSIC_TRACKS exposes all 5 local offline mp3 tracks', () => {
  assert.equal(BUILTIN_MUSIC_TRACKS.length, 5);
  assert.equal(BUILTIN_MUSIC_TRACKS[0].src, '/music/soccer-groove.mp3');
  assert.equal(BUILTIN_MUSIC_TRACKS[1].src, '/music/stadium-anthem.mp3');
  assert.equal(BUILTIN_MUSIC_TRACKS[2].src, '/music/stadium-crowd.mp3');
  assert.equal(BUILTIN_MUSIC_TRACKS[3].src, '/music/game-time.mp3');
  assert.equal(BUILTIN_MUSIC_TRACKS[4].src, '/music/batucada-estadio.mp3');
});

test('clampVolume bounds volume cleanly between 0 and 1 and default is 20%', () => {
  assert.equal(DEFAULT_MUSIC_PREFS.volume, 0.2);
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.7), 1);
  assert.equal(clampVolume(0.456), 0.46);
  assert.equal(clampVolume(Number.NaN), DEFAULT_MUSIC_PREFS.volume);
});

test('normalizeTrackIndex, getNextTrackIndex, and getPrevTrackIndex wrap around safely', () => {
  assert.equal(normalizeTrackIndex(-1, 5), 4);
  assert.equal(normalizeTrackIndex(5, 5), 0);
  assert.equal(getNextTrackIndex(0, 5), 1);
  assert.equal(getNextTrackIndex(4, 5), 0);
  assert.equal(getPrevTrackIndex(0, 5), 4);
  assert.equal(getPrevTrackIndex(4, 5), 3);
  assert.equal(resolveTrackByIndex(1)?.id, 'stadium-anthem');
  assert.equal(resolveTrackByIndex(2)?.id, 'stadium-crowd');
  assert.equal(resolveTrackByIndex(3)?.id, 'game-time');
  assert.equal(resolveTrackByIndex(4)?.id, 'batucada-estadio');
});

test('sanitizeMusicPrefs and storage helpers persist valid preferences', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, val: string) => {
      store.set(key, val);
    }
  };

  assert.deepEqual(loadMusicPrefs(mockStorage), DEFAULT_MUSIC_PREFS);

  const custom = sanitizeMusicPrefs({
    enabled: false,
    muted: true,
    volume: 0.8,
    trackIndex: 7,
    loopMode: 'single'
  });
  saveMusicPrefs(custom, mockStorage);
  assert.ok(store.has(MUSIC_PREFS_KEY));

  const reloaded = loadMusicPrefs(mockStorage);
  assert.deepEqual(reloaded, {
    enabled: false,
    muted: true,
    volume: 0.8,
    trackIndex: 2,
    loopMode: 'single'
  });
});

test('selectMusicTrackPrefs enables playback and resolveNextTrackOnEnded respects loopMode', () => {
  const paused = { ...DEFAULT_MUSIC_PREFS, enabled: false, trackIndex: 0 };
  const selected = selectMusicTrackPrefs(paused, 3);
  assert.equal(selected.enabled, true);
  assert.equal(selected.trackIndex, 3);

  const toggled = toggleMusicPlaybackPrefs(selected);
  assert.equal(toggled.enabled, false);

  const playlistNext = resolveNextTrackOnEnded({ ...DEFAULT_MUSIC_PREFS, loopMode: 'playlist', trackIndex: 0 }, 5);
  assert.equal(playlistNext.trackIndex, 1);

  const playlistWrap = resolveNextTrackOnEnded({ ...DEFAULT_MUSIC_PREFS, loopMode: 'playlist', trackIndex: 4 }, 5);
  assert.equal(playlistWrap.trackIndex, 0);

  const singleRepeat = resolveNextTrackOnEnded({ ...DEFAULT_MUSIC_PREFS, loopMode: 'single', trackIndex: 4 }, 5);
  assert.equal(singleRepeat.trackIndex, 4);
});
