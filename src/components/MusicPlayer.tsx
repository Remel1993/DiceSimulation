import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Music, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Repeat, ListMusic, X, Disc3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { useBackHandler } from '@/lib/backNavigation';
import {
  BUILTIN_MUSIC_TRACKS,
  type MusicPrefs,
  type MusicTrack,
  clampVolume,
  getNextTrackIndex,
  getPrevTrackIndex,
  loadMusicPrefs,
  resolveNextTrackOnEnded,
  resolveTrackByIndex,
  saveMusicPrefs,
  selectMusicTrackPrefs,
  toggleMusicPlaybackPrefs
} from '@/lib/musicPlayer';

interface MusicPlayerContextValue {
  prefs: MusicPrefs;
  tracks: MusicTrack[];
  currentTrack: MusicTrack | null;
  isPlaying: boolean;
  awaitingGesture: boolean;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  togglePlay: () => void;
  directTogglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectTrack: (index: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleLoopMode: () => void;
}

const MusicPlayerContext = createContext<MusicPlayerContextValue | null>(null);

export const useMusicPlayer = () => useContext(MusicPlayerContext);

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<MusicPrefs>(() => loadMusicPrefs());
  const [isPlaying, setIsPlaying] = useState(false);
  const [awaitingGesture, setAwaitingGesture] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const awaitingGestureRef = useRef(awaitingGesture);
  awaitingGestureRef.current = awaitingGesture;
  const pausedByBackgroundRef = useRef(false);
  const loadedSrcRef = useRef<string>('');

  useBackHandler(isModalOpen, () => setIsModalOpen(false));

  const currentTrack = useMemo(
    () => resolveTrackByIndex(prefs.trackIndex, BUILTIN_MUSIC_TRACKS),
    [prefs.trackIndex]
  );

  useEffect(() => {
    saveMusicPrefs(prefs);
  }, [prefs]);

  const initialMountDeferredRef = useRef(false);
  const ensureCurrentTrackLoaded = useCallback((audio: HTMLAudioElement | null, track: MusicTrack | null) => {
    if (!audio || !track) return;
    if (loadedSrcRef.current !== track.src) {
      loadedSrcRef.current = track.src;
      audio.src = track.src;
      audio.load();
    }
  }, []);

