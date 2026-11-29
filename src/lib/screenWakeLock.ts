import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

export interface ScreenWakeLockSentinel {
  released?: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
  removeEventListener?: (type: 'release', listener: () => void) => void;
}

export interface ScreenWakeLockAdapter {
  isSupported: () => boolean;
  isVisible: () => boolean;
  requestWakeLock: () => Promise<ScreenWakeLockSentinel | null>;
  isNativePlatform?: () => boolean;
  addAppStateListener?: (
    cb: (state: { isActive: boolean }) => void
  ) => Promise<{ remove: () => Promise<void> | void }> | { remove: () => void };
}

const defaultAdapter: ScreenWakeLockAdapter = {
  isSupported: () =>
    typeof navigator !== 'undefined' &&
    typeof (navigator as any).wakeLock?.request === 'function',
  isVisible: () =>
    typeof document === 'undefined' ? true : !document.hidden,
  requestWakeLock: async () => {
    if (
      typeof navigator === 'undefined' ||
      typeof (navigator as any).wakeLock?.request !== 'function'
    ) {
      return null;
    }
    return (await (navigator as any).wakeLock.request('screen')) as ScreenWakeLockSentinel;
  },
  isNativePlatform: () => {
    try {
      return (
        typeof Capacitor !== 'undefined' &&
        typeof Capacitor.isNativePlatform === 'function' &&
        Capacitor.isNativePlatform()
      );
    } catch {
      return false;
    }
  },
  addAppStateListener: (cb) => CapacitorApp.addListener('appStateChange', cb),
};

export const initScreenWakeLockLifecycle = (
  adapter: ScreenWakeLockAdapter = defaultAdapter
): (() => void) => {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let disposed = false;
  let sentinel: ScreenWakeLockSentinel | null = null;
  let pendingRequest: Promise<void> | null = null;
  let appListenerHandle: { remove: () => Promise<void> | void } | null = null;

  const handleSentinelRelease = () => {
    sentinel = null;
  };

  const attachSentinel = (next: ScreenWakeLockSentinel | null) => {
    if (!next) return;
    if (disposed || !adapter.isVisible()) {
      void next.release?.().catch(() => {});
      return;
    }
    sentinel = next;
    if (typeof next.addEventListener === 'function') {
      next.addEventListener('release', handleSentinelRelease);
    }
  };

  const acquireWakeLock = async (): Promise<void> => {
    if (disposed || !adapter.isSupported() || !adapter.isVisible()) return;
    if (sentinel && !sentinel.released) return;
    if (pendingRequest) return pendingRequest;

    pendingRequest = (async () => {
      try {
        const next = await adapter.requestWakeLock();
        attachSentinel(next);
      } catch {
        // Browsers may reject before user interaction or under low-power OS rules;
        // gesture/visibility/focus listeners will retry automatically.
      } finally {
        pendingRequest = null;
      }
    })();

    return pendingRequest;
  };

  const syncWakeLock = () => {
    if (disposed) return;
    if (adapter.isVisible()) {
      void acquireWakeLock();
    }
  };

  const handleVisibility = () => {
    if (adapter.isVisible()) {
      void acquireWakeLock();
    }
  };

  const handleGesture = () => {
    if (!sentinel || sentinel.released) {
      void acquireWakeLock();
    }
  };

  syncWakeLock();

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
  }
  window.addEventListener('focus', syncWakeLock);
  window.addEventListener('pageshow', syncWakeLock);
  window.addEventListener('pointerdown', handleGesture, { capture: true, passive: true });
  window.addEventListener('touchstart', handleGesture, { capture: true, passive: true });
  window.addEventListener('click', handleGesture, { capture: true, passive: true });
  window.addEventListener('keydown', handleGesture, { capture: true, passive: true });

  if (adapter.isNativePlatform?.() && adapter.addAppStateListener) {
    Promise.resolve(
      adapter.addAppStateListener(({ isActive }) => {
        if (isActive) {
          syncWakeLock();
        }
      })
    )
      .then((handle) => {
        if (disposed) {
          void handle?.remove?.();
        } else {
          appListenerHandle = handle ?? null;
        }
      })
      .catch(() => {});
  }

  return () => {
    disposed = true;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibility);
    }
    window.removeEventListener('focus', syncWakeLock);
    window.removeEventListener('pageshow', syncWakeLock);
    window.removeEventListener('pointerdown', handleGesture, { capture: true } as any);
    window.removeEventListener('touchstart', handleGesture, { capture: true } as any);
    window.removeEventListener('click', handleGesture, { capture: true } as any);
    window.removeEventListener('keydown', handleGesture, { capture: true } as any);
    if (appListenerHandle && typeof appListenerHandle.remove === 'function') {
      void appListenerHandle.remove();
    }
    if (sentinel) {
      if (typeof sentinel.removeEventListener === 'function') {
        sentinel.removeEventListener('release', handleSentinelRelease);
      }
      const toRelease = sentinel;
      sentinel = null;
      void toRelease.release?.().catch(() => {});
    }
  };
};
