import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initScreenWakeLockLifecycle,
  type ScreenWakeLockAdapter,
  type ScreenWakeLockSentinel,
} from './screenWakeLock.ts';

function setupDomGlobals() {
  const listeners = new Map<string, Set<() => void>>();
  const origWindow = (globalThis as any).window;
  const origDoc = (globalThis as any).document;
  let docHidden = false;

  (globalThis as any).window = {
    addEventListener: (ev: string, fn: () => void) => {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev)!.add(fn);
    },
    removeEventListener: (ev: string, fn: () => void) => {
      listeners.get(ev)?.delete(fn);
    },
  };

  (globalThis as any).document = {
    get hidden() {
      return docHidden;
    },
    addEventListener: (ev: string, fn: () => void) => {
      if (!listeners.has(`doc:${ev}`)) listeners.set(`doc:${ev}`, new Set());
      listeners.get(`doc:${ev}`)!.add(fn);
    },
    removeEventListener: (ev: string, fn: () => void) => {
      listeners.get(`doc:${ev}`)?.delete(fn);
    },
  };

  return {
    listeners,
    setHidden: (v: boolean) => {
      docHidden = v;
    },
    emit: (name: string) => {
      listeners.get(name)?.forEach((fn) => fn());
    },
    restore: () => {
      (globalThis as any).window = origWindow;
      (globalThis as any).document = origDoc;
    },
  };
}

test('initScreenWakeLockLifecycle acquires wake lock immediately and releases on cleanup', async () => {
  const dom = setupDomGlobals();
  let requests = 0;
  let releases = 0;
  const sentinels: ScreenWakeLockSentinel[] = [];

  try {
    const adapter: ScreenWakeLockAdapter = {
      isSupported: () => true,
      isVisible: () => !dom.listeners.has('never') && !(globalThis as any).document.hidden,
      requestWakeLock: async () => {
        requests += 1;
        const s: ScreenWakeLockSentinel = {
          released: false,
          release: async () => {
            s.released = true;
            releases += 1;
          },
        };
        sentinels.push(s);
        return s;
      },
    };

    const cleanup = initScreenWakeLockLifecycle(adapter);
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(requests, 1);
    assert.equal(releases, 0);

    // Focus while sentinel is still active should not duplicate requests
    dom.emit('focus');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(requests, 1);

    cleanup();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(releases, 1);
    assert.equal(sentinels[0].released, true);
  } finally {
    dom.restore();
  }
});

test('initScreenWakeLockLifecycle retries on user gesture after initial rejection and re-acquires after release', async () => {
  const dom = setupDomGlobals();
  let requests = 0;
  let shouldReject = true;
  let releaseHandler: (() => void) | null = null;

  try {
    const adapter: ScreenWakeLockAdapter = {
      isSupported: () => true,
      isVisible: () => !(globalThis as any).document.hidden,
      requestWakeLock: async () => {
        requests += 1;
        if (shouldReject) {
          throw new Error('NotAllowedError');
        }
        return {
          released: false,
          release: async () => {},
          addEventListener: (type, cb) => {
            if (type === 'release') releaseHandler = cb;
          },
        };
      },
    };

    const cleanup = initScreenWakeLockLifecycle(adapter);
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(requests, 1);

    // User taps screen -> acquires wake lock
    shouldReject = false;
    dom.emit('pointerdown');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(requests, 2);

    // OS/Browser releases sentinel when tab hides, then user returns
    releaseHandler?.();
    dom.setHidden(true);
    dom.emit('doc:visibilitychange');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(requests, 2);

    dom.setHidden(false);
    dom.emit('doc:visibilitychange');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(requests, 3);

    cleanup();
  } finally {
    dom.restore();
  }
});
