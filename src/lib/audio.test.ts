import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTION_CLICK_GAIN,
  ACTION_CLICK_SFX_SRC,
  ACTION_CLICK_START_OFFSET_SEC,
  BACK_CLICK_GAIN,
  BACK_CLICK_SFX_SRC,
  BACK_CLICK_START_OFFSET_SEC,
  BOARD_DECISION_GAIN,
  BOARD_DECISION_SFX_SRC,
  BOARD_DECISION_START_OFFSET_SEC,
  BUTTON_CLICK_GAIN,
  BUTTON_CLICK_SFX_SRC,
  BUTTON_CLICK_START_OFFSET_SEC,
  GOAL_CHEERS_GAIN,
  GOAL_CHEERS_SFX_SRC,
  GOAL_CHEERS_START_OFFSET_SEC,
  INJURY_ALERT_GAIN,
  INJURY_ALERT_SFX_SRC,
  INJURY_ALERT_START_OFFSET_SEC,
  SIGNING_SFX_GAIN,
  SIGNING_SFX_SRC,
  SIGNING_SFX_START_OFFSET_SEC,
  isActionSfxTarget,
  isBackSfxTarget,
  isInteractiveButtonTarget,
  isSigningSfxTarget,
  resolveButtonSfxKind,
  shouldThrottleClick
} from './audio';

test('audio constants assign tap, back, action, board decision, injury alert, and signing SFX cleanly', () => {
  assert.equal(BUTTON_CLICK_SFX_SRC, '/sfx/tap-button-ui.mp3');
  assert.ok(BUTTON_CLICK_GAIN > 0 && BUTTON_CLICK_GAIN < 1.0);
  assert.equal(BUTTON_CLICK_START_OFFSET_SEC, 0);

  assert.equal(BACK_CLICK_SFX_SRC, '/sfx/select-button-ui.mp3');
  assert.equal(BACK_CLICK_GAIN, 0.8);
  assert.ok(BACK_CLICK_START_OFFSET_SEC >= 0 && BACK_CLICK_START_OFFSET_SEC <= 0.02);

  assert.equal(ACTION_CLICK_SFX_SRC, '/sfx/action-button-ui.mp3');
  assert.ok(ACTION_CLICK_GAIN > 1.4, 'action SFX should remain punchy and clear over background music');
  assert.equal(ACTION_CLICK_START_OFFSET_SEC, 0);

  assert.equal(BOARD_DECISION_SFX_SRC, '/sfx/board-decision-alert.mp3');
  assert.ok(BOARD_DECISION_GAIN > 0.5 && BOARD_DECISION_GAIN <= 1.2);
  assert.ok(BOARD_DECISION_START_OFFSET_SEC >= 0 && BOARD_DECISION_START_OFFSET_SEC <= 0.1);

  assert.equal(INJURY_ALERT_SFX_SRC, '/sfx/injury-alert.mp3');
  assert.ok(INJURY_ALERT_GAIN > 1.0 && INJURY_ALERT_GAIN <= 1.8);
  assert.ok(INJURY_ALERT_START_OFFSET_SEC >= 0 && INJURY_ALERT_START_OFFSET_SEC <= 0.08);

  assert.equal(SIGNING_SFX_SRC, '/sfx/signing-contract.mp3');
  assert.ok(SIGNING_SFX_GAIN > 0.5 && SIGNING_SFX_GAIN <= 1.2);
  assert.ok(SIGNING_SFX_START_OFFSET_SEC >= 0 && SIGNING_SFX_START_OFFSET_SEC <= 0.03);

  assert.equal(GOAL_CHEERS_SFX_SRC, '/assets/aistudio/goal_cheers_f8f409f5.mp3');
  assert.ok(GOAL_CHEERS_GAIN > 0.15 && GOAL_CHEERS_GAIN <= 0.45, 'goal cheers SFX should remain subtle/low');
  assert.equal(GOAL_CHEERS_START_OFFSET_SEC, 0);
});

