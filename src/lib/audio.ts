// Resilient offline UI, Back & Action SFX utility (Web Audio API + HTMLAudio fallback)
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

export const BUTTON_CLICK_SFX_SRC = '/sfx/tap-button-ui.mp3';
export const BUTTON_CLICK_START_OFFSET_SEC = 0;
export const BUTTON_CLICK_GAIN = 0.72;

export const BACK_CLICK_SFX_SRC = '/sfx/select-button-ui.mp3';
export const BACK_CLICK_START_OFFSET_SEC = 0.02;
export const BACK_CLICK_GAIN = 0.80;

export const ACTION_CLICK_SFX_SRC = '/sfx/action-button-ui.mp3';
export const ACTION_CLICK_START_OFFSET_SEC = 0;
export const ACTION_CLICK_GAIN = 1.55;

export const BOARD_DECISION_SFX_SRC = '/sfx/board-decision-alert.mp3';
export const BOARD_DECISION_START_OFFSET_SEC = 0.08;
export const BOARD_DECISION_GAIN = 0.95;

export const INJURY_ALERT_SFX_SRC = '/sfx/injury-alert.mp3';
export const INJURY_ALERT_START_OFFSET_SEC = 0.06;
export const INJURY_ALERT_GAIN = 1.45;

export const SIGNING_SFX_SRC = '/sfx/signing-contract.mp3';
export const SIGNING_SFX_START_OFFSET_SEC = 0.015;
export const SIGNING_SFX_GAIN = 0.90;

export const GOAL_CHEERS_SFX_SRC = '/assets/aistudio/goal_cheers_f8f409f5.mp3';
export const GOAL_CHEERS_START_OFFSET_SEC = 0;
export const GOAL_CHEERS_GAIN = 0.30;

export type SfxKey = 'click' | 'back' | 'action' | 'board' | 'injury' | 'signing' | 'goal';

export interface SfxPrefs {
  enabled: boolean;
  volume: number;
}

export const SFX_PREFS_KEY = 'dice-football-hub-elite-v8_sfx_prefs';
export const DEFAULT_SFX_PREFS: SfxPrefs = {
  enabled: true,
  volume: 1
};

export function clampSfxVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SFX_PREFS.volume;
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
}

export function sanitizeSfxPrefs(raw: Partial<SfxPrefs> | null | undefined): SfxPrefs {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : DEFAULT_SFX_PREFS.enabled,
    volume: typeof source.volume === 'number' ? clampSfxVolume(source.volume) : DEFAULT_SFX_PREFS.volume
  };
}

export function loadSfxPrefs(storage?: Pick<Storage, 'getItem'> | null): SfxPrefs {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return { ...DEFAULT_SFX_PREFS };
    const raw = store.getItem(SFX_PREFS_KEY);
    if (!raw) return { ...DEFAULT_SFX_PREFS };
    return sanitizeSfxPrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SFX_PREFS };
  }
}

