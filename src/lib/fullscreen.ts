import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

export interface FullscreenAdapter {
  isNativePlatform: () => boolean;
  setStyleDark: () => Promise<void>;
  hideBars: () => Promise<void>;
  addAppStateListener?: (cb: (state: { isActive: boolean }) => void) => Promise<{ remove: () => Promise<void> | void }> | { remove: () => void };
}

const defaultAdapter: FullscreenAdapter = {
  isNativePlatform: () => {
    try {
      return typeof Capacitor !== 'undefined' && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  },
  setStyleDark: async () => {
    await SystemBars.setStyle({ style: SystemBarsStyle.Dark });
  },
  hideBars: async () => {
    await SystemBars.hide();
  },
  addAppStateListener: (cb) => CapacitorApp.addListener('appStateChange', cb),
};

export const applyNativeImmersiveFullscreen = async (
  adapter: FullscreenAdapter = defaultAdapter
): Promise<boolean> => {
  if (!adapter.isNativePlatform()) return false;
  try {
    await adapter.setStyleDark();
  } catch {
    // Ignore on platforms/versions where setStyle is unsupported
  }
  try {
    await adapter.hideBars();
    return true;
  } catch {
    return false;
  }
};

export const initFullscreenLifecycle = (
  adapter: FullscreenAdapter = defaultAdapter
): (() => void) => {
  if (typeof window === 'undefined' || !adapter.isNativePlatform()) {
    return () => {};
  }

  let disposed = false;
  let appListenerHandle: { remove: () => Promise<void> | void } | null = null;

  const syncFullscreen = () => {
    if (disposed) return;
    void applyNativeImmersiveFullscreen(adapter);
  };

  syncFullscreen();

  const handleVisibility = () => {
    if (typeof document !== 'undefined' && !document.hidden) {
      syncFullscreen();
    }
  };

  const handleFocus = () => {
    syncFullscreen();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
  }
  window.addEventListener('focus', handleFocus);

  if (adapter.addAppStateListener) {
    Promise.resolve(
      adapter.addAppStateListener(({ isActive }) => {
        if (isActive) {
          syncFullscreen();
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
    window.removeEventListener('focus', handleFocus);
    if (appListenerHandle && typeof appListenerHandle.remove === 'function') {
      void appListenerHandle.remove();
    }
  };
};
