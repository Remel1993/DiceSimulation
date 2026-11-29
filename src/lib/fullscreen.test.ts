import test from 'node:test';
import assert from 'node:assert/strict';
import { applyNativeImmersiveFullscreen, initFullscreenLifecycle, type FullscreenAdapter } from './fullscreen.ts';

test('applyNativeImmersiveFullscreen skips web platform cleanly', async () => {
  let called = 0;
  const adapter: FullscreenAdapter = {
    isNativePlatform: () => false,
    setStyleDark: async () => { called += 1; },
    hideBars: async () => { called += 1; },
  };
  const applied = await applyNativeImmersiveFullscreen(adapter);
  assert.equal(applied, false);
  assert.equal(called, 0);
});

test('applyNativeImmersiveFullscreen sets dark style and hides system bars on native Android', async () => {
  const ops: string[] = [];
  const adapter: FullscreenAdapter = {
    isNativePlatform: () => true,
    setStyleDark: async () => { ops.push('style:dark'); },
    hideBars: async () => { ops.push('hide'); },
  };
  const applied = await applyNativeImmersiveFullscreen(adapter);
  assert.equal(applied, true);
  assert.deepEqual(ops, ['style:dark', 'hide']);
});

test('initFullscreenLifecycle re-hides system bars when app returns to foreground', async () => {
  let hideCalls = 0;
  let removed = false;
  let appStateCb: ((state: { isActive: boolean }) => void) | null = null;
  const listeners = new Map<string, Set<() => void>>();

  const origWindow = (globalThis as any).window;
  const origDoc = (globalThis as any).document;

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
    hidden: false,
    addEventListener: (ev: string, fn: () => void) => {
      if (!listeners.has(`doc:${ev}`)) listeners.set(`doc:${ev}`, new Set());
      listeners.get(`doc:${ev}`)!.add(fn);
    },
    removeEventListener: (ev: string, fn: () => void) => {
      listeners.get(`doc:${ev}`)?.delete(fn);
    },
  };

  try {
    const adapter: FullscreenAdapter = {
      isNativePlatform: () => true,
      setStyleDark: async () => {},
      hideBars: async () => { hideCalls += 1; },
      addAppStateListener: (cb) => {
        appStateCb = cb;
        return { remove: () => { removed = true; } };
      },
    };

    const cleanup = initFullscreenLifecycle(adapter);
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(hideCalls, 1);

    appStateCb?.({ isActive: false });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(hideCalls, 1);

    appStateCb?.({ isActive: true });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(hideCalls, 2);

    listeners.get('focus')?.forEach((fn) => fn());
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(hideCalls, 3);

    cleanup();
    assert.equal(removed, true);
  } finally {
    (globalThis as any).window = origWindow;
    (globalThis as any).document = origDoc;
  }
});
