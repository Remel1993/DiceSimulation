import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPointWithinRect,
  shouldTriggerFallbackTap,
  TOUCH_SLOP_MAX_PX,
  TOUCH_TAP_MAX_MS,
  type TouchTapRect
} from './touchResponsiveness.ts';

const sampleRect: TouchTapRect = {
  left: 100,
  top: 200,
  right: 180,
  bottom: 240,
  width: 80,
  height: 40,
};

test('isPointWithinRect respects margin for compact touch halo', () => {
  assert.equal(isPointWithinRect(120, 220, sampleRect, 0), true);
  assert.equal(isPointWithinRect(95, 220, sampleRect, 0), false);
  assert.equal(isPointWithinRect(95, 220, sampleRect, 6), true);
  assert.equal(isPointWithinRect(80, 220, sampleRect, 6), false);
});

test('shouldTriggerFallbackTap recovers micro-slop taps when browser dropped native click', () => {
  assert.equal(
    shouldTriggerFallbackTap({
      maxDist: 9,
      elapsedMs: 180,
      nativeClicked: false,
      endX: 140,
      endY: 222,
      rect: sampleRect,
    }),
    true
  );

  // If browser already fired native click, never double-fire
  assert.equal(
    shouldTriggerFallbackTap({
      maxDist: 4,
      elapsedMs: 120,
      nativeClicked: true,
      endX: 140,
      endY: 222,
      rect: sampleRect,
    }),
    false
  );

  // If user scrolled past slop threshold, do not click
  assert.equal(
    shouldTriggerFallbackTap({
      maxDist: TOUCH_SLOP_MAX_PX + 2,
      elapsedMs: 180,
      nativeClicked: false,
      endX: 140,
      endY: 222,
      rect: sampleRect,
    }),
    false
  );

  // If user dragged far off the button to cancel, do not click
  assert.equal(
    shouldTriggerFallbackTap({
      maxDist: 10,
      elapsedMs: 180,
      nativeClicked: false,
      endX: 250,
      endY: 222,
      rect: sampleRect,
    }),
    false
  );

  // If held too long (long-press), do not synthesize click
  assert.equal(
    shouldTriggerFallbackTap({
      maxDist: 2,
      elapsedMs: TOUCH_TAP_MAX_MS + 100,
      nativeClicked: false,
      endX: 140,
      endY: 222,
      rect: sampleRect,
    }),
    false
  );
});