export function saveSfxPrefs(prefs: SfxPrefs, storage?: Pick<Storage, 'setItem'> | null): SfxPrefs {
  const sanitized = sanitizeSfxPrefs(prefs);
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (store) {
      store.setItem(SFX_PREFS_KEY, JSON.stringify(sanitized));
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
  return sanitized;
}

interface SfxConfig {
  src: string;
  startOffsetSec: number;
  gain: number;
  fallbackVolume: number;
}

const SFX_CONFIGS: Record<SfxKey, SfxConfig> = {
  click: {
    src: BUTTON_CLICK_SFX_SRC,
    startOffsetSec: BUTTON_CLICK_START_OFFSET_SEC,
    gain: BUTTON_CLICK_GAIN,
    fallbackVolume: 0.42
  },
  back: {
    src: BACK_CLICK_SFX_SRC,
    startOffsetSec: BACK_CLICK_START_OFFSET_SEC,
    gain: BACK_CLICK_GAIN,
    fallbackVolume: 0.45
  },
  action: {
    src: ACTION_CLICK_SFX_SRC,
    startOffsetSec: ACTION_CLICK_START_OFFSET_SEC,
    gain: ACTION_CLICK_GAIN,
    fallbackVolume: 0.9
  },
  board: {
    src: BOARD_DECISION_SFX_SRC,
    startOffsetSec: BOARD_DECISION_START_OFFSET_SEC,
    gain: BOARD_DECISION_GAIN,
    fallbackVolume: 0.55
  },
  injury: {
    src: INJURY_ALERT_SFX_SRC,
    startOffsetSec: INJURY_ALERT_START_OFFSET_SEC,
    gain: INJURY_ALERT_GAIN,
    fallbackVolume: 0.8
  },
  signing: {
    src: SIGNING_SFX_SRC,
    startOffsetSec: SIGNING_SFX_START_OFFSET_SEC,
    gain: SIGNING_SFX_GAIN,
    fallbackVolume: 0.55
  },
  goal: {
    src: GOAL_CHEERS_SFX_SRC,
    startOffsetSec: GOAL_CHEERS_START_OFFSET_SEC,
    gain: GOAL_CHEERS_GAIN,
    fallbackVolume: 0.18
  }
};

interface SfxSlotState {
  rawBytes: ArrayBuffer | null;
  fetchPromise: Promise<ArrayBuffer | null> | null;
  decodedBuffer: AudioBuffer | null;
  decodePromise: Promise<AudioBuffer | null> | null;
  decodedForCtx: AudioContext | null;
  fallbackPool: HTMLAudioElement[];
  fallbackIdx: number;
}

const createSlotState = (): SfxSlotState => ({
  rawBytes: null,
  fetchPromise: null,
  decodedBuffer: null,
  decodePromise: null,
  decodedForCtx: null,
  fallbackPool: [],
  fallbackIdx: 0
});

const sfxSlots: Record<SfxKey, SfxSlotState> = {
  click: createSlotState(),
  back: createSlotState(),
  action: createSlotState(),
  board: createSlotState(),
  injury: createSlotState(),
  signing: createSlotState(),
  goal: createSlotState()
};

let globalAudioCtx: AudioContext | null = null;
let lifecycleInitialized = false;
let lastPlayTimestamp = 0;
const lastNotificationTimestamps: Record<string, number> = {};
const activeGoalStoppers = new Set<() => void>();
const FALLBACK_POOL_SIZE = 3;
let cachedSfxPrefs: SfxPrefs | null = null;

export function getSfxPrefs(): SfxPrefs {
  if (!cachedSfxPrefs) {
    cachedSfxPrefs = loadSfxPrefs();
  }
  return cachedSfxPrefs;
}

export function setSfxPrefs(next: Partial<SfxPrefs>): SfxPrefs {
  const merged = sanitizeSfxPrefs({ ...getSfxPrefs(), ...next });
  cachedSfxPrefs = saveSfxPrefs(merged);
  return cachedSfxPrefs;
}

export function isInteractiveButtonTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const el = (target as Element).closest('button, [role="button"]');
  if (!el) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return false;
  }
  return true;
}

export function isActionSfxTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const el = (target as Element).closest('button, [role="button"]');
  if (!el) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return false;
  }
  return el.getAttribute('data-sfx') === 'action';
}

export function isBackSfxTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const el = (target as Element).closest('button, [role="button"]');
  if (!el) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return false;
  }
  return el.getAttribute('data-sfx') === 'back';
}

export function isSigningSfxTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const el = (target as Element).closest('button, [role="button"]');
  if (!el) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return false;
  }
  return el.getAttribute('data-sfx') === 'signing';
}

export function resolveButtonSfxKind(target: EventTarget | null): SfxKey | null {
  if (isActionSfxTarget(target)) return 'action';
  if (isBackSfxTarget(target)) return 'back';
  if (isSigningSfxTarget(target)) return 'signing';
  if (isInteractiveButtonTarget(target)) return 'click';
  return null;
}

export function shouldThrottleClick(nowMs: number, previousMs: number, minGapMs: number = 35): boolean {
  return nowMs - previousMs < minGapMs;
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function getFallbackAudio(key: SfxKey): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  const slot = sfxSlots[key];
  const cfg = SFX_CONFIGS[key];
  if (slot.fallbackPool.length === 0) {
    for (let i = 0; i < FALLBACK_POOL_SIZE; i++) {
      const el = new Audio(cfg.src);
      el.preload = 'auto';
      el.volume = cfg.fallbackVolume;
      slot.fallbackPool.push(el);
    }
  }
  const item = slot.fallbackPool[slot.fallbackIdx % slot.fallbackPool.length];
  slot.fallbackIdx = (slot.fallbackIdx + 1) % slot.fallbackPool.length;
  return item;
}

function fetchRawBytes(key: SfxKey): Promise<ArrayBuffer | null> {
  const slot = sfxSlots[key];
  const cfg = SFX_CONFIGS[key];
  if (slot.rawBytes) return Promise.resolve(slot.rawBytes);
  if (typeof fetch !== 'function') return Promise.resolve(null);
  if (!slot.fetchPromise) {
    slot.fetchPromise = fetch(cfg.src, { cache: 'force-cache' })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (buf) slot.rawBytes = buf;
        return buf;
      })
      .catch(() => null)
      .finally(() => {
        if (!slot.rawBytes) slot.fetchPromise = null;
      });
  }
  return slot.fetchPromise;
}

