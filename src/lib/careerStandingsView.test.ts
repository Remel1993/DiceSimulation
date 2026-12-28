import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatGoalDiff,
  computeClubTableStats,
  getLeagueZoneMeta,
  getLeagueZoneLegend,
  computeStandingsPositionDeltas,
} from './careerStandingsView.ts';

test('formatGoalDiff formats positive, zero, and negative differences with explicit signs', () => {
  assert.equal(formatGoalDiff(25, 10), '+15');
  assert.equal(formatGoalDiff(12, 12), '0');
  assert.equal(formatGoalDiff(8, 17), '-9');
});

test('computeClubTableStats computes PPG and win rate cleanly including 0 matches played', () => {
  const zeroStats = computeClubTableStats({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
  assert.equal(zeroStats.ppg, '0.00');
  assert.equal(zeroStats.winRate, 0);
  assert.equal(zeroStats.gdText, '0');

  const playedStats = computeClubTableStats({ p: 10, w: 7, d: 2, l: 1, gf: 21, ga: 8, pts: 23 });
  assert.equal(playedStats.ppg, '2.30');
  assert.equal(playedStats.winRate, 70);
  assert.equal(playedStats.gd, 13);
  assert.equal(playedStats.gdText, '+13');
});

test('getLeagueZoneMeta classifies 1st, 2nd, and 3rd division zones accurately', () => {
  // Default fallback (no compId): 1–4 UCL, 5–8 UEL, 9–12 UECL
  assert.equal(getLeagueZoneMeta(1, 20, false).zone, 'ucl');
  assert.equal(getLeagueZoneMeta(4, 20, false).zone, 'ucl');
  assert.equal(getLeagueZoneMeta(5, 20, false).zone, 'uel');
  assert.equal(getLeagueZoneMeta(8, 20, false).zone, 'uel');
  assert.equal(getLeagueZoneMeta(9, 20, false).zone, 'uecl');
  assert.equal(getLeagueZoneMeta(12, 20, false).zone, 'uecl');
  assert.equal(getLeagueZoneMeta(13, 20, false).zone, 'mid');
  assert.equal(getLeagueZoneMeta(18, 20, false).zone, 'relegation');
  assert.equal(getLeagueZoneMeta(20, 20, false).zone, 'relegation');
  assert.equal(getLeagueZoneMeta(16, 18, false).zone, 'relegation');

  // L1 (España): 1–5 UCL, 6–10 UEL, 11–15 UECL
  assert.equal(getLeagueZoneMeta(5, 20, false, 'L1').zone, 'ucl');
  assert.equal(getLeagueZoneMeta(6, 20, false, 'L1').zone, 'uel');
  assert.equal(getLeagueZoneMeta(10, 20, false, 'L1').zone, 'uel');
  assert.equal(getLeagueZoneMeta(11, 20, false, 'L1').zone, 'uecl');
  assert.equal(getLeagueZoneMeta(15, 20, false, 'L1').zone, 'uecl');
  assert.equal(getLeagueZoneMeta(16, 20, false, 'L1').zone, 'mid');

  // L5 (Holanda): 1–3 UCL, 4–6 UEL, 7–10 UECL
  assert.equal(getLeagueZoneMeta(3, 18, false, 'L5').zone, 'ucl');
  assert.equal(getLeagueZoneMeta(4, 18, false, 'L5').zone, 'uel');
  assert.equal(getLeagueZoneMeta(6, 18, false, 'L5').zone, 'uel');
  assert.equal(getLeagueZoneMeta(7, 18, false, 'L5').zone, 'uecl');
  assert.equal(getLeagueZoneMeta(10, 18, false, 'L5').zone, 'uecl');
  assert.equal(getLeagueZoneMeta(11, 18, false, 'L5').zone, 'mid');

  assert.equal(getLeagueZoneMeta(1, 20, true).zone, 'promotion');
  assert.equal(getLeagueZoneMeta(3, 20, true).zone, 'promotion');
  assert.equal(getLeagueZoneMeta(4, 20, true).zone, 'mid');
  assert.equal(getLeagueZoneMeta(18, 20, 2).zone, 'relegation');
  assert.equal(getLeagueZoneMeta(16, 18, 2).zone, 'relegation');

  assert.equal(getLeagueZoneMeta(1, 20, 3).zone, 'promotion');
  assert.equal(getLeagueZoneMeta(3, 20, 3).zone, 'promotion');
  assert.equal(getLeagueZoneMeta(4, 20, 3).zone, 'mid');
  assert.equal(getLeagueZoneMeta(20, 20, 3).zone, 'mid');
});

test('getLeagueZoneLegend computes dynamic relegation cutoff and European quotas for 1st, 2nd, and 3rd division leagues', () => {
  const leg20 = getLeagueZoneLegend(20, false);
  assert.equal(leg20.length, 4);
  assert.equal(leg20[0].range, '1º–4º');
  assert.equal(leg20[1].range, '5º–8º');
  assert.equal(leg20[2].range, '9º–12º');
  assert.equal(leg20[3].range, '18º–20º');

  const legL1 = getLeagueZoneLegend(20, false, 'L1');
  assert.equal(legL1.length, 4);
  assert.equal(legL1[0].range, '1º–5º');
  assert.equal(legL1[1].range, '6º–10º');
  assert.equal(legL1[2].range, '11º–15º');
  assert.equal(legL1[3].range, '18º–20º');

  const leg18 = getLeagueZoneLegend(18, false, 'L5');
  assert.equal(leg18.length, 4);
  assert.equal(leg18[0].range, '1º–3º');
  assert.equal(leg18[1].range, '4º–6º');
  assert.equal(leg18[2].range, '7º–10º');
  assert.equal(leg18[3].range, '16º–18º');

  const legDiv2 = getLeagueZoneLegend(20, true);
  assert.equal(legDiv2.length, 2);
  assert.equal(legDiv2[0].range, '1º–3º');
  assert.equal(legDiv2[1].range, '18º–20º');

  const legDiv2_18 = getLeagueZoneLegend(18, 2);
  assert.equal(legDiv2_18.length, 2);
  assert.equal(legDiv2_18[1].range, '16º–18º');

  const legDiv3 = getLeagueZoneLegend(20, 3);
  assert.equal(legDiv3.length, 1);
  assert.equal(legDiv3[0].range, '1º–3º');
});

test('computeStandingsPositionDeltas detects teams moving up, down, and staying static', () => {
  const rows = [
    { id: 1, name: 'Alpha', p: 2, w: 2, d: 0, l: 0, gf: 5, ga: 1, pts: 6 },
    { id: 2, name: 'Beta', p: 2, w: 1, d: 1, l: 0, gf: 3, ga: 1, pts: 4 },
    { id: 3, name: 'Gamma', p: 2, w: 1, d: 0, l: 1, gf: 2, ga: 2, pts: 3 },
    { id: 4, name: 'Delta', p: 2, w: 0, d: 1, l: 1, gf: 1, ga: 3, pts: 1 },
  ];

  // Jornada 1 (only 1 history entry) -> neutral empty map
  assert.deepEqual(
    computeStandingsPositionDeltas(rows, [{ day: 1, results: [{ hId: 1, aId: 4, sh: 2, sa: 0 }] }]),
    {}
  );

  // Jornada 2: Alpha beat Gamma (3-0), Beta beat Delta (2-0)
  // Previous table after Jornada 1: Alpha 3(+1), Gamma 3(+3 -> 1st!), Beta 1(0), Delta 1(-2)
  // After Jornada 2: Alpha 1st (was 2nd -> UP +1), Beta 2nd (was 3rd -> UP +1), Gamma 3rd (was 1st -> DOWN -2), Delta 4th (was 4th -> SAME 0)
  const history = [
    {
      day: 2,
      results: [
        { hId: 1, aId: 3, sh: 3, sa: 0 },
        { hId: 2, aId: 4, sh: 2, sa: 0 },
      ],
    },
    {
      day: 1,
      results: [
        { hId: 3, aId: 4, sh: 2, sa: 0 },
        { hId: 1, aId: 2, sh: 1, sa: 1 },
      ],
    },
  ];
  const deltas = computeStandingsPositionDeltas(rows, history);
  assert.deepEqual(deltas['1'], { direction: 'up', delta: 1 });
  assert.deepEqual(deltas['2'], { direction: 'up', delta: 1 });
  assert.deepEqual(deltas['3'], { direction: 'down', delta: -2 });
  assert.deepEqual(deltas['4'], { direction: 'same', delta: 0 });
});