  const tryPlayAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !prefsRef.current.enabled) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    ensureCurrentTrackLoaded(audio, resolveTrackByIndex(prefsRef.current.trackIndex, BUILTIN_MUSIC_TRACKS));
    audio.volume = prefsRef.current.volume;
    audio.muted = prefsRef.current.muted;

    if (audio.error && loadedSrcRef.current) {
      audio.src = loadedSrcRef.current;
      audio.load();
    }

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          pausedByBackgroundRef.current = false;
          setIsPlaying(true);
          setAwaitingGesture(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setAwaitingGesture(true);
        });
    }
  }, [ensureCurrentTrackLoaded]);

  // Sync volume, mute, track source, and enabled play/pause state (defer first load briefly so Welcome paints smoothly)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    audio.volume = prefs.volume;
    audio.muted = prefs.muted;

    if (!initialMountDeferredRef.current) {
      initialMountDeferredRef.current = true;
      if (!prefs.enabled) {
        audio.pause();
        setIsPlaying(false);
        setAwaitingGesture(false);
        pausedByBackgroundRef.current = false;
        return;
      }
      const timer = window.setTimeout(() => {
        if (!prefsRef.current.enabled) return;
        ensureCurrentTrackLoaded(audioRef.current, resolveTrackByIndex(prefsRef.current.trackIndex, BUILTIN_MUSIC_TRACKS));
        tryPlayAudio();
      }, 220);
      return () => window.clearTimeout(timer);
    }

    ensureCurrentTrackLoaded(audio, currentTrack);

    if (prefs.enabled) {
      tryPlayAudio();
    } else {
      audio.pause();
      setIsPlaying(false);
      setAwaitingGesture(false);
      pausedByBackgroundRef.current = false;
    }
  }, [currentTrack, prefs.enabled, prefs.volume, prefs.muted, tryPlayAudio, ensureCurrentTrackLoaded]);

  // Unlock autoplay on the first user interaction whenever music is enabled and not yet playing
  useEffect(() => {
    if (!prefs.enabled || (isPlaying && !awaitingGesture)) return;

    const unlock = (e: Event) => {
      const target = e.target as Element | null;
      if (target?.closest?.('[data-music-direct-toggle="true"]')) {
        return;
      }
      if (prefsRef.current.enabled) {
        tryPlayAudio();
      }
    };

    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('touchend', unlock, { capture: true, passive: true });
    window.addEventListener('click', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('touchend', unlock, { capture: true });
      window.removeEventListener('click', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
    };
  }, [prefs.enabled, isPlaying, awaitingGesture, tryPlayAudio]);

  // Pause when tab/app goes to background and resume reliably when returning
  useEffect(() => {
    let resumeTimer: number | null = null;

    const pauseForBackground = () => {
      const audio = audioRef.current;
      if (resumeTimer !== null) {
        window.clearTimeout(resumeTimer);
        resumeTimer = null;
      }
      if (prefsRef.current.enabled) {
        pausedByBackgroundRef.current = true;
      }
      if (audio && !audio.paused) {
        audio.pause();
      }
      setIsPlaying(false);
    };

    const resumeFromBackground = () => {
      const audio = audioRef.current;
      if (!audio || !prefsRef.current.enabled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      if (pausedByBackgroundRef.current || audio.paused) {
        tryPlayAudio();
        if (resumeTimer !== null) {
          window.clearTimeout(resumeTimer);
        }
        resumeTimer = window.setTimeout(() => {
          resumeTimer = null;
          const latestAudio = audioRef.current;
          if (
            latestAudio &&
            latestAudio.paused &&
            prefsRef.current.enabled &&
            !(typeof document !== 'undefined' && document.hidden)
          ) {
            tryPlayAudio();
          }
        }, 180);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        pauseForBackground();
      } else {
        resumeFromBackground();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pageshow', resumeFromBackground);
    window.addEventListener('focus', resumeFromBackground);

    let capListener: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          pauseForBackground();
        } else {
          resumeFromBackground();
        }
      })
        .then((handle) => {
          capListener = handle;
        })
        .catch(() => {});
    }

    return () => {
      if (resumeTimer !== null) {
        window.clearTimeout(resumeTimer);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pageshow', resumeFromBackground);
      window.removeEventListener('focus', resumeFromBackground);
      capListener?.remove?.().catch?.(() => {});
    };
  }, [tryPlayAudio]);

  const handleTrackEnded = useCallback(() => {
    const audio = audioRef.current;
    const latest = prefsRef.current;
    if (latest.loopMode === 'single' && audio) {
      audio.currentTime = 0;
      tryPlayAudio();
      return;
    }
    setPrefs((prev) => resolveNextTrackOnEnded(prev, BUILTIN_MUSIC_TRACKS.length));
  }, [tryPlayAudio]);

  const togglePlay = useCallback(() => {
    setPrefs((prev) => toggleMusicPlaybackPrefs(prev));
  }, []);

  const directTogglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (prefsRef.current.enabled && awaitingGestureRef.current && (!audio || audio.paused)) {
      tryPlayAudio();
      return;
    }
    setPrefs((prev) => {
      const next = toggleMusicPlaybackPrefs(prev);
      prefsRef.current = next;
      if (next.enabled) {
        tryPlayAudio();
      }
      return next;
    });
  }, [tryPlayAudio]);

  const nextTrack = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      enabled: true,
      trackIndex: getNextTrackIndex(prev.trackIndex, BUILTIN_MUSIC_TRACKS.length)
    }));
  }, []);

  const prevTrack = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      enabled: true,
      trackIndex: getPrevTrackIndex(prev.trackIndex, BUILTIN_MUSIC_TRACKS.length)
    }));
  }, []);

  const selectTrack = useCallback((index: number) => {
    setPrefs((prev) => selectMusicTrackPrefs(prev, index, BUILTIN_MUSIC_TRACKS.length));
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = clampVolume(vol);
    setPrefs((prev) => ({
      ...prev,
      volume: clamped,
      muted: clamped === 0 ? true : false
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setPrefs((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const toggleLoopMode = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      loopMode: prev.loopMode === 'playlist' ? 'single' : 'playlist'
    }));
  }, []);

  const openModal = useCallback(() => {
    setIsModalOpen(true);
    if (prefsRef.current.enabled) {
      tryPlayAudio();
    }
  }, [tryPlayAudio]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const value = useMemo<MusicPlayerContextValue>(
    () => ({
      prefs,
      tracks: BUILTIN_MUSIC_TRACKS,
      currentTrack,
      isPlaying,
      awaitingGesture,
      isModalOpen,
      openModal,
      closeModal,
      togglePlay,
      directTogglePlay,
      nextTrack,
      prevTrack,
      selectTrack,
      setVolume,
      toggleMute,
      toggleLoopMode
    }),
    [
      prefs,
      currentTrack,
      isPlaying,
      awaitingGesture,
      isModalOpen,
      openModal,
      closeModal,
      togglePlay,
      directTogglePlay,
      nextTrack,
      prevTrack,
      selectTrack,
      setVolume,
      toggleMute,
      toggleLoopMode
    ]
  );

  return (
    <MusicPlayerContext.Provider value={value}>
      <audio
        ref={audioRef}
        data-testid='game-music-audio'
        preload='metadata'
        playsInline
        onCanPlay={() => {
          const audio = audioRef.current;
          if (audio && audio.paused && prefsRef.current.enabled) {
            tryPlayAudio();
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleTrackEnded}
      />
      {children}
      <MusicPlayerModal />
    </MusicPlayerContext.Provider>
  );
};

export const MusicTriggerButton: React.FC<{ compact?: boolean; className?: string }> = ({
  compact = false,
  className = ''
}) => {
  const ctx = useMusicPlayer();
  if (!ctx) return null;

  const { prefs, isPlaying, awaitingGesture, openModal, directTogglePlay, currentTrack } = ctx;
  const activeSound = prefs.enabled && !prefs.muted;
  const showPauseIcon = prefs.enabled && (isPlaying || !awaitingGesture);

  return (
    <div
      className={`inline-flex items-stretch rounded-md border overflow-hidden shrink-0 ${
        activeSound && isPlaying
          ? 'border-emerald-400/45 bg-emerald-500/15'
          : 'border-white/15 bg-slate-800/75'
      } ${className}`}
    >
      <button
        type='button'
        data-music-direct-toggle='true'
        data-running={activeSound && isPlaying ? 'true' : undefined}
        onClick={directTogglePlay}
        aria-label={showPauseIcon ? 'Pausar música' : 'Reproducir música'}
        title={showPauseIcon ? 'Pausar música' : 'Reproducir música'}
        className={`px-1.5 py-1.5 flex items-center justify-center transition-all active:scale-95 cursor-pointer border-r ${
          activeSound && isPlaying
            ? 'border-emerald-400/35 hover:bg-emerald-500/30 text-emerald-200 hover:text-white'
            : 'border-white/10 hover:bg-slate-700/80 text-slate-300 hover:text-white'
        }`}
      >
        {showPauseIcon ? (
          <Pause size={12} className='shrink-0' />
        ) : (
          <Play size={12} className='shrink-0' />
        )}
      </button>
      <button
        type='button'
        onClick={openModal}
        aria-label='Música del juego'
        title={
          currentTrack
            ? `Música: ${currentTrack.title} (${activeSound ? (isPlaying ? 'Sonando' : 'Lista') : 'Pausada'})`
            : 'Música del juego'
        }
        data-music-playing={isPlaying && !prefs.muted ? 'true' : 'false'}
        className={`px-2 py-1.5 flex items-center gap-1.5 text-[9.5px] font-black uppercase italic tracking-wider active:scale-95 transition-all cursor-pointer shrink-0 ${
          activeSound && isPlaying
            ? 'hover:bg-emerald-500/30 text-emerald-200 hover:text-white'
            : 'hover:bg-slate-700/80 text-slate-300 hover:text-white'
        }`}
      >
        {prefs.muted || !prefs.enabled ? (
          <VolumeX size={13} className='shrink-0 text-slate-400' />
        ) : (
          <Music size={13} className='shrink-0 text-emerald-300' />
        )}
        {!compact && <span className='hidden sm:inline'>Música</span>}
        {isPlaying && !prefs.muted && (
          <span className='w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0' />
        )}
      </button>
    </div>
  );
};

const MusicPlayerModal: React.FC = () => {
  const ctx = useMusicPlayer();
  if (!ctx) return null;

  const {
    prefs,
    tracks,
    currentTrack,
    isPlaying,
    awaitingGesture,
    isModalOpen,
    closeModal,
    togglePlay,
    nextTrack,
    prevTrack,
    selectTrack,
    setVolume,
    toggleMute,
    toggleLoopMode
  } = ctx;

  const volumePercent = Math.round(prefs.volume * 100);

  return (
    <AnimatePresence>
      {isModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className='career-music-modal fixed inset-0 z-[150] flex items-center justify-center p-2.5 sm:p-4 bg-[#030c06]/55'
          onClick={closeModal}
        >
          <motion.div
            initial={{ scale: 0.96, y: 8, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: 8, opacity: 0 }}
            transition={{ duration: 0.12 }}
            role='dialog'
            aria-modal='true'
            aria-labelledby='music-player-title'
            onClick={(e) => e.stopPropagation()}
            className='w-full max-w-sm max-h-[92dvh] bg-[#06180d]/82 sim-modal-shell rounded-lg border border-emerald-400/35 shadow-[0_24px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden'
          >
            {/* Header */}
            <div className='shrink-0 px-3.5 py-2.5 bg-[#092418]/72 border-b border-emerald-400/20 flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2 min-w-0'>
                <div className='w-7 h-7 rounded-md bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0'>
                  <Music size={15} />
                </div>
                <div className='min-w-0'>
                  <h2 id='music-player-title' className='text-xs sm:text-sm font-black uppercase italic text-white leading-tight break-words'>
                    Música del Juego
                  </h2>
                  <p className='text-[8.5px] font-bold uppercase tracking-wider text-emerald-300/85 leading-tight break-words'>
                    Audio 100% Offline
                  </p>
                </div>
              </div>
              <button
                type='button'
                onClick={closeModal}
                aria-label='Cerrar reproductor de música'
                className='p-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0'
              >
                <X size={15} />
              </button>
            </div>

            {/* Scrollable body for landscape compact screens */}
            <div className='flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 space-y-2.5'>
              {/* Active Track Card */}
              <div className='rounded-md bg-black/40 border border-emerald-400/25 p-2.5 space-y-2'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2.5 min-w-0'>
                    <div className='w-9 h-9 rounded-md bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0'>
                      <Disc3 size={18} />
                    </div>
                    <div className='min-w-0'>
                      <p className='text-[11px] sm:text-xs font-black uppercase italic text-white leading-tight break-words'>
                        {currentTrack?.title || 'Sin pista'}
                      </p>
                      <p className='text-[9px] font-bold text-slate-300 leading-tight break-words'>
                        {currentTrack?.subtitle || 'Playlist local'}
                      </p>
                    </div>
                  </div>
                  <span className='text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-sm bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 tabular-nums shrink-0'>
                    {currentTrack?.durationLabel || '00:00'}
                  </span>
                </div>

                {/* Transport controls */}
                <div className='flex items-center justify-center gap-2 pt-1'>
                  <button
                    type='button'
                    onClick={prevTrack}
                    aria-label='Pista anterior'
                    className='p-2 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-slate-200 active:scale-95 transition-all cursor-pointer'
                  >
                    <SkipBack size={15} />
                  </button>
                  <button
                    type='button'
                    data-running={prefs.enabled && isPlaying && !prefs.muted ? 'true' : undefined}
                    onClick={togglePlay}
                    aria-label={prefs.enabled ? 'Pausar música' : 'Reproducir música'}
                    className='px-5 py-2 rounded-md cn-primary-cta text-[10.5px] font-black uppercase italic tracking-wider flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-md'
                  >
                    {prefs.enabled ? <Pause size={14} /> : <Play size={14} />}
                    <span>{prefs.enabled ? 'Pausar' : 'Reproducir'}</span>
                  </button>
                  <button
                    type='button'
                    onClick={nextTrack}
                    aria-label='Siguiente pista'
                    className='p-2 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-slate-200 active:scale-95 transition-all cursor-pointer'
                  >
                    <SkipForward size={15} />
                  </button>
                </div>

                {prefs.enabled && awaitingGesture && !isPlaying && (
                  <p className='text-[9px] text-center font-bold text-amber-300'>
                    Toca para iniciar el audio.
                  </p>
                )}
              </div>

              {/* Volume + Mode row */}
              <div className='rounded-md bg-black/35 border border-white/10 p-2.5 space-y-2'>
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    onClick={toggleMute}
                    aria-label={prefs.muted ? 'Activar volumen' : 'Silenciar música'}
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                      prefs.muted
                        ? 'bg-red-500/20 border-red-400/40 text-red-300'
                        : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                    }`}
                  >
                    {prefs.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <label htmlFor='music-volume-slider' className='sr-only'>
                    Volumen de la música
                  </label>
                  <input
                    id='music-volume-slider'
                    type='range'
                    min={0}
                    max={100}
                    step={5}
                    value={prefs.muted ? 0 : volumePercent}
                    onChange={(e) => setVolume(Number(e.target.value) / 100)}
                    className='flex-1 accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg'
                  />
                  <span className='text-[9.5px] font-black text-slate-200 tabular-nums w-8 text-right shrink-0'>
                    {prefs.muted ? '0%' : `${volumePercent}%`}
                  </span>
                </div>

                <div className='flex items-center justify-between gap-2 pt-1 border-t border-white/10'>
                  <span className='text-[9px] font-bold uppercase tracking-wider text-slate-400'>
                    Modo de reproducción
                  </span>
                  <button
                    type='button'
                    onClick={toggleLoopMode}
                    className='px-2 py-1 rounded-sm bg-slate-800/80 hover:bg-slate-700 border border-white/15 text-[9px] font-black uppercase text-amber-300 flex items-center gap-1 cursor-pointer active:scale-95 transition-all'
                  >
                    {prefs.loopMode === 'playlist' ? <ListMusic size={12} /> : <Repeat size={12} />}
                    <span>{prefs.loopMode === 'playlist' ? 'Playlist Continua' : 'Repetir Pista'}</span>
                  </button>
                </div>
              </div>

              {/* Track selector list */}
              <div className='space-y-1'>
                <p className='text-[8.5px] font-black uppercase tracking-widest text-slate-400 px-0.5'>
                  Pistas Incluidas ({tracks.length})
                </p>
                {tracks.map((track, idx) => {
                  const selected = idx === prefs.trackIndex;
                  return (
                    <button
                      key={track.id}
                      type='button'
                      onClick={() => selectTrack(idx)}
                      className={`w-full px-2.5 py-2 rounded-md border flex items-center justify-between gap-2 text-left transition-all cursor-pointer active:scale-[0.99] ${
                        selected
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-white'
                          : 'bg-black/30 hover:bg-black/50 border-white/10 text-slate-300'
                      }`}
                    >
                      <div className='flex items-center gap-2 min-w-0'>
                        <span className={`w-5 h-5 rounded-sm flex items-center justify-center text-[9px] font-black shrink-0 ${
                          selected ? 'bg-[#0c321c] text-emerald-300 border border-emerald-400/40' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {idx + 1}
                        </span>
                        <div className='min-w-0'>
                          <p className='text-[10.5px] font-black uppercase italic leading-tight break-words'>
                            {track.title}
                          </p>
                          <p className='text-[8.5px] font-bold text-slate-400 leading-tight break-words'>
                            {track.subtitle}
                          </p>
                        </div>
                      </div>
                      <span className='text-[8.5px] font-black text-slate-400 tabular-nums shrink-0'>
                        {selected && prefs.enabled ? (isPlaying && !prefs.muted ? 'Sonando' : 'Activa') : track.durationLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