function resetDecodedSlots(): void {
  (Object.keys(sfxSlots) as SfxKey[]).forEach((key) => {
    sfxSlots[key].decodedBuffer = null;
    sfxSlots[key].decodedForCtx = null;
    sfxSlots[key].decodePromise = null;
  });
}

function ensureAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!globalAudioCtx || globalAudioCtx.state === 'closed') {
    try {
      globalAudioCtx = new Ctor({ latencyHint: 'interactive' });
      resetDecodedSlots();
    } catch {
      try {
        globalAudioCtx = new Ctor();
        resetDecodedSlots();
      } catch {
        globalAudioCtx = null;
      }
    }
  }
  return globalAudioCtx;
}

async function ensureDecodedBuffer(key: SfxKey, ctx: AudioContext): Promise<AudioBuffer | null> {
  const slot = sfxSlots[key];
  if (slot.decodedBuffer && slot.decodedForCtx === ctx) return slot.decodedBuffer;
  if (slot.decodePromise && slot.decodedForCtx === ctx) return slot.decodePromise;

  slot.decodedForCtx = ctx;
  slot.decodePromise = (async () => {
    const bytes = await fetchRawBytes(key);
    if (!bytes || ctx.state === 'closed') return null;
    try {
      const cloned = bytes.slice(0);
      const audioBuf = await ctx.decodeAudioData(cloned);
      if (slot.decodedForCtx === ctx) {
        slot.decodedBuffer = audioBuf;
      }
      return audioBuf;
    } catch {
      return null;
    }
  })();

  const result = await slot.decodePromise;
  if (!result && slot.decodedForCtx === ctx) {
    slot.decodePromise = null;
  }
  return result;
}

function playBufferOnContext(key: SfxKey, ctx: AudioContext, buffer: AudioBuffer): void {
  const cfg = SFX_CONFIGS[key];
  const sfxPrefs = getSfxPrefs();
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(cfg.gain * sfxPrefs.volume, ctx.currentTime);

  // Soft peak limiter prevents clipping when boosting gain over background music
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-3, ctx.currentTime);
  compressor.knee.setValueAtTime(6, ctx.currentTime);
  compressor.ratio.setValueAtTime(8, ctx.currentTime);
  compressor.attack.setValueAtTime(0.001, ctx.currentTime);
  compressor.release.setValueAtTime(0.05, ctx.currentTime);

  source.connect(gain);
  gain.connect(compressor);
  compressor.connect(ctx.destination);

  const offset =
    cfg.startOffsetSec > 0 && buffer.duration > cfg.startOffsetSec + 0.05
      ? cfg.startOffsetSec
      : 0;
  let stopGoalHandle: (() => void) | null = null;
  if (key === 'goal') {
    stopGoalHandle = () => {
      try {
        source.stop();
      } catch {
        // Ignore if already stopped
      }
    };
    activeGoalStoppers.add(stopGoalHandle);
  }
  source.start(0, offset);
  source.onended = () => {
    if (stopGoalHandle) {
      activeGoalStoppers.delete(stopGoalHandle);
    }
    try {
      source.disconnect();
      gain.disconnect();
      compressor.disconnect();
    } catch {
      // Ignore disconnect errors on already disposed nodes
    }
  };
}

function playViaFallbackElement(key: SfxKey): void {
  try {
    const cfg = SFX_CONFIGS[key];
    const sfxPrefs = getSfxPrefs();
    const audio = getFallbackAudio(key);
    if (!audio) return;
    audio.currentTime = cfg.startOffsetSec;
    audio.volume = Math.min(1, Math.max(0, cfg.fallbackVolume * sfxPrefs.volume));
    if (key === 'goal') {
      const stopGoalAudio = () => {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // Ignore stop errors
        }
        activeGoalStoppers.delete(stopGoalAudio);
      };
      activeGoalStoppers.add(stopGoalAudio);
      audio.onended = () => {
        activeGoalStoppers.delete(stopGoalAudio);
      };
    }
    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {});
    }
  } catch {
    // Ignore playback errors in restricted environments
  }
}