test('shouldThrottleClick prevents duplicate triggers within 35ms while allowing fast taps', () => {
  assert.equal(shouldThrottleClick(1010, 1000), true);
  assert.equal(shouldThrottleClick(1034, 1000), true);
  assert.equal(shouldThrottleClick(1035, 1000), false);
  assert.equal(shouldThrottleClick(1200, 1000), false);
});

test('resolveButtonSfxKind routes action, back, and general buttons accurately', () => {
  const makeTarget = (matched: { disabled?: boolean; ariaDisabled?: string; sfx?: string } | null) => ({
    closest: () =>
      matched
        ? {
            hasAttribute: (attr: string) => attr === 'disabled' && Boolean(matched.disabled),
            getAttribute: (attr: string) => {
              if (attr === 'aria-disabled') return matched.ariaDisabled ?? null;
              if (attr === 'data-sfx') return matched.sfx ?? null;
              return null;
            }
          }
        : null
  }) as unknown as EventTarget;

  assert.equal(isInteractiveButtonTarget(null), false);
  assert.equal(isInteractiveButtonTarget(makeTarget(null)), false);
  assert.equal(isInteractiveButtonTarget(makeTarget({})), true);
  assert.equal(isInteractiveButtonTarget(makeTarget({ disabled: true })), false);
  assert.equal(isInteractiveButtonTarget(makeTarget({ ariaDisabled: 'true' })), false);
  assert.equal(isInteractiveButtonTarget(makeTarget({ ariaDisabled: 'false' })), true);

  assert.equal(isActionSfxTarget(makeTarget({ sfx: 'action' })), true);
  assert.equal(isActionSfxTarget(makeTarget({ sfx: 'back' })), false);
  assert.equal(isBackSfxTarget(makeTarget({ sfx: 'back' })), true);
  assert.equal(isBackSfxTarget(makeTarget({ sfx: 'action' })), false);
  assert.equal(isBackSfxTarget(makeTarget({ sfx: 'back', disabled: true })), false);
  assert.equal(isSigningSfxTarget(makeTarget({ sfx: 'signing' })), true);
  assert.equal(isSigningSfxTarget(makeTarget({ sfx: 'signing', disabled: true })), false);

  assert.equal(resolveButtonSfxKind(null), null);
  assert.equal(resolveButtonSfxKind(makeTarget(null)), null);
  assert.equal(resolveButtonSfxKind(makeTarget({})), 'click');
  assert.equal(resolveButtonSfxKind(makeTarget({ sfx: 'back' })), 'back');
  assert.equal(resolveButtonSfxKind(makeTarget({ sfx: 'signing' })), 'signing');
  assert.equal(resolveButtonSfxKind(makeTarget({ sfx: 'action' })), 'action');
  assert.equal(resolveButtonSfxKind(makeTarget({ disabled: true })), null);
  assert.equal(resolveButtonSfxKind(makeTarget({ sfx: 'back', disabled: true })), null);
  assert.equal(resolveButtonSfxKind(makeTarget({ sfx: 'signing', disabled: true })), null);
  assert.equal(resolveButtonSfxKind(makeTarget({ sfx: 'action', disabled: true })), null);
});

import {
  DEFAULT_SFX_PREFS,
  clampSfxVolume,
  loadSfxPrefs,
  sanitizeSfxPrefs,
  saveSfxPrefs
} from './audio';

test('SFX preferences sanitize, clamp volume, and persist cleanly', () => {
  assert.equal(clampSfxVolume(1.5), 1);
  assert.equal(clampSfxVolume(-0.2), 0);
  assert.equal(clampSfxVolume(0.654), 0.65);

  const sanitized = sanitizeSfxPrefs({ enabled: false, volume: 2 });
  assert.deepEqual(sanitized, { enabled: false, volume: 1 });

  const map = new Map<string, string>();
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    }
  };
  assert.deepEqual(loadSfxPrefs(store), DEFAULT_SFX_PREFS);
  saveSfxPrefs({ enabled: false, volume: 0.4 }, store);
  assert.deepEqual(loadSfxPrefs(store), { enabled: false, volume: 0.4 });
});
