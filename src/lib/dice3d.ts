export interface DieRotation {
  rx: number;
  ry: number;
}

export type DieOutcomeTone = 'idle' | 'rolling' | 'goal' | 'target' | 'save' | 'miss';

export interface DieOutcomeVisual {
  tone: DieOutcomeTone;
  accentLabel: string | null;
}

/**
 * Normalizes any die input into a valid face 1..6 (defaults to 1).
 */
export function normalizeDieValue(value?: number | null): 1 | 2 | 3 | 4 | 5 | 6 {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
  const rounded = Math.round(value);
  if (rounded < 1 || rounded > 6) return 1;
  return rounded as 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Returns the CSS 3D cube rotation (in degrees) that brings `value` (1..6)
 * directly to the front (+Z) facing the viewer.
 *
 * Face placement on the cube:
 *  1 = Front  (rotateY(0deg))
 *  2 = Top    (rotateX(90deg))
 *  3 = Right  (rotateY(90deg))
 *  4 = Left   (rotateY(-90deg))
 *  5 = Bottom (rotateX(-90deg))
 *  6 = Back   (rotateY(180deg))
 */
export function getDieFaceRotation(value?: number | null): DieRotation {
  const face = normalizeDieValue(value);
  switch (face) {
    case 1:
      return { rx: 0, ry: 0 };
    case 2:
      return { rx: -90, ry: 0 };
    case 3:
      return { rx: 0, ry: -90 };
    case 4:
      return { rx: 0, ry: 90 };
    case 5:
      return { rx: 90, ry: 0 };
    case 6:
      return { rx: 0, ry: 180 };
  }
}

function normalizePositiveModulo(angle: number): number {
  const m = angle % 360;
  return m < 0 ? m + 360 : m;
}

/**
 * Computes monotonically increasing (rx, ry) target angles so every roll
 * spins forward >= 720 degrees on both axes and lands on the exact face
 * orientation, even when rolling the same number consecutively.
 */
export function computeNextDieAngle(
  prev: DieRotation,
  targetValue?: number | null,
  rollSeq = 1
): DieRotation {
  const target = getDieFaceRotation(targetValue);
  const seq = Math.max(1, Math.floor(rollSeq));
  const extraTurnsX = 2 + (seq % 2); // 2 or 3 full turns (720° or 1080°)
  const extraTurnsY = 2 + ((seq + 1) % 2);

  const curBaseX = Math.floor(prev.rx / 360) * 360;
  const curBaseY = Math.floor(prev.ry / 360) * 360;

  let nextRx = curBaseX + extraTurnsX * 360 + target.rx;
  let nextRy = curBaseY + extraTurnsY * 360 + target.ry;

  if (nextRx - prev.rx < 720) nextRx += 360;
  if (nextRy - prev.ry < 720) nextRy += 360;

  return { rx: nextRx, ry: nextRy };
}

export function isAngleMatchingFace(angle: DieRotation, value?: number | null): boolean {
  const target = getDieFaceRotation(value);
  return (
    normalizePositiveModulo(angle.rx) === normalizePositiveModulo(target.rx) &&
    normalizePositiveModulo(angle.ry) === normalizePositiveModulo(target.ry)
  );
}

/**
 * Returns 3x3 grid coordinates [row, col] (0..2) for pips on faces 1..6.
 */
export function getDiePipPositions(value?: number | null): ReadonlyArray<readonly [number, number]> {
  const face = normalizeDieValue(value);
  switch (face) {
    case 1:
      return [[1, 1]];
    case 2:
      return [
        [0, 2],
        [2, 0]
      ];
    case 3:
      return [
        [0, 2],
        [1, 1],
        [2, 0]
      ];
    case 4:
      return [
        [0, 0],
        [0, 2],
        [2, 0],
        [2, 2]
      ];
    case 5:
      return [
        [0, 0],
        [0, 2],
        [1, 1],
        [2, 0],
        [2, 2]
      ];
    case 6:
      return [
        [0, 0],
        [0, 2],
        [1, 0],
        [1, 2],
        [2, 0],
        [2, 2]
      ];
  }
}

/**
 * Classifies the latest match log entry into a visual highlight state for the 3D die.
 */
export function getDieOutcomeVisual(
  latestLog?: string | null,
  rolling = false,
  hasRolled = false
): DieOutcomeVisual {
  if (rolling) return { tone: 'rolling', accentLabel: null };
  if (!hasRolled || !latestLog) return { tone: 'idle', accentLabel: null };

  const text = latestLog.toLowerCase();
  if (text.includes('¡gol') || text.includes('gol de')) {
    return { tone: 'goal', accentLabel: '¡GOL!' };
  }
  if (text.includes('a portería') || text.includes('va a portería')) {
    return { tone: 'target', accentLabel: '¡A PORTERÍA!' };
  }
  if (text.includes('paradón') || text.includes('detuvo') || text.includes('evitarlo')) {
    return { tone: 'save', accentLabel: 'PARADÓN' };
  }
  if (text.includes('falla') || text.includes('falló') || text.includes('no logró')) {
    return { tone: 'miss', accentLabel: 'FUERA' };
  }
  return { tone: 'idle', accentLabel: null };
}
