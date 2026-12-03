import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasValidDistinctPenalties,
  resolveKnockoutMatchWinnerId,
  resolveCupFinalWinnerTeam,
  resolvePostSemisCupTransition,
  resolveCupKnockoutUserOverride
} from './cupResolution';
import { buildCupSeasonRecord } from './palmaresHelper';

test('hasValidDistinctPenalties rejects null, undefined, and equal penalty scores', () => {
  assert.equal(hasValidDistinctPenalties(null), false);
  assert.equal(hasValidDistinctPenalties({ penH: null, penA: null }), false);
  assert.equal(hasValidDistinctPenalties({ penH: undefined, penA: undefined }), false);
  assert.equal(hasValidDistinctPenalties({ penH: 0, penA: 0 }), false);
  assert.equal(hasValidDistinctPenalties({ penH: 4, penA: 4 }), false);
  assert.equal(hasValidDistinctPenalties({ penH: 5, penA: null }), false);
  assert.equal(hasValidDistinctPenalties({ penH: 5, penA: 4 }), true);
  assert.equal(hasValidDistinctPenalties({ penH: 3, penA: 5 }), true);
});

test('resolveKnockoutMatchWinnerId never defaults to away team when tied without valid distinct penalties', () => {
  assert.equal(resolveKnockoutMatchWinnerId({ hId: 1, aId: 2, sh: 1, sa: 1, penH: null, penA: null }, false), null);
  assert.equal(resolveKnockoutMatchWinnerId({ hId: 1, aId: 2, sh: 2, sa: 2, penH: 4, penA: 4 }, false), null);
  assert.equal(
    resolveKnockoutMatchWinnerId({ hId: 1, aId: 2, sh: 1, sa: 0, sh2: 0, sa2: 1, penH: null, penA: null }, true),
    null
  );
  assert.equal(
    resolveKnockoutMatchWinnerId({ hId: 1, aId: 2, sh: 1, sa: 0, sh2: 0, sa2: 1, penH: 5, penA: 3 }, true),
    1
  );
  assert.equal(
    resolveKnockoutMatchWinnerId({ hId: 1, aId: 2, sh: 1, sa: 0, sh2: 0, sa2: 1, penH: 2, penA: 4 }, true),
    2
  );
});

test('resolveCupFinalWinnerTeam returns null instead of away team when Final is tied without valid penalties', () => {
  const teams = [
    { id: 1, name: 'Argentina' },
    { id: 2, name: 'Francia' }
  ];
  assert.equal(
    resolveCupFinalWinnerTeam({ teams, bracket: { Final: [{ hId: 1, aId: 2, sh: 2, sa: 2, penH: null, penA: null }] } }),
    null
  );
  assert.equal(
    resolveCupFinalWinnerTeam({ teams, bracket: { Final: [{ hId: 1, aId: 2, sh: 2, sa: 2, penH: 3, penA: 3 }] } }),
    null
  );
  assert.equal(
    resolveCupFinalWinnerTeam({ teams, bracket: { Final: [{ hId: 1, aId: 2, sh: 3, sa: 3, penH: 4, penA: 2 }] } })?.id,
    1
  );
});

test('buildCupSeasonRecord returns null when Final is tied without valid penalties and no customWinner, and resolves runnerUp when customWinner is given', () => {
  const teams = [
    { id: 1, name: 'Brasil', gf: 10, ga: 3, w: 5, d: 1, l: 0, pts: 16 },
    { id: 2, name: 'Alemania', gf: 9, ga: 4, w: 4, d: 2, l: 0, pts: 14 }
  ];
  const compWithBrokenFinal = {
    teams,
    bracket: {
      Final: [{ hId: 1, aId: 2, sh: 1, sa: 1, penH: null, penA: null }]
    }
  };

  assert.equal(buildCupSeasonRecord(compWithBrokenFinal, 1), null);

  const recordWithCustomWinner = buildCupSeasonRecord(compWithBrokenFinal, 1, teams[0]);
  assert.ok(recordWithCustomWinner);
  assert.equal(recordWithCustomWinner.champion.name, 'Brasil');
  assert.equal(recordWithCustomWinner.runnerUp?.name, 'Alemania');
});

