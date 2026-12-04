import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MORALE_DEFAULT,
  MORALE_TALK_COOLDOWN_MATCHES,
  MORALE_TALK_PE_COST,
  applyLockerRoomTalk,
  computePostMatchMoraleUpdate,
  getMoraleArrow,
  getMoraleStatus,
  MORALE_ARROW_ICONS,
  resetMoraleForNewSeason,
  resolveCareerMoraleMatchModifiers,
  simMatchGoalsWithMorale,
  getLockerRoomTalkBoost,
  getUltimoAlientoCooldown
} from './careerMorale';

test('getMoraleStatus classifies all 5 tiers and defaults legacy saves to 60 Estable', () => {
  const def = getMoraleStatus(undefined);
  assert.equal(def.score, MORALE_DEFAULT);
  assert.equal(def.tier, 'stable');
  assert.equal(def.hasUltimoAliento, false);

  assert.equal(getMoraleStatus(85).tier, 'euphoric');
  assert.equal(getMoraleStatus(85).hasUltimoAliento, true);
  assert.equal(getMoraleStatus(70).tier, 'high');
  assert.equal(getMoraleStatus(50).tier, 'stable');
  assert.equal(getMoraleStatus(28).tier, 'tense');
  assert.equal(getMoraleStatus(12).tier, 'crisis');
  assert.equal(getMoraleStatus(12).isCrisis, true);
});

test('Castigo B protects small clubs in crisis while applying -1 DEF to strong/1st-div clubs', () => {
  const smallClubCrisis = resolveCareerMoraleMatchModifiers({
    morale: 10,
    tier: 1,
    baseDist: { att: 2, opp: 3, def: 2 } // total 7
  });
  assert.equal(smallClubCrisis.crisisDefPenalty, 0);
  assert.equal(smallClubCrisis.protectedFromStatPenalty, true);
  assert.equal(smallClubCrisis.boardLossPenalty, 3);

  const bigClubCrisis = resolveCareerMoraleMatchModifiers({
    morale: 10,
    tier: 4,
    baseDist: { att: 5, opp: 5, def: 4 } // total 14
  });
  assert.equal(bigClubCrisis.crisisDefPenalty, 1);
  assert.equal(bigClubCrisis.protectedFromStatPenalty, false);

  const euphoricModifiers = resolveCareerMoraleMatchModifiers({
    morale: 84,
    tier: 4,
    baseDist: { att: 5, opp: 5, def: 4 }
  });
  assert.equal(euphoricModifiers.rerollAvailable, true);
  assert.equal(euphoricModifiers.crisisDefPenalty, 0);
});

test('post-match morale rewards small-club away draws and punishes big-club home slips', () => {
  const smallAwayDraw = computePostMatchMoraleUpdate({
    currentMorale: 50,
    tier: 1,
    result: 'D',
    isHome: false,
    myGf: 1,
    myGa: 1,
    myStrength: 7,
    rivalStrength: 10
  });
  assert.equal(smallAwayDraw.delta > 0, true);

  const bigHomeDraw = computePostMatchMoraleUpdate({
    currentMorale: 70,
    tier: 4,
    result: 'D',
    isHome: true,
    myGf: 0,
    myGa: 0,
    myStrength: 14,
    rivalStrength: 11
  });
  assert.equal(bigHomeDraw.delta < 0, true);
});

