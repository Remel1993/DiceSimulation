import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MORALE_DEFAULT,
  MORALE_TALK_COOLDOWN_MATCHES,
  MORALE_TALK_PE_COST,
  applyLockerRoomTalk,
  computePostMatchMoraleUpdate,
  extractRecentStreakFromSeasonLog,
  getMoraleArrow,
  getMoraleStatus,
  MORALE_ARROW_ICONS,
  resetMoraleForNewSeason,
  resolveCareerMoraleMatchModifiers,
  simMatchGoalsWithMorale,
  getLockerRoomTalkBoost,
  getUltimoAlientoCooldown
} from './careerMorale';

test('getMoraleStatus classifies all 5 tiers, sustained euphoria >=90, and defaults legacy saves to 60 Estable', () => {
  const def = getMoraleStatus(undefined);
  assert.equal(def.score, MORALE_DEFAULT);
  assert.equal(def.tier, 'stable');
  assert.equal(def.hasUltimoAliento, false);

  assert.equal(getMoraleStatus(85).tier, 'euphoric');
  assert.equal(getMoraleStatus(85).hasUltimoAliento, true);
  assert.equal(getMoraleStatus(85).euphoricSustainedBonus, false);
  assert.equal(getMoraleStatus(92).euphoricSustainedBonus, true);
  assert.equal(getMoraleStatus(70).tier, 'high');
  assert.equal(getMoraleStatus(50).tier, 'stable');
  assert.equal(getMoraleStatus(28).tier, 'tense');
  assert.equal(getMoraleStatus(12).tier, 'crisis');
  assert.equal(getMoraleStatus(12).isCrisis, true);
});