test('World Cup Semis -> TercerPuesto/Final transition preserves 3rd place match for Semi loser and advances Semi winner directly to Final', () => {
  // User lost Semis -> goes to TercerPuesto without triggering eliminated modal
  const lostSemi = resolvePostSemisCupTransition({
    phase: 'Semis',
    isWorldCup: true,
    isStandaloneView: true,
    userTeamId: 3,
    winners: [1, 2],
    losers: [3, 4]
  });
  assert.equal(lostSemi.nextPhase, 'TercerPuesto');
  assert.equal(lostSemi.shouldAutoResolveThirdPlace, false);
  assert.equal(lostSemi.suppressEliminatedModal, true);

  // User won Semis in standalone C2 -> auto-resolves TercerPuesto and goes straight to Final
  const wonSemiStandalone = resolvePostSemisCupTransition({
    phase: 'Semis',
    isWorldCup: true,
    isStandaloneView: true,
    userTeamId: 1,
    winners: [1, 2],
    losers: [3, 4]
  });
  assert.equal(wonSemiStandalone.nextPhase, 'Final');
  assert.equal(wonSemiStandalone.shouldAutoResolveThirdPlace, true);
  assert.equal(wonSemiStandalone.suppressEliminatedModal, true);

  // User won Semis in Career Mode -> keeps TercerPuesto phase for CareerMode awaitingFinal flow
  const wonSemiCareer = resolvePostSemisCupTransition({
    phase: 'Semis',
    isWorldCup: true,
    isStandaloneView: false,
    userTeamId: 1,
    winners: [1, 2],
    losers: [3, 4]
  });
  assert.equal(wonSemiCareer.nextPhase, 'TercerPuesto');
  assert.equal(wonSemiCareer.shouldAutoResolveThirdPlace, false);

  // Finishing TercerPuesto moves to Final without showing eliminated modal and selects from finalists in auto-sim
  const afterThird = resolvePostSemisCupTransition({
    phase: 'TercerPuesto',
    isWorldCup: true,
    isStandaloneView: true,
    userTeamId: 3,
    winners: [3],
    losers: [4]
  });
  assert.equal(afterThird.nextPhase, 'Final');
  assert.equal(afterThird.suppressEliminatedModal, true);
  assert.equal(afterThird.autoSimNextUserTeamPool, 'finalists');
});

test('resolveCupKnockoutUserOverride maps 2nd-leg (vuelta) goals and penalties back to bracket slots hId/aId', () => {
  // Bracket slot hId=10 (Team A) vs aId=20 (Team B). 1st leg: Team A 1-1 Team B (sh=1, sa=1).
  // 2nd leg (vuelta): Team B hosts Team A, so userMatchOverride has homeId=20, awayId=10.
  const bracketMatch = { hId: 10, aId: 20, sh: 1, sa: 1 };

  // Case 1: Team B (leg homeId=20) wins 2nd leg 3-0 (sh=3, sa=0) -> bracket slot aId=20 must get sh2=0, sa2=3 -> agg 1-4 -> Team B advances
  const vueltaGoals = resolveCupKnockoutUserOverride(bracketMatch, {
    homeId: 20,
    awayId: 10,
    sh: 3,
    sa: 0
  });
  assert.deepEqual(vueltaGoals, { matchSh: 0, matchSa: 3, penH: null, penA: null });
  const winnerAfterVueltaGoals = resolveKnockoutMatchWinnerId(
    { ...bracketMatch, sh2: vueltaGoals.matchSh, sa2: vueltaGoals.matchSa, penH: vueltaGoals.penH, penA: vueltaGoals.penA },
    true
  );
  assert.equal(winnerAfterVueltaGoals, 20);

  // Case 2: 2nd leg ends 2-2 (agg 3-3) and Team A (leg awayId=10) wins penalties 4-2 (penH=2 for leg home 20, penA=4 for leg away 10)
  const vueltaPenalties = resolveCupKnockoutUserOverride(bracketMatch, {
    homeId: 20,
    awayId: 10,
    sh: 2,
    sa: 2,
    penH: 2,
    penA: 4
  });
  assert.deepEqual(vueltaPenalties, { matchSh: 2, matchSa: 2, penH: 4, penA: 2 });
  const winnerAfterVueltaPens = resolveKnockoutMatchWinnerId(
    { ...bracketMatch, sh2: vueltaPenalties.matchSh, sa2: vueltaPenalties.matchSa, penH: vueltaPenalties.penH, penA: vueltaPenalties.penA },
    true
  );
  assert.equal(winnerAfterVueltaPens, 10);

  // Case 3: 1st leg (ida): homeId === hId=10, awayId === aId=20 preserves slot order directly
  const idaScores = resolveCupKnockoutUserOverride(bracketMatch, {
    homeId: 10,
    awayId: 20,
    sh: 2,
    sa: 1,
    penH: null,
    penA: null
  });
  assert.deepEqual(idaScores, { matchSh: 2, matchSa: 1, penH: null, penA: null });
});

