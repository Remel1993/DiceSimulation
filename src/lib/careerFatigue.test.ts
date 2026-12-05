import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FATIGUE_ARROW_ICONS,
  FATIGUE_BASE_WEEKLY_RECOVERY,
  FATIGUE_DEFAULT,
  FATIGUE_EXTREME_THRESHOLD,
  FATIGUE_REST_RECOVERY,
  applyRestRecovery,
  computePostMatchFatigueUpdate,
  computeTrainingFatigueDelta,
  getExtremeFatigueInjuryChance,
  getFatigueArrow,
  getFatigueStatus,
  recoverFatigueForIdleWeeks,
  resetFatigueForNewSeason,
  resolveCareerFatigueMatchModifiers,
  resolvePostMatchExtremeFatiguePunishment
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
  const fromZero = computePostMatchFatigueUpdate({
    currentFatigue: 0,
    competitionType: 'league'
  });
  assert.equal(fromZero.delta, 10);
  assert.equal(fromZero.nextFatigue, 10);

  const leagueNormal = computePostMatchFatigueUpdate({
    currentFatigue: 20,
    competitionType: 'league'
  });
  assert.equal(leagueNormal.delta, 10 - FATIGUE_BASE_WEEKLY_RECOVERY); // 10 - 4 = +6
  assert.equal(leagueNormal.nextFatigue, 26);

  const cupCongested = computePostMatchFatigueUpdate({
    currentFatigue: 45,
    competitionType: 'champions',
    isKnockout: true,
    isCongestedWeek: true,
    wentToPenalties: true
  });
  assert.equal(cupCongested.delta, 24); // 13 + 3 + 8 (sin recup. base en semana doble)
  assert.equal(cupCongested.nextFatigue, 69);

  const withRotationAndEuphoria = computePostMatchFatigueUpdate({
    currentFatigue: 69,
    competitionType: 'league',
    rotationApplied: true,
    moraleRecoveryBonus: 3
  });
  assert.equal(withRotationAndEuphoria.delta, -19); // 10 - 4 (base) - 22 - 3
  assert.equal(withRotationAndEuphoria.nextFatigue, 50);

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

test('getFatigueArrow maps all 9 fatigue levels inverted from fresh to exhausted', () => {
  assert.equal(getFatigueArrow(undefined).level, 'superb');
  assert.equal(getFatigueArrow(0).level, 'superb');
  assert.equal(getFatigueArrow(20).level, 'very_good');
  assert.equal(getFatigueArrow(30).level, 'good');
  assert.equal(getFatigueArrow(42).level, 'fairly_good');
  assert.equal(getFatigueArrow(60).level, 'okay');
  assert.equal(getFatigueArrow(70).level, 'fairly_poor');
  assert.equal(getFatigueArrow(80).level, 'poor');
  assert.equal(getFatigueArrow(88).level, 'very_poor');
  assert.equal(getFatigueArrow(96).level, 'abysmal');
  for (const [level, meta] of Object.entries(FATIGUE_ARROW_ICONS)) {
    assert.equal(meta.src, `/assets/fatigue/${level}.png`);
  }
});

test('resolvePostMatchExtremeFatiguePunishment triggers overload injury & morale penalty at >=90% without rotation', () => {
  assert.equal(FATIGUE_EXTREME_THRESHOLD, 90);
  assert.equal(getExtremeFatigueInjuryChance(89), 0);
  assert.equal(getExtremeFatigueInjuryChance(90), 0.4);
  assert.equal(getExtremeFatigueInjuryChance(96), 0.65);
  assert.equal(getExtremeFatigueInjuryChance(100), 0.85);

  const safeRotated = resolvePostMatchExtremeFatiguePunishment({
    preMatchFatigue: 100,
    rotationApplied: true,
    rollFn: () => 0
  });
  assert.equal(safeRotated.triggered, false);
  assert.equal(safeRotated.injury, null);
  assert.equal(safeRotated.moralePenalty, 0);

  const punished = resolvePostMatchExtremeFatiguePunishment({
    preMatchFatigue: 100,
    rotationApplied: false,
    medicalImmunityWeeks: 0,
    rollFn: () => 0.1,
    attrRollFn: () => 0.99
  });
  assert.equal(punished.triggered, true);
  assert.equal(punished.moralePenalty, 3);
  assert.equal(punished.injury?.attr, 'def');
  assert.equal(punished.injury?.scope, 'next');
  assert.equal(punished.injury?.fromExtremeFatigue, true);

  const immune = resolvePostMatchExtremeFatiguePunishment({
    preMatchFatigue: 100,
    rotationApplied: false,
    medicalImmunityWeeks: 2,
    rollFn: () => 0.01
  });
  assert.equal(immune.triggered, true);
  assert.equal(immune.injury, null);
  assert.equal(immune.moralePenalty, 3);
});
