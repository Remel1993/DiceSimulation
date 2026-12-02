import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDieValue,
  getDieFaceRotation,
  computeNextDieAngle,
  isAngleMatchingFace,
  getDiePipPositions,
  getDieOutcomeVisual
} from './dice3d';

test('normalizeDieValue clamps invalid values to 1 and keeps 1..6', () => {
  assert.equal(normalizeDieValue(null), 1);
  assert.equal(normalizeDieValue(undefined), 1);
  assert.equal(normalizeDieValue(0), 1);
  assert.equal(normalizeDieValue(7), 1);
  for (let i = 1; i <= 6; i++) {
    assert.equal(normalizeDieValue(i), i);
  }
});

test('getDieFaceRotation produces distinct orthogonal orientations for 1..6', () => {
  const keys = new Set<string>();
  for (let i = 1; i <= 6; i++) {
    const r = getDieFaceRotation(i);
    assert.equal(Math.abs(r.rx % 90), 0);
    assert.equal(Math.abs(r.ry % 90), 0);
    keys.add(`${r.rx},${r.ry}`);
  }
  assert.equal(keys.size, 6);
});

test('computeNextDieAngle always spins forward >= 720deg and matches target face even on repeat values', () => {
  let angle = { rx: -16, ry: 22 };
  const sequence = [4, 4, 6, 1, 2, 3, 5, 5];
  sequence.forEach((face, idx) => {
    const next = computeNextDieAngle(angle, face, idx + 1);
    assert.ok(next.rx - angle.rx >= 720, `expected rx advance >= 720 for roll ${idx + 1}`);
    assert.ok(next.ry - angle.ry >= 720, `expected ry advance >= 720 for roll ${idx + 1}`);
    assert.equal(isAngleMatchingFace(next, face), true, `angle should match face ${face}`);
    angle = next;
  });
});

test('getDiePipPositions returns exact pip counts 1..6 within 3x3 grid', () => {
  for (let i = 1; i <= 6; i++) {
    const pips = getDiePipPositions(i);
    assert.equal(pips.length, i);
    for (const [r, c] of pips) {
      assert.ok(r >= 0 && r <= 2);
      assert.ok(c >= 0 && c <= 2);
    }
  }
});

test('getDieOutcomeVisual maps rolling, pre-roll idle, and live match events accurately', () => {
  assert.deepEqual(getDieOutcomeVisual('⚽ ¡GOL de Real Madrid! (Dado: 5)', true, true), {
    tone: 'rolling',
    accentLabel: null
  });
  assert.deepEqual(getDieOutcomeVisual('⚽ ¡Comienza el encuentro!', false, false), {
    tone: 'idle',
    accentLabel: null
  });
  assert.deepEqual(getDieOutcomeVisual('⚽ ¡GOL de Brasil! (Dado: 6)', false, true), {
    tone: 'goal',
    accentLabel: '¡GOL!'
  });
  assert.deepEqual(getDieOutcomeVisual('🎯 Argentina saca 2. ¡Va a portería!', false, true), {
    tone: 'target',
    accentLabel: '¡A PORTERÍA!'
  });
  assert.deepEqual(getDieOutcomeVisual('🧤 ¡PARADÓN! Evitó el gol (Dado: 2).', false, true), {
    tone: 'save',
    accentLabel: 'PARADÓN'
  });
  assert.deepEqual(getDieOutcomeVisual('❌ España falla (Dado: 6).', false, true), {
    tone: 'miss',
    accentLabel: 'FUERA'
  });
});