test('applyLockerRoomTalk costs 1 P/E, boosts morale, and enforces cooldown/guards', () => {
  assert.equal(MORALE_TALK_PE_COST, 1);

  const noPe = applyLockerRoomTalk({ currentMorale: 50, cooldown: 0, currentPE: 0 });
  assert.equal(noPe.applied, false);
  assert.equal(noPe.peCost, 0);
  assert.equal(noPe.nextPE, 0);
  assert.equal(noPe.nextMorale, 50);

  const missingPe = applyLockerRoomTalk({ currentMorale: 50, cooldown: 0 });
  assert.equal(missingPe.applied, false);
  assert.equal(missingPe.peCost, 0);
  assert.equal(missingPe.nextPE, 0);

  const first = applyLockerRoomTalk({ currentMorale: 15, cooldown: 0, currentPE: 3 });
  assert.equal(first.applied, true);
  assert.equal(first.peCost, 1);
  assert.equal(first.nextPE, 2);
  assert.equal(first.nextMorale, 29);
  assert.equal(first.nextCooldown, MORALE_TALK_COOLDOWN_MATCHES);

  const blocked = applyLockerRoomTalk({
    currentMorale: first.nextMorale,
    cooldown: first.nextCooldown,
    currentPE: first.nextPE
  });
  assert.equal(blocked.applied, false);
  assert.equal(blocked.peCost, 0);
  assert.equal(blocked.nextPE, 2);
  assert.equal(blocked.nextMorale, 29);

  const maxed = applyLockerRoomTalk({ currentMorale: 100, cooldown: 0, currentPE: 5 });
  assert.equal(maxed.applied, false);
  assert.equal(maxed.peCost, 0);
  assert.equal(maxed.nextPE, 5);
  assert.equal(maxed.nextMorale, 100);
});

test('resetMoraleForNewSeason pulls extremes back toward neutral', () => {
  assert.equal(resetMoraleForNewSeason(100) <= 72, true);
  assert.equal(resetMoraleForNewSeason(0) >= 48, true);
  assert.equal(resetMoraleForNewSeason(60), 60);
});

test('simMatchGoalsWithMorale executes cleanly and triggers at most 1 reroll when available', () => {
  for (let i = 0; i < 20; i++) {
    const res = simMatchGoalsWithMorale({
      oppH: 4,
      attH: 3,
      defA: 3,
      oppA: 4,
      attA: 3,
      defH: 3,
      userSide: 'H',
      rerollAvailable: true
    });
    assert.ok(res.sh >= 0 && res.sh <= 4);
    assert.ok(res.sa >= 0 && res.sa <= 4);
  }
});

test('simMatchGoalsWithMorale rescues failed attack die and failed GK die in simulation', () => {
  // Case 1: Attack fails (roll 6 > att 3), rescue rerolls attack (2 <= 3), GK roll (5 > def 3) scores!
  const seqAttackRescue = [6, 2, 5];
  let idx1 = 0;
  const res1 = simMatchGoalsWithMorale({
    oppH: 1,
    attH: 3,
    defA: 3,
    oppA: 0,
    attA: 3,
    defH: 3,
    userSide: 'H',
    rerollAvailable: true,
    rollFn: () => seqAttackRescue[idx1++] ?? 6
  });
  assert.equal(res1.moraleRerollUsed, true);
  assert.equal(res1.moraleRerollSavedGoal, true);
  assert.equal(res1.sh, 1);

  // Case 2: Attack succeeds (2 <= att 3), GK saves (2 <= def 3), rescue rerolls ONLY GK die (6 > def 3) -> Goal!
  const seqGkRescue = [2, 2, 6];
  let idx2 = 0;
  const res2 = simMatchGoalsWithMorale({
    oppH: 1,
    attH: 3,
    defA: 3,
    oppA: 0,
    attA: 3,
    defH: 3,
    userSide: 'A',
    rerollAvailable: false,
    rollFn: () => 1
  });
  assert.equal(res2.moraleRerollUsed, false);

  const res2Active = simMatchGoalsWithMorale({
    oppH: 0,
    attH: 3,
    defA: 3,
    oppA: 1,
    attA: 3,
    defH: 3,
    userSide: 'A',
    rerollAvailable: true,
    rollFn: () => seqGkRescue[idx2++] ?? 1
  });
  assert.equal(res2Active.moraleRerollUsed, true);
  assert.equal(res2Active.moraleRerollSavedGoal, true);
  assert.equal(res2Active.sa, 1);

  // Case 3: When rerollAvailable is false, never rolls rescue die
  const resNoReroll = simMatchGoalsWithMorale({
    oppH: 2,
    attH: 3,
    defA: 3,
    oppA: 0,
    attA: 3,
    defH: 3,
    userSide: 'H',
    rerollAvailable: false,
    rollFn: () => 6
  });
  assert.equal(resNoReroll.moraleRerollUsed, false);
  assert.equal(resNoReroll.moraleRerollSavedGoal, false);
  assert.equal(resNoReroll.sh, 0);
});

