import { APP_ID } from './leagueEngine';

export interface MusicTrack {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  src: string;
}

export interface MusicPrefs {
  enabled: boolean;
  muted: boolean;
  volume: number;
  trackIndex: number;
  loopMode: 'playlist' | 'single';
}

export const MUSIC_PREFS_KEY = `${APP_ID}_music_prefs`;

export const BUILTIN_MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'soccer-groove',
    title: 'Soccer Groove',
    subtitle: 'Ritmo Moderno · Vestuario & Menús',
    durationLabel: '01:28',
    src: '/music/soccer-groove.mp3'
  },
  {
    id: 'stadium-anthem',
    title: 'Stadium Anthem',
    subtitle: 'Estadio & Gradas · Energía de Partido',
    durationLabel: '01:00',
    src: '/music/stadium-anthem.mp3'
  },
  {
    id: 'stadium-crowd',
    title: 'Stadium Crowd',
    subtitle: 'Épica de Estadio · Tensión & Finales',
    durationLabel: '01:40',
    src: '/music/stadium-crowd.mp3'
  },
  {
    id: 'game-time',
    title: 'Game Time',
    subtitle: 'Groove Urbano · Estrategia & Mercado',
    durationLabel: '01:56',
    src: '/music/game-time.mp3'
  },
  {
    id: 'batucada-estadio',
    title: 'Batucada Estadio',
    subtitle: 'Percusión & Afición · Clásicos & Mundial',
    durationLabel: '03:03',
    src: '/music/batucada-estadio.mp3'
  }
];

export const DEFAULT_MUSIC_PREFS: MusicPrefs = {
  enabled: true,
  muted: false,
  volume: 0.2,
  trackIndex: 0,
  loopMode: 'playlist'
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MUSIC_PREFS.volume;
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
}

export function normalizeTrackIndex(index: number, total: number = BUILTIN_MUSIC_TRACKS.length): number {
  if (total <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  const intIdx = Math.trunc(index);
  return ((intIdx % total) + total) % total;
}

export function resolveTrackByIndex(
  index: number,
  tracks: MusicTrack[] = BUILTIN_MUSIC_TRACKS
): MusicTrack | null {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;
  return tracks[normalizeTrackIndex(index, tracks.length)] || null;
}

export function getNextTrackIndex(
  currentIndex: number,
  total: number = BUILTIN_MUSIC_TRACKS.length
): number {
  if (total <= 0) return 0;
  return normalizeTrackIndex(currentIndex + 1, total);
}

export function getPrevTrackIndex(
  currentIndex: number,
  total: number = BUILTIN_MUSIC_TRACKS.length
): number {
  if (total <= 0) return 0;
  return normalizeTrackIndex(currentIndex - 1, total);
}

export function sanitizeMusicPrefs(
  raw: Partial<MusicPrefs> | null | undefined,
  totalTracks: number = BUILTIN_MUSIC_TRACKS.length
): MusicPrefs {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : DEFAULT_MUSIC_PREFS.enabled,
    muted: typeof source.muted === 'boolean' ? source.muted : DEFAULT_MUSIC_PREFS.muted,
    volume: typeof source.volume === 'number' ? clampVolume(source.volume) : DEFAULT_MUSIC_PREFS.volume,
    trackIndex:
      typeof source.trackIndex === 'number'
        ? normalizeTrackIndex(source.trackIndex, totalTracks)
        : DEFAULT_MUSIC_PREFS.trackIndex,
    loopMode: source.loopMode === 'single' ? 'single' : 'playlist'
  };
}

export function loadMusicPrefs(
  storage?: Pick<Storage, 'getItem'> | null,
  totalTracks: number = BUILTIN_MUSIC_TRACKS.length
): MusicPrefs {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return { ...DEFAULT_MUSIC_PREFS };
    const raw = store.getItem(MUSIC_PREFS_KEY);
    if (!raw) return { ...DEFAULT_MUSIC_PREFS };
    return sanitizeMusicPrefs(JSON.parse(raw), totalTracks);
  } catch {
    return { ...DEFAULT_MUSIC_PREFS };
  }
}

export function saveMusicPrefs(
  prefs: MusicPrefs,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return;
    store.setItem(MUSIC_PREFS_KEY, JSON.stringify(sanitizeMusicPrefs(prefs)));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function toggleMusicPlaybackPrefs(prefs: MusicPrefs): MusicPrefs {
  return {
    ...prefs,
    enabled: !prefs.enabled
  };
}

export function selectMusicTrackPrefs(
  prefs: MusicPrefs,
  trackIndex: number,
  totalTracks: number = BUILTIN_MUSIC_TRACKS.length
): MusicPrefs {
  return {
    ...prefs,
    enabled: true,
    trackIndex: normalizeTrackIndex(trackIndex, totalTracks)
  };
}

export function resolveNextTrackOnEnded(
  prefs: MusicPrefs,
  totalTracks: number = BUILTIN_MUSIC_TRACKS.length
): MusicPrefs {
  if (prefs.loopMode === 'single') {
    return { ...prefs, trackIndex: normalizeTrackIndex(prefs.trackIndex, totalTracks) };
  }
  return {
    ...prefs,
    trackIndex: getNextTrackIndex(prefs.trackIndex, totalTracks)
  };
}
