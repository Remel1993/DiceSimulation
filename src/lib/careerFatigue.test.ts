import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FATIGUE_DEFAULT,
  FATIGUE_REST_RECOVERY,
  applyRestRecovery,
  computePostMatchFatigueUpdate,
  computeTrainingFatigueDelta,
  getFatigueStatus,
  recoverFatigueForIdleWeeks,
  resetFatigueForNewSeason,
  resolveCareerFatigueMatchModifiers
} from './careerFatigue';

test('getFatigueStatus classifies all 4 tiers and defaults legacy saves to 0 Fresco', () => {
  const def = getFatigueStatus(undefined);
  assert.equal(def.score, FATIGUE_DEFAULT);
  assert.equal(def.tier, 'fresh');
  assert.equal(def.blocksUltimoAliento, false);
  assert.equal(def.hasCriticalPenalty, false);

  assert.equal(getFatigueStatus(35).tier, 'fresh');
  assert.equal(getFatigueStatus(36).tier, 'normal');
  assert.equal(getFatigueStatus(65).tier, 'normal');

  const loaded = getFatigueStatus(66);
  assert.equal(loaded.tier, 'loaded');
  assert.equal(loaded.blocksUltimoAliento, true);
  assert.equal(loaded.hasCriticalPenalty, false);

  const critical = getFatigueStatus(85);
  assert.equal(critical.tier, 'critical');
  assert.equal(critical.blocksUltimoAliento, true);
  assert.equal(critical.hasCriticalPenalty, true);
});

test('resolveCareerFatigueMatchModifiers applies -1 DEF at critical fatigue and -1 ATT on rotation', () => {
  const criticalMods = resolveCareerFatigueMatchModifiers({
    fatigue: 88,
    rotationActive: true,
    effectiveDist: { att: 4, opp: 4, def: 4 }
  });
  assert.equal(criticalMods.blocksUltimoAliento, true);
  assert.equal(criticalMods.fatiguePenaltyAttr, 'def');
  assert.equal(criticalMods.fatiguePenaltyAmount, 1);
  assert.equal(criticalMods.rotationApplied, true);
  assert.equal(criticalMods.rotationPenaltyAttr, 'att');
  assert.equal(criticalMods.rotationPenaltyAmount, 1);

  const fallbackOppMods = resolveCareerFatigueMatchModifiers({
    fatigue: 90,
    rotationActive: true,
    effectiveDist: { att: 1, opp: 3, def: 1 }
  });
  assert.equal(fallbackOppMods.fatiguePenaltyAttr, 'opp');
  assert.equal(fallbackOppMods.rotationPenaltyAttr, 'opp');
});

test('post-match fatigue spikes on congested double weeks and drops cleanly with rotation or rest', () => {
  const leagueNormal = computePostMatchFatigueUpdate({
    currentFatigue: 20,
    competitionType: 'league'
  });
  assert.equal(leagueNormal.delta, 10);
  assert.equal(leagueNormal.nextFatigue, 30);

  const cupCongested = computePostMatchFatigueUpdate({
    currentFatigue: 45,
    competitionType: 'champions',
    isKnockout: true,
    isCongestedWeek: true,
    wentToPenalties: true
  });
  assert.equal(cupCongested.delta, 24); // 13 + 3 + 8
  assert.equal(cupCongested.nextFatigue, 69);

  const withRotationAndEuphoria = computePostMatchFatigueUpdate({
    currentFatigue: 69,
    competitionType: 'league',
    rotationApplied: true,
    moraleRecoveryBonus: 3
  });
  assert.equal(withRotationAndEuphoria.delta, -15); // 10 - 22 - 3
  assert.equal(withRotationAndEuphoria.nextFatigue, 54);

  const rested = applyRestRecovery(75);
  assert.equal(rested.delta, -FATIGUE_REST_RECOVERY);
  assert.equal(rested.nextFatigue, 50);

  const idle = recoverFatigueForIdleWeeks(60, 2);
  assert.equal(idle.nextFatigue, 10);

  assert.equal(computeTrainingFatigueDelta({ die: 1 }).delta, 7);
  assert.equal(computeTrainingFatigueDelta({ die: 4 }).delta, 4);
  assert.equal(computeTrainingFatigueDelta({ die: 6, injuryOccurred: true }).delta, 8);
  assert.equal(resetFatigueForNewSeason(), 0);
});