test('getMoraleArrow maps all 9 morale levels and defaults cleanly', () => {
  assert.equal(getMoraleArrow(undefined).level, 'okay');
  assert.equal(getMoraleArrow(5).level, 'abysmal');
  assert.equal(getMoraleArrow(10).level, 'very_poor');
  assert.equal(getMoraleArrow(25).level, 'poor');
  assert.equal(getMoraleArrow(35).level, 'fairly_poor');
  assert.equal(getMoraleArrow(60).level, 'okay');
  assert.equal(getMoraleArrow(65).level, 'fairly_good');
  assert.equal(getMoraleArrow(75).level, 'good');
  assert.equal(getMoraleArrow(85).level, 'very_good');
  assert.equal(getMoraleArrow(95).level, 'superb');
  for (const meta of Object.values(MORALE_ARROW_ICONS)) {
    assert.ok(meta.src.startsWith('/assets/aistudio/') && meta.src.endsWith('.png'));
  }
});

test('Ultimo Aliento cooldown blocks reroll, strong clubs gain restrained morale vs weak rivals, and usage applies morale wear', () => {
  assert.equal(getUltimoAlientoCooldown(4, 14), 4);
  assert.equal(getUltimoAlientoCooldown(1, 8), 3);

  const blockedByCooldown = resolveCareerMoraleMatchModifiers({
    morale: 95,
    tier: 4,
    baseDist: { att: 5, opp: 5, def: 4 },
    ultimoAlientoCooldown: 2
  });
  assert.equal(blockedByCooldown.rerollAvailable, false);
  assert.equal(blockedByCooldown.ultimoAlientoCooldown, 2);

  const readyAtZero = resolveCareerMoraleMatchModifiers({
    morale: 95,
    tier: 4,
    baseDist: { att: 5, opp: 5, def: 4 },
    ultimoAlientoCooldown: 0
  });
  assert.equal(readyAtZero.rerollAvailable, true);

  // Strong 14-strength club beating a weak 10-strength rival in league only gets a modest boost (+2/+3)
  const strongRout = computePostMatchMoraleUpdate({
    currentMorale: 70,
    tier: 4,
    result: 'W',
    isHome: true,
    myGf: 4,
    myGa: 0,
    myStrength: 14,
    rivalStrength: 10,
    competitionType: 'league'
  });
  assert.ok(strongRout.delta <= 3, `Expected restrained win boost <= 3 for 14-strength club, got ${strongRout.delta}`);

  // Using Ultimo Aliento applies -8 morale wear for strong clubs (-6 for small clubs)
  const withoutWear = computePostMatchMoraleUpdate({
    currentMorale: 85,
    tier: 4,
    result: 'W',
    isHome: true,
    myGf: 2,
    myGa: 1,
    myStrength: 14,
    rivalStrength: 13,
    competitionType: 'league',
    ultimoAlientoUsed: false
  });
  const withWear = computePostMatchMoraleUpdate({
    currentMorale: 85,
    tier: 4,
    result: 'W',
    isHome: true,
    myGf: 2,
    myGa: 1,
    myStrength: 14,
    rivalStrength: 13,
    competitionType: 'league',
    ultimoAlientoUsed: true
  });
  assert.equal(withoutWear.delta - withWear.delta, 8);
});

test('getLockerRoomTalkBoost tapers at high morale to prevent instant Ultimo Aliento farming', () => {
  assert.equal(getLockerRoomTalkBoost(25), 14);
  assert.equal(getLockerRoomTalkBoost(55), 10);
  assert.equal(getLockerRoomTalkBoost(72), 6);

  const highTalk = applyLockerRoomTalk({ currentMorale: 78, cooldown: 0, currentPE: 5 });
  assert.equal(highTalk.applied, true);
  assert.equal(highTalk.delta, 6);
  assert.equal(highTalk.nextMorale, 84);
});

