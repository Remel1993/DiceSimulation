import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCareerClubXray } from './careerXray';
import { getFatigueStatus, resolveCareerFatigueMatchModifiers } from './careerFatigue';
import { getMoraleStatus, resolveCareerMoraleMatchModifiers } from './careerMorale';

test('buildCareerClubXray summarizes squad strength vs division, splits, recent form, and critical extreme fatigue alert', () => {
  const base = { att: 2, opp: 2, def: 1 };
  const effective = { att: 2, opp: 1, def: 1 };
  const moraleStatus = getMoraleStatus(67);
  const moraleMods = resolveCareerMoraleMatchModifiers({ morale: 67, tier: 1, baseDist: base });
  const fatigueStatus = getFatigueStatus(100);
  const fatigueMods = resolveCareerFatigueMatchModifiers({ fatigue: 100, rotationActive: false, effectiveDist: base });

  const report = buildCareerClubXray({
    teamId: 'alg',
    base,
    effective,
    pe: 11,
    standings: [
      { id: 'alg', att: 2, opp: 2, def: 1 },
      { id: 'top', att: 4, opp: 3, def: 2 },
      { id: 'mid', att: 3, opp: 2, def: 2 }
    ],
    seasonLog: [
      { matchday: 5, rival: 'Unionistas', result: 'D', gf: 0, ga: 0, isHome: true },
      { matchday: 4, rival: 'Real Murcia', result: 'W', gf: 2, ga: 1, isHome: false },
      { matchday: 3, rival: 'Ibiza', result: 'W', gf: 1, ga: 0, isHome: true }
    ],
    moraleStatus,
    moraleMods,
    fatigueStatus,
    fatigueMods,
    boardConfidenceScore: 76
  });

  assert.equal(report.ownStrength, 5);
  assert.equal(report.effectiveStrength, 4);
  assert.equal(report.strengthRank, 3);
  assert.equal(report.leagueTopStrength, 9);
  assert.equal(report.recentMatches.length, 3);
  assert.equal(report.recentMatches[0].matchday, 3);
  assert.equal(report.homeSplit.played, 2);
  assert.equal(report.homeSplit.pts, 4);
  assert.equal(report.awaySplit.played, 1);
  assert.equal(report.awaySplit.pts, 3);
  assert.equal(report.diagnosticTone, 'critical');
  assert.ok(report.diagnosticHeadline.includes('100%'));
  assert.equal(report.cheapestUpgrade?.key, 'def');
  assert.equal(report.cheapestUpgrade?.cost, 15);
  assert.equal(report.cheapestUpgrade?.canAfford, false);
  assert.equal(report.cheapestUpgrade?.missingPe, 4);

  const healthyReport = buildCareerClubXray({
    teamId: 'alg',
    base,
    effective: base,
    pe: 20,
    standings: [
      { id: 'alg', att: 2, opp: 2, def: 1 },
      { id: 'mid', att: 3, opp: 2, def: 2 }
    ],
    seasonLog: [],
    moraleStatus,
    moraleMods,
    fatigueStatus: getFatigueStatus(25),
    fatigueMods: resolveCareerFatigueMatchModifiers({ fatigue: 25, rotationActive: false, effectiveDist: base }),
    boardConfidenceScore: 80
  });

  assert.equal(healthyReport.cheapestUpgrade?.canAfford, true);
  assert.equal(healthyReport.cheapestUpgrade?.missingPe, 0);
  assert.equal(healthyReport.diagnosticTone, 'optimal');
});