function playSfx(key: SfxKey, options?: { isNotification?: boolean }): void {
  try {
    const sfxPrefs = getSfxPrefs();
    if (!sfxPrefs.enabled || sfxPrefs.volume <= 0) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (options?.isNotification) {
      const prev = lastNotificationTimestamps[key] || 0;
      if (shouldThrottleClick(now, prev, 150)) return;
      lastNotificationTimestamps[key] = now;
    } else {
      if (shouldThrottleClick(now, lastPlayTimestamp)) return;
      lastPlayTimestamp = now;
    }

    const ctx = ensureAudioContext();
    if (!ctx) {
      playViaFallbackElement(key);
      return;
    }

    const playNowOrAfterResume = (buffer: AudioBuffer) => {
      if ((ctx.state as string) === 'running') {
        playBufferOnContext(key, ctx, buffer);
        return;
      }
      const requestedAt = Date.now();
      ctx
        .resume()
        .then(() => {
          if ((ctx.state as string) === 'running' && Date.now() - requestedAt < 1000) {
            playBufferOnContext(key, ctx, buffer);
          }
        })
        .catch(() => {
          playViaFallbackElement(key);
        });
    };

    const slot = sfxSlots[key];
    if (slot.decodedBuffer && slot.decodedForCtx === ctx) {
      playNowOrAfterResume(slot.decodedBuffer);
    } else {
      if ((ctx.state as string) !== 'running') {
        ctx.resume().catch(() => {});
      }
      void ensureDecodedBuffer(key, ctx).then((buf) => {
        if (buf) {
          playNowOrAfterResume(buf);
        } else {
          playViaFallbackElement(key);
        }
      });
    }
  } catch {
    // Ignore audio context errors in restricted environments
  }
}

export function resumeAudioEngine(): void {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const state = ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
    void ensureDecodedBuffer('click', ctx);
    void ensureDecodedBuffer('back', ctx);
    void ensureDecodedBuffer('action', ctx);
    void ensureDecodedBuffer('board', ctx);
    void ensureDecodedBuffer('injury', ctx);
    void ensureDecodedBuffer('signing', ctx);
    void ensureDecodedBuffer('goal', ctx);
  } catch {
    // Ignore resume errors when called outside user gesture
  }
}

export function preloadClickSound(): void {
  if (typeof window === 'undefined') return;
  void fetchRawBytes('click');
  void fetchRawBytes('back');
  void fetchRawBytes('action');
  void fetchRawBytes('board');
  void fetchRawBytes('injury');
  void fetchRawBytes('signing');
  void fetchRawBytes('goal');
  getFallbackAudio('click');
  getFallbackAudio('back');
  getFallbackAudio('action');
  getFallbackAudio('board');
  getFallbackAudio('injury');
  getFallbackAudio('signing');
  getFallbackAudio('goal');
  const ctx = ensureAudioContext();
  if (ctx) {
    void ensureDecodedBuffer('click', ctx);
    void ensureDecodedBuffer('back', ctx);
    void ensureDecodedBuffer('action', ctx);
    void ensureDecodedBuffer('board', ctx);
    void ensureDecodedBuffer('injury', ctx);
    void ensureDecodedBuffer('signing', ctx);
    void ensureDecodedBuffer('goal', ctx);
  }
}

export function initAudioLifecycle(): () => void {
  if (typeof window === 'undefined' || lifecycleInitialized) {
    return () => {};
  }
  lifecycleInitialized = true;
  preloadClickSound();

  const handleForeground = () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    resumeAudioEngine();
  };

  document.addEventListener('visibilitychange', handleForeground);
  window.addEventListener('pageshow', handleForeground);
  window.addEventListener('focus', handleForeground);

  let capHandle: { remove: () => Promise<void> } | null = null;
  if (Capacitor.isNativePlatform()) {
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        resumeAudioEngine();
      }
    })
      .then((h) => {
        capHandle = h;
      })
      .catch(() => {});
  }

  return () => {
    lifecycleInitialized = false;
    document.removeEventListener('visibilitychange', handleForeground);
    window.removeEventListener('pageshow', handleForeground);
    window.removeEventListener('focus', handleForeground);
    capHandle?.remove?.().catch?.(() => {});
  };
}

export const playClick = () => playSfx('click');

export const playBackClick = () => playSfx('back');

export const playActionClick = () => playSfx('action');

export const playBoardNotification = () => playSfx('board', { isNotification: true });

export const playInjuryAlert = () => playSfx('injury', { isNotification: true });

export const playSigningSound = () => playSfx('signing', { isNotification: true });

export const playGoalCheer = () => playSfx('goal', { isNotification: true });

export const stopGoalCheer = (): void => {
  const stoppers = Array.from(activeGoalStoppers);
  activeGoalStoppers.clear();
  for (const stop of stoppers) {
    try {
      stop();
    } catch {
      // Ignore stop errors
    }
  }
};