test('Castigo B protects small-club DEF in crisis while applying derby/direct-rival pressure and -1 DEF to strong clubs', () => {
  const smallClubCrisis = resolveCareerMoraleMatchModifiers({
    morale: 10,
    tier: 1,
    baseDist: { att: 2, opp: 3, def: 2 },
    isDerby: false,
    isDirectRival: false
  });
  assert.equal(smallClubCrisis.crisisDefPenalty, 0);
  assert.equal(smallClubCrisis.crisisDirectMatchOppPenalty, 0);
  assert.equal(smallClubCrisis.crisisFatigueWear, 4);
  assert.equal(smallClubCrisis.protectedFromStatPenalty, true);
  assert.equal(smallClubCrisis.boardLossPenalty, 5);

  const smallClubDerbyCrisis = resolveCareerMoraleMatchModifiers({
    morale: 10,
    tier: 1,
    baseDist: { att: 2, opp: 3, def: 2 },
    isDerby: true
  });
  assert.equal(smallClubDerbyCrisis.crisisDefPenalty, 0);
  assert.equal(smallClubDerbyCrisis.crisisDirectMatchOppPenalty, 1);

  const bigClubCrisis = resolveCareerMoraleMatchModifiers({
    morale: 10,
    tier: 4,
    baseDist: { att: 5, opp: 5, def: 4 }
  });
  assert.equal(bigClubCrisis.crisisDefPenalty, 1);
  assert.equal(bigClubCrisis.crisisDirectMatchOppPenalty, 0);
  assert.equal(bigClubCrisis.protectedFromStatPenalty, false);

  const sustainedEuphoria = resolveCareerMoraleMatchModifiers({
    morale: 92,
    tier: 4,
    baseDist: { att: 5, opp: 5, def: 4 }
  });
  assert.equal(sustainedEuphoria.rerollAvailable, true);
  assert.equal(sustainedEuphoria.euphoricSustainedBonus, true);
  assert.equal(sustainedEuphoria.fatigueRecoveryBonus, 3);
  assert.equal(sustainedEuphoria.boardWinBonus, 4);

  const fatigueBlocked = resolveCareerMoraleMatchModifiers({
    morale: 92,
    tier: 4,
    baseDist: { att: 5, opp: 5, def: 4 },
    fatigueBlockedUltimoAliento: true
  });
  assert.equal(fatigueBlocked.rerollAvailable, false);
  assert.equal(fatigueBlocked.blockedByFatigue, true);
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

test('applyLockerRoomTalk is free (0 PE), supports 3 tones with pending promises, and enforces cooldown 4', () => {
  assert.equal(MORALE_TALK_PE_COST, 0);
  assert.equal(MORALE_TALK_COOLDOWN_MATCHES, 4);

  const motivateFree = applyLockerRoomTalk({ currentMorale: 15, cooldown: 0, currentPE: 0, tone: 'motivate' });
  assert.equal(motivateFree.applied, true);
  assert.equal(motivateFree.peCost, 0);
  assert.equal(motivateFree.nextPE, 0);
  assert.equal(motivateFree.nextMorale, 29);
  assert.equal(motivateFree.nextCooldown, 4);
  assert.equal(motivateFree.pendingTalk?.tone, 'motivate');

  const blocked = applyLockerRoomTalk({
    currentMorale: motivateFree.nextMorale,
    cooldown: motivateFree.nextCooldown,
    currentPE: 5,
    tone: 'demand'
  });
  assert.equal(blocked.applied, false);
  assert.equal(blocked.nextMorale, 29);

  const demandTalk = applyLockerRoomTalk({ currentMorale: 50, cooldown: 0, tone: 'demand' });
  assert.equal(demandTalk.applied, true);
  assert.equal(demandTalk.delta, 4);
  assert.equal(demandTalk.pendingTalk?.winBonus, 9);

  const afterDemandWin = computePostMatchMoraleUpdate({
    currentMorale: demandTalk.nextMorale,
    tier: 4,
    result: 'W',
    isHome: true,
    myGf: 2,
    myGa: 1,
    myStrength: 14,
    rivalStrength: 13,
    pendingTalk: demandTalk.pendingTalk
  });
  assert.equal(afterDemandWin.talkBoardWinBonus, 2);
  assert.ok(afterDemandWin.delta >= 12);

  const calmTalk = applyLockerRoomTalk({ currentMorale: 55, cooldown: 0, tone: 'calm' });
  assert.equal(calmTalk.applied, true);
  assert.equal(calmTalk.pendingTalk?.lossDamageMultiplier, 0.5);

  const afterCalmLoss = computePostMatchMoraleUpdate({
    currentMorale: calmTalk.nextMorale,
    tier: 4,
    result: 'L',
    isHome: false,
    myGf: 0,
    myGa: 2,
    myStrength: 14,
    rivalStrength: 14,
    pendingTalk: calmTalk.pendingTalk
  });
  // Base loss is -8, cushioned by 0.5 -> -4
  assert.equal(afterCalmLoss.delta, -4);
});

test('derbies, knockout ties, and streaks modify post-match morale cleanly', () => {
  const streakInfo = extractRecentStreakFromSeasonLog([
    { result: 'W' },
    { result: 'W' },
    { result: 'W' },
    { result: 'L' }
  ]);
  assert.deepEqual(streakInfo, { streakWinsBefore: 3, streakLossesBefore: 0 });

  const baseLeagueWin = computePostMatchMoraleUpdate({
    currentMorale: 55,
    tier: 4,
    result: 'W',
    isHome: true,
    myGf: 2,
    myGa: 1,
    myStrength: 14,
    rivalStrength: 13
  });
  const derbyKnockoutStreakWin = computePostMatchMoraleUpdate({
    currentMorale: 55,
    tier: 4,
    result: 'W',
    isHome: true,
    myGf: 2,
    myGa: 1,
    myStrength: 14,
    rivalStrength: 13,
    isDerby: true,
    isKnockout: true,
    streakWinsBefore: 3
  });
  assert.equal(derbyKnockoutStreakWin.delta - baseLeagueWin.delta, 7); // +3 derby +2 ko +2 streak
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

  const seqGkRescue = [2, 2, 6];
  let idx2 = 0;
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

test('getLockerRoomTalkBoost tapers at high morale across tones', () => {
  assert.equal(getLockerRoomTalkBoost(25, 'motivate'), 14);
  assert.equal(getLockerRoomTalkBoost(55, 'motivate'), 10);
  assert.equal(getLockerRoomTalkBoost(72, 'motivate'), 6);
  assert.equal(getLockerRoomTalkBoost(72, 'demand'), 2);
  assert.equal(getLockerRoomTalkBoost(72, 'calm'), 4);
});
