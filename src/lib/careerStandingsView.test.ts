import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatGoalDiff,
  computeClubTableStats,
  getLeagueZoneMeta,
  getLeagueZoneLegend,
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

test('getLeagueZoneMeta classifies 1st and 2nd division zones accurately', () => {
  assert.equal(getLeagueZoneMeta(1, 20, false).zone, 'ucl');
  assert.equal(getLeagueZoneMeta(4, 20, false).zone, 'ucl');
  assert.equal(getLeagueZoneMeta(5, 20, false).zone, 'uel');
  assert.equal(getLeagueZoneMeta(6, 20, false).zone, 'uel');
  assert.equal(getLeagueZoneMeta(10, 20, false).zone, 'mid');
  assert.equal(getLeagueZoneMeta(18, 20, false).zone, 'relegation');
  assert.equal(getLeagueZoneMeta(20, 20, false).zone, 'relegation');
  assert.equal(getLeagueZoneMeta(16, 18, false).zone, 'relegation');

  assert.equal(getLeagueZoneMeta(1, 20, true).zone, 'promotion');
  assert.equal(getLeagueZoneMeta(3, 20, true).zone, 'promotion');
  assert.equal(getLeagueZoneMeta(4, 20, true).zone, 'mid');
});

test('getLeagueZoneLegend computes dynamic relegation cutoff for 18- and 20-team leagues', () => {
  const leg20 = getLeagueZoneLegend(20, false);
  assert.equal(leg20.length, 3);
  assert.equal(leg20[2].range, '18º–20º');

  const leg18 = getLeagueZoneLegend(18, false);
  assert.equal(leg18[2].range, '16º–18º');

  const legDiv2 = getLeagueZoneLegend(20, true);
  assert.equal(legDiv2.length, 1);
  assert.equal(legDiv2[0].range, '1º–3º');
});
