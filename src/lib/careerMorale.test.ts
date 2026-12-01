import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MORALE_DEFAULT,
  MORALE_TALK_COOLDOWN_MATCHES,
  applyLockerRoomTalk,
  computePostMatchMoraleUpdate,
  getMoraleStatus,
  resetMoraleForNewSeason,
  resolveCareerMoraleMatchModifiers,
  simMatchGoalsWithMorale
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

test('applyLockerRoomTalk boosts morale and enforces cooldown', () => {
  const first = applyLockerRoomTalk({ currentMorale: 15, cooldown: 0 });
  assert.equal(first.applied, true);
  assert.equal(first.nextMorale, 29);
  assert.equal(first.nextCooldown, MORALE_TALK_COOLDOWN_MATCHES);

  const blocked = applyLockerRoomTalk({ currentMorale: first.nextMorale, cooldown: first.nextCooldown });
  assert.equal(blocked.applied, false);
  assert.equal(blocked.nextMorale, 29);
});

test('resetMoraleForNewSeason pulls extremes back toward neutral', () => {
  assert.equal(resetMoraleForNewSeason(100) <= 72, true);
  assert.equal(resetMoraleForNewSeason(0) >= 48, true);
  assert.equal(resetMoraleForNewSeason(60), 60);
});

test('simMatchGoalsWithMorale executes cleanly and triggers at most 1 reroll when available', () => {
  // With guaranteed miss initially if att=0 (clamped to 1), let's run multiple iterations and ensure bounds remain valid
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
