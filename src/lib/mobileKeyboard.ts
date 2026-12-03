const NON_KEYBOARD_INPUT_TYPES = new Set([
  'range',
  'checkbox',
  'radio',
  'file',
  'color',
  'button',
  'submit',
  'reset',
  'hidden',
  'image'
]);

export function dismissMobileKeyboard(target?: HTMLElement | null): void {
  if (typeof document === 'undefined') return;

  const blurEl = (el: HTMLElement | null | undefined) => {
    if (!el || typeof el.blur !== 'function') return;
    try {
      el.blur();
    } catch {}
  };

  blurEl(target);
  const active = document.activeElement;
  if (active && active instanceof HTMLElement && active !== document.body) {
    blurEl(active);
  }

  if (typeof window !== 'undefined') {
    const capKeyboard = (window as any)?.Capacitor?.Plugins?.Keyboard;
    if (capKeyboard && typeof capKeyboard.hide === 'function') {
      try {
        Promise.resolve(capKeyboard.hide()).catch(() => {});
      } catch {}
    }

    window.requestAnimationFrame(() => {
      blurEl(target);
      const current = document.activeElement;
      if (
        current &&
        current instanceof HTMLElement &&
        (current.tagName === 'INPUT' || current.tagName === 'TEXTAREA' || current.isContentEditable)
      ) {
        blurEl(current);
      }
    });
  }
}

export function isKeyboardCommitEvent(e: {
  key?: string;
  code?: string;
  keyCode?: number;
  which?: number;
}): boolean {
  const key = e.key || '';
  const code = e.code || '';
  const num = e.keyCode ?? e.which ?? 0;
  return (
    key === 'Enter' ||
    key === 'NumpadEnter' ||
    key === 'Search' ||
    key === 'Go' ||
    key === 'Done' ||
    key === 'Send' ||
    code === 'Enter' ||
    code === 'NumpadEnter' ||
    num === 13
  );
}

export function isKeyboardCancelEvent(e: {
  key?: string;
  keyCode?: number;
  which?: number;
}): boolean {
  return e.key === 'Escape' || (e.keyCode ?? e.which ?? 0) === 27;
}

export function setupMobileKeyboardUX(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  let focusScrollTimer: number | null = null;
  let blurTimer: number | null = null;

  const isTextLikeInput = (el: EventTarget | null): el is HTMLInputElement | HTMLTextAreaElement => {
    if (!el || !(el instanceof HTMLElement)) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_KEYBOARD_INPUT_TYPES.has(type);
  };

  const handleFocusIn = (e: FocusEvent) => {
    const target = e.target;
    if (!isTextLikeInput(target)) return;
    if (focusScrollTimer !== null) window.clearTimeout(focusScrollTimer);
    focusScrollTimer = window.setTimeout(() => {
      try {
        target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      } catch {}
    }, 260);
  };

  const handleKeyDownOrUp = (e: KeyboardEvent) => {
    const target = e.target;
    if (!isTextLikeInput(target) || target.tagName === 'TEXTAREA') return;
    if (target.dataset.keepKeyboard === 'true') return;

    if (isKeyboardCancelEvent(e)) {
      dismissMobileKeyboard(target);
      return;
    }

    if (isKeyboardCommitEvent(e)) {
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (document.activeElement === target || document.activeElement instanceof HTMLInputElement) {
          dismissMobileKeyboard(target);
        }
      }, 25);
    }
  };

  document.addEventListener('focusin', handleFocusIn, true);
  document.addEventListener('keydown', handleKeyDownOrUp, false);
  document.addEventListener('keyup', handleKeyDownOrUp, false);

  return () => {
    if (focusScrollTimer !== null) window.clearTimeout(focusScrollTimer);
    if (blurTimer !== null) window.clearTimeout(blurTimer);
    document.removeEventListener('focusin', handleFocusIn, true);
    document.removeEventListener('keydown', handleKeyDownOrUp, false);
    document.removeEventListener('keyup', handleKeyDownOrUp, false);
  };
}
