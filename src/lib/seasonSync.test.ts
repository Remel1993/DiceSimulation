import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAMPIONS_MATCH_WEEKS,
  EUROPA_LEAGUE_MATCH_WEEKS,
  WORLD_CUP_MATCH_WEEKS,
  getCompetitionWeekStatus,
  getLatestExpectedCupMatchdayUpToWeek,
  getLeagueMatchdayForWeek
} from './seasonCalendar';
import { getDefaultComps } from './knockoutEngine';
import { leaguePendingAt } from './leagueEngine';
import { resolveSignedForSeasonOnOffer } from './career';
import {
  canAutoOpenCareerEndSeasonModals,
  computeNextWeekAfterCupRound,
  computePostRemainingLeaguesPlan,
  formatCupPhaseLabel,
  getHubCupBadgeMeta,
  isCupDateActiveForWeek,
  isCupTournamentFinished,
  isDetachedFromCurrentClub,
  isGlobalSeasonComplete,
  isUserAliveInCupComp,
  isWorldCupCareerEnded,
  resolveCareerMainViewMode,
  resolveContractTakeoverTiming,
  resolveOfferDivisionStatus,
  shouldContinueCupAutoSim,
  syncOtherLeagueDivisions
} from './seasonSync';

const makeCup = (id: string, matchday: number, phase: string, opts: any = {}) => ({
  id,
  type: 'cup',
  teams: Array.from({ length: id === 'C1' ? 32 : 24 }, (_, i) => ({ id: i + 1, name: `Team ${i + 1}` })),
  matchday,
  phase,
  showWinner: Boolean(opts.showWinner),
  bracket: opts.bracket || {}
});

test('getCompetitionWeekStatus allows catch-up when C1, C3 or league is behind currentWeek', () => {
  const c1Behind = makeCup('C1', 0, 'groups');
  const st1 = getCompetitionWeekStatus(c1Behind, 9, false, { C1: c1Behind });
  assert.equal(st1.canPlayOrSimulate, true);
  assert.equal(st1.reason, 'IN_WEEK');
  assert.equal(st1.targetWeek, 7);

  // UEL Fase de Liga (target Week 7) behind at Week 24 should be playable
  const c3Behind = makeCup('C3', 0, 'swiss', { customFormat: 'swiss', format: 'swiss', swissSchedule: Array.from({ length: 8 }, () => []) });
  const st3 = getCompetitionWeekStatus(c3Behind, 24, false, { C1: makeCup('C1', 8, 'Dieciseisavos'), C3: c3Behind });
  assert.equal(st3.canPlayOrSimulate, true);
  assert.equal(st3.reason, 'IN_WEEK');
  assert.equal(st3.targetWeek, 7);

  // Legacy non-Swiss UEL Octavos+ must STILL wait if legacy C1 groups are not done (<6)
  const c3Octavos = makeCup('C3', 2, 'Octavos');
  const c1GroupsOpen = makeCup('C1', 5, 'groups');
  const st3Blocked = getCompetitionWeekStatus(c3Octavos, 25, false, { C1: c1GroupsOpen, C3: c3Octavos });
  assert.equal(st3Blocked.canPlayOrSimulate, false);
  assert.equal(st3Blocked.reason, 'WAITING_REPESCADOS');

  // Overdue league at Week 41 (J38 was Week 40) must remain playable
  const leagueBehind = {
    id: 'L1',
    type: 'league',
    teams: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `T${i + 1}` })),
    matchday: 37
  };
  const stL = getCompetitionWeekStatus(leagueBehind, 41, false, { L1: leagueBehind });
  assert.equal(stL.canPlayOrSimulate, true);
  assert.equal(stL.reason, 'IN_WEEK');
});

test('isGlobalSeasonComplete never completes season at Week 40 before Week 41 UCL Final or Week 39 UEL Final', () => {
  const c1PreFinal = makeCup('C1', 12, 'Final', { bracket: { Final: [{ hId: 1, aId: 2, sh: null, sa: null }] } });
  const c3Done = makeCup('C3', 9, 'Terminado', {
    showWinner: true,
    bracket: { Final: [{ hId: 3, aId: 4, sh: 2, sa: 1 }] }
  });

  // Week 40 after J38: leagues done, UEL done, UCL Final NOT played -> season NOT complete
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 40,
      comps: { C1: c1PreFinal, C3: c3Done },
      allLeaguesFinished: true
    }),
    false
  );

  // Even if someone fast-finished C1 earlier at Week 40 -> still Week 40 (< 42)
  const c1Done = makeCup('C1', 13, 'Terminado', {
    showWinner: true,
    bracket: { Final: [{ hId: 1, aId: 2, sh: 1, sa: 0 }] }
  });
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 40,
      comps: { C1: c1Done, C3: c3Done },
      allLeaguesFinished: true
    }),
    false
  );

  // Week 42 with C1 done, leagues done, BUT UEL Final NOT done -> season NOT complete
  const c3PreFinal = makeCup('C3', 8, 'Final', { bracket: { Final: [{ hId: 3, aId: 4, sh: null, sa: null }] } });
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 42,
      comps: { C1: c1Done, C3: c3PreFinal },
      allLeaguesFinished: true
    }),
    false
  );

  // Week 42 with leagues + C1 + C3 done and no active World Cup -> complete!
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 42,
      comps: { C1: c1Done, C3: c3Done },
      allLeaguesFinished: true
    }),
    true
  );

  // Week 42 with active World Cup unfinished -> wait for WC Final (Week 42 -> 43)
  const c2Active = makeCup('C2', 6, 'Final', { bracket: { Final: [{ hId: 1, aId: 2, sh: null, sa: null }] } });
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 42,
      comps: { C1: c1Done, C3: c3Done, C2: c2Active },
      allLeaguesFinished: true
    }),
    false
  );

  // Even at week 43, unfinished leagues or cup finals must block premature season completion
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 43,
      comps: { C1: c1PreFinal, C3: c3Done },
      allLeaguesFinished: true
    }),
    false
  );
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 43,
      comps: { C1: c1Done, C3: c3Done },
      allLeaguesFinished: false
    }),
    false
  );
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 43,
      comps: { C1: c1Done, C3: c3Done, C2: c2Active },
      allLeaguesFinished: true
    }),
    false
  );
});

test('isCupDateActiveForWeek does not prematurely unlock Week 41 UCL Final on Week 40 or Week 36', () => {
  const c1AtSemisDone = makeCup('C1', 16, 'Final');
  assert.equal(isCupDateActiveForWeek({ compId: 'C1', currentWeek: 36, comp: c1AtSemisDone }), false);
  assert.equal(isCupDateActiveForWeek({ compId: 'C1', currentWeek: 40, comp: c1AtSemisDone }), false);
  assert.equal(isCupDateActiveForWeek({ compId: 'C1', currentWeek: 41, comp: c1AtSemisDone }), true);

  // Catch-up: if C1 is still at md=15 on Week 40, it IS active to catch up Semis Vuelta
  const c1Behind = makeCup('C1', 15, 'Semis');
  assert.equal(isCupDateActiveForWeek({ compId: 'C1', currentWeek: 40, comp: c1Behind }), true);

  // UEL Final is Week 39 (matchday 13), not unlocked on Week 37/38 even if leagues finished
  const c3AtSemisDone = makeCup('C3', 12, 'Final');
  assert.equal(isCupDateActiveForWeek({ compId: 'C3', currentWeek: 37, comp: c3AtSemisDone, allComps: { C1: c1AtSemisDone } }), false);
  assert.equal(isCupDateActiveForWeek({ compId: 'C3', currentWeek: 39, comp: c3AtSemisDone, allComps: { C1: c1AtSemisDone } }), true);
});

test('canAutoOpenCareerEndSeasonModals waits until global season & cup finals finish', () => {
  const c1PreFinal = makeCup('C1', 12, 'Final');
  const c3Done = makeCup('C3', 9, 'Terminado', { showWinner: true });
  const c1Done = makeCup('C1', 13, 'Terminado', { showWinner: true });

  // Eliminated user at Week 40 must NOT get auto end-season modal before Week 41 UCL Final
  assert.equal(
    canAutoOpenCareerEndSeasonModals({
      careerActive: true,
      careerDivisionFinished: true,
      allLeaguesFinished: true,
      currentWeek: 40,
      hasPendingUserEuropeanMatches: false,
      comps: { C1: c1PreFinal, C3: c3Done },
      reviewDone: false,
      contractSigned: false
    }),
    false
  );

  // Once Week 42 is reached with all leagues + C1 + C3 finished, modal opens
  assert.equal(
    canAutoOpenCareerEndSeasonModals({
      careerActive: true,
      careerDivisionFinished: true,
      allLeaguesFinished: true,
      currentWeek: 42,
      hasPendingUserEuropeanMatches: false,
      comps: { C1: c1Done, C3: c3Done },
      reviewDone: false,
      contractSigned: false
    }),
    true
  );
});

test('computePostRemainingLeaguesPlan stops before user UEL Final (Week 39) or lands on Week 41 UCL Final', () => {
  const c1AtSemisDone = makeCup('C1', 12, 'Final');
  const c3PreFinal = makeCup('C3', 8, 'Final');

  // Case 1: 18-team league finished at Week 36, user is alive in UEL Final (Week 39) -> stop at Week 39
  const planUel = computePostRemainingLeaguesPlan({
    currentWeek: 37,
    comps: { C1: c1AtSemisDone, C3: c3PreFinal },
    careerActive: true,
    careerPlaysCl: false,
    careerPlaysUel: true
  });
  assert.equal(planUel.stopWeek, 39);
  assert.equal(planUel.nextCurrentWeek, 39);
  assert.equal(planUel.targetLeagueMatchday, 36); // pre-Week 39 (Week 39 is J37)
  assert.equal(planUel.targetCupWeekCeiling, 38);

  // Case 2: User is NOT in Europe or only in UCL Final (Week 41) -> finishes leagues (J38, Wk 40) & UEL Final (Wk 39), lands at Week 41
  const planUcl = computePostRemainingLeaguesPlan({
    currentWeek: 37,
    comps: { C1: c1AtSemisDone, C3: c3PreFinal },
    careerActive: true,
    careerPlaysCl: true,
    careerPlaysUel: false
  });
  assert.equal(planUcl.stopWeek, null);
  assert.equal(planUcl.targetLeagueMatchday, 38);
  assert.equal(planUcl.targetCupWeekCeiling, 40);
  assert.equal(planUcl.nextCurrentWeek, 41);
  assert.equal(planUcl.nextGlobalMatchday, 38);
});

test('computeNextWeekAfterCupRound holds week during catch-up and advances once caught up', () => {
  // Week 30 expects C1 matchday 13 (Cuartos Ida); playing md 11->12 is still < 13, so keep Week 30
  const catchingUp = computeNextWeekAfterCupRound({
    cupId: 'C1',
    currentWeek: 30,
    nextCupMatchday: 12
  });
  assert.equal(catchingUp.shouldAdvanceWeek, false);
  assert.equal(catchingUp.nextWeek, 30);

  // Playing md 12->13 meets expected 13 for Week 30 -> advance to Week 31
  const caughtUp = computeNextWeekAfterCupRound({
    cupId: 'C1',
    currentWeek: 30,
    nextCupMatchday: 13
  });
  assert.equal(caughtUp.shouldAdvanceWeek, true);
  assert.equal(caughtUp.nextWeek, 31);
  assert.equal(caughtUp.nextGlobalMatchday, getLeagueMatchdayForWeek(31));
});

test('42-week calendar invariants: leagues finish by W40, UEL Final W39, UCL Final W41', () => {
  assert.equal(EUROPA_LEAGUE_MATCH_WEEKS[EUROPA_LEAGUE_MATCH_WEEKS.length - 1], 39);
  assert.equal(CHAMPIONS_MATCH_WEEKS[CHAMPIONS_MATCH_WEEKS.length - 1], 41);
  assert.equal(getLatestExpectedCupMatchdayUpToWeek('C3', 39), 13);
  assert.equal(getLatestExpectedCupMatchdayUpToWeek('C1', 40), 16);
  assert.equal(getLatestExpectedCupMatchdayUpToWeek('C1', 41), 17);
  assert.equal(getLeagueMatchdayForWeek(40), 38);
  assert.equal(getLeagueMatchdayForWeek(41), null);
});

test('getHubCupBadgeMeta returns Info when cup final finished, Final only when pending, and never S.null', () => {
  const c1PendingFinal = makeCup('C1', 12, 'Final', { bracket: { Final: [{ hId: 1, aId: 2, sh: null, sa: null }] } });
  const c1Done = makeCup('C1', 13, 'Terminado', { showWinner: false, bracket: { Final: [{ hId: 1, aId: 2, sh: 2, sa: 0 }] } });
  const c3Done = makeCup('C3', 9, 'Terminado', { showWinner: true, bracket: { Final: [{ hId: 3, aId: 4, sh: 1, sa: 0 }] } });
  const c2Done = makeCup('C2', 7, 'Terminado', { bracket: { Final: [{ hId: 1, aId: 2, sh: 3, sa: 1 }] } });

  // Pending Final on match week -> shows 'Final'
  assert.deepEqual(
    getHubCupBadgeMeta({ compId: 'C1', comp: c1PendingFinal, isDateActive: true, nextWeek: null }),
    { label: 'Final', isFinished: false }
  );

  // Finished Final -> MUST show 'Info', never 'Final'
  assert.deepEqual(
    getHubCupBadgeMeta({ compId: 'C1', comp: c1Done, isDateActive: false, nextWeek: null }),
    { label: 'Info', isFinished: true }
  );
  assert.deepEqual(
    getHubCupBadgeMeta({ compId: 'C3', comp: c3Done, isDateActive: false, nextWeek: null }),
    { label: 'Info', isFinished: true }
  );
  assert.deepEqual(
    getHubCupBadgeMeta({ compId: 'C2', comp: c2Done }),
    { label: 'Info', isFinished: true }
  );
  assert.deepEqual(
    getHubCupBadgeMeta({ compId: 'C2', comp: { id: 'C2', teams: [], phase: 'groups', showWinner: false } }),
    { label: '32 Sel.', isFinished: false }
  );
  assert.deepEqual(
    getHubCupBadgeMeta({ compId: 'C2', comp: { id: 'C2', teams: [], phase: 'Terminado', showWinner: false } }),
    { label: 'Info', isFinished: true }
  );

  // Off-week with null nextWeek & unfinished final -> never renders 'S.null'
  const c3UnfinishedLate = makeCup('C3', 8, 'Final');
  const lateBadge = getHubCupBadgeMeta({ compId: 'C3', comp: c3UnfinishedLate, isDateActive: false, nextWeek: null });
  assert.equal(lateBadge.label.includes('null'), false);
  assert.equal(lateBadge.label, 'Final');

  // Off-week upcoming -> S.<week>
  assert.deepEqual(
    getHubCupBadgeMeta({ compId: 'C3', comp: makeCup('C3', 0, 'Dieciseisavos'), isDateActive: false, nextWeek: 22 }),
    { label: 'S.22', isFinished: false }
  );

  // Phase label localization
  assert.equal(formatCupPhaseLabel('groups'), 'Fase de Grupos');
  assert.equal(formatCupPhaseLabel('TercerPuesto'), '3º Puesto');
  assert.equal(formatCupPhaseLabel('Final'), 'Gran Final');
});

test('World Cup C2 auto-initializes 32 teams in 8 groups and syncs with 42-week calendar', () => {
  assert.deepEqual(WORLD_CUP_MATCH_WEEKS, [5, 13, 21, 29, 35, 41, 42]);

  const defaults = getDefaultComps();
  const c2 = defaults['C2'];
  assert.ok(c2, 'Default comps must include C2 World Cup');
  assert.equal(c2.teams.length, 32);
  assert.equal(c2.groups.length, 8);
  assert.equal(c2.phase, 'groups');
  assert.equal(c2.matchday, 0);

  // Date activation & catch-up for C2
  const c2Start = makeCup('C2', 0, 'groups');
  assert.equal(isCupDateActiveForWeek({ compId: 'C2', comp: c2Start, currentWeek: 4 }), false);
  assert.equal(isCupDateActiveForWeek({ compId: 'C2', comp: c2Start, currentWeek: 5 }), true);

  // Semis (md 6) played at Week 41, Tercer Puesto (md 7) & Final (md 8) at Week 42
  const c2AtThirdPlace = makeCup('C2', 6, 'TercerPuesto');
  const nextAfterSemis = computeNextWeekAfterCupRound({
    cupId: 'C2',
    currentWeek: 41,
    nextCupMatchday: 7
  });
  assert.equal(nextAfterSemis.shouldAdvanceWeek, true);
  assert.equal(nextAfterSemis.nextWeek, 42);

  // Playing Tercer Puesto (nextCupMatchday = 7) at Week 42 keeps Week 42 for Final (expected 8)
  const stayForFinal = computeNextWeekAfterCupRound({
    cupId: 'C2',
    currentWeek: 42,
    nextCupMatchday: 7
  });
  assert.equal(stayForFinal.shouldAdvanceWeek, false);
  assert.equal(stayForFinal.nextWeek, 42);

  // Sim remaining leagues stops at Week 35 when careerPlaysWc is true and Cuartos (W35) are pending
  const c2PreCuartos = makeCup('C2', 4, 'Cuartos');
  const planWcCuartos = computePostRemainingLeaguesPlan({
    currentWeek: 33,
    comps: {
      C1: makeCup('C1', 10, 'Semis'),
      C3: makeCup('C3', 6, 'Semis'),
      C2: c2PreCuartos
    },
    careerActive: true,
    careerPlaysCl: false,
    careerPlaysUel: false,
    careerPlaysWc: true
  });
  assert.equal(planWcCuartos.stopWeek, 35);
  assert.equal(planWcCuartos.nextCurrentWeek, 35);

  // Sim remaining leagues from Week 37 lands at Week 41 when WC Semis (md 5) are pending even if UCL finished
  const c2PreSemis = makeCup('C2', 5, 'Semis');
  const planWcSemis = computePostRemainingLeaguesPlan({
    currentWeek: 37,
    comps: {
      C1: makeCup('C1', 13, 'Terminado', { showWinner: true }),
      C3: makeCup('C3', 9, 'Terminado', { showWinner: true }),
      C2: c2PreSemis
    },
    careerActive: true,
    careerPlaysCl: false,
    careerPlaysUel: false,
    careerPlaysWc: true
  });
  assert.equal(planWcSemis.stopWeek, null);
  assert.equal(planWcSemis.nextCurrentWeek, 41);
});

test('resolvePostCareerWcMatchWeekAdvance auto-resolves Final and advances Week 42 after user plays TercerPuesto', async () => {
  const { resolvePostCareerWcMatchWeekAdvance } = await import('./seasonSync');

  // User lost Semis and just finished TercerPuesto (md 6 -> 7, phase now 'Final', user NOT in Final)
  const postThirdPlaceC2 = makeCup('C2', 7, 'Final', {
    bracket: {
      TercerPuesto: [{ id: 'TP1', hId: 10, aId: 11, sh: 2, sa: 1 }],
      Final: [{ id: 'F1', hId: 1, aId: 2, sh: null, sa: null }]
    }
  });
  const planAfterThird = resolvePostCareerWcMatchWeekAdvance({
    prePhase: 'TercerPuesto',
    postC2Comp: postThirdPlaceC2,
    userTeamId: 10,
    currentWeek: 42
  });
  assert.equal(planAfterThird.shouldAutoResolveFinal, true);
  assert.equal(planAfterThird.userStillBehindInWc, false);
  assert.equal(planAfterThird.shouldAdvanceWeek, true);

  // User caught up Semis at Week 42 (md 5 -> 6, phase now 'TercerPuesto') -> stays on Week 42
  const postSemisAtW42 = makeCup('C2', 6, 'TercerPuesto', {
    bracket: {
      TercerPuesto: [{ id: 'TP1', hId: 10, aId: 11, sh: null, sa: null }],
      Final: [{ id: 'F1', hId: 1, aId: 2, sh: null, sa: null }]
    }
  });
  const planAfterSemisW42 = resolvePostCareerWcMatchWeekAdvance({
    prePhase: 'Semis',
    postC2Comp: postSemisAtW42,
    userTeamId: 1,
    currentWeek: 42
  });
  assert.equal(planAfterSemisW42.shouldAutoResolveFinal, false);
  assert.equal(planAfterSemisW42.userStillBehindInWc, true);
  assert.equal(planAfterSemisW42.shouldAdvanceWeek, false);

  // User played Final at Week 42 -> advances to Week 43
  const postFinal = makeCup('C2', 8, 'Terminado', {
    showWinner: true,
    bracket: {
      Final: [{ id: 'F1', hId: 1, aId: 2, sh: 2, sa: 0 }]
    }
  });
  const planAfterFinal = resolvePostCareerWcMatchWeekAdvance({
    prePhase: 'Final',
    postC2Comp: postFinal,
    userTeamId: 1,
    currentWeek: 42
  });
  assert.equal(planAfterFinal.shouldAutoResolveFinal, false);
  assert.equal(planAfterFinal.userStillBehindInWc, false);
  assert.equal(planAfterFinal.shouldAdvanceWeek, true);
});

test('Paso 4.1: isWorldCupCareerEnded y desbloqueo de balance/cierre en eliminación temprana (Semana 21)', () => {
  const wcAtOctavos = makeCup('C2', 3, 'Octavos', {
    bracket: { Octavos: [{ hId: 1, aId: 2, sh: null, sa: null }] }
  });
  const c1Ongoing = makeCup('C1', 5, 'groups');
  const c3Ongoing = makeCup('C3', 0, 'Dieciseisavos');

  // Club career never triggers World Cup ended helper
  assert.equal(
    isWorldCupCareerEnded({
      careerCompId: 'L1',
      wcComp: wcAtOctavos,
      wcInfo: { eliminated: true, alive: false }
    }),
    false
  );

  // Eliminated in Groups at Week 21 (C2 now at Octavos) -> ended immediately
  assert.equal(
    isWorldCupCareerEnded({
      careerCompId: 'C2',
      wcComp: wcAtOctavos,
      wcInfo: { eliminated: true, alive: false, awaitingFinal: false }
    }),
    true
  );

  // Still awaiting Final or alive or notQualified -> NOT ended early
  assert.equal(
    isWorldCupCareerEnded({
      careerCompId: 'C2',
      wcComp: makeCup('C2', 7, 'Final'),
      wcInfo: { eliminated: false, alive: false, awaitingFinal: true }
    }),
    false
  );
  assert.equal(
    isWorldCupCareerEnded({
      careerCompId: 'C2',
      wcComp: wcAtOctavos,
      wcInfo: { eliminated: false, alive: true }
    }),
    false
  );
  assert.equal(
    isWorldCupCareerEnded({
      careerCompId: 'C2',
      wcComp: wcAtOctavos,
      wcInfo: { eliminated: true, alive: false, notQualified: true }
    }),
    false
  );

  // At Week 21 with unfinished leagues & cups, careerWorldCupEliminated=true keeps global season open in 'technical' mode,
  // completes global season in 'worldcup' mode, and allows auto-opening career modals in both modes.
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 21,
      comps: { C1: c1Ongoing, C3: c3Ongoing, C2: wcAtOctavos },
      allLeaguesFinished: false,
      careerWorldCupEliminated: true
    }),
    false
  );
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 21,
      comps: { C1: c1Ongoing, C3: c3Ongoing, C2: wcAtOctavos },
      allLeaguesFinished: false,
      careerWorldCupEliminated: true,
      gameMode: 'worldcup'
    }),
    true
  );
  assert.equal(
    canAutoOpenCareerEndSeasonModals({
      careerActive: true,
      careerDivisionFinished: true,
      allLeaguesFinished: false,
      currentWeek: 21,
      hasPendingUserEuropeanMatches: false,
      comps: { C1: c1Ongoing, C3: c3Ongoing, C2: wcAtOctavos },
      reviewDone: false,
      contractSigned: false,
      careerWorldCupEliminated: true,
      gameMode: 'technical'
    }),
    true
  );
  assert.equal(
    canAutoOpenCareerEndSeasonModals({
      careerActive: true,
      careerDivisionFinished: true,
      allLeaguesFinished: false,
      currentWeek: 21,
      hasPendingUserEuropeanMatches: false,
      comps: { C1: c1Ongoing, C3: c3Ongoing, C2: wcAtOctavos },
      reviewDone: false,
      contractSigned: false,
      careerWorldCupEliminated: true,
      gameMode: 'worldcup'
    }),
    true
  );

  // Without early WC elimination, Week 21 stays locked waiting for Week 42
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 21,
      comps: { C1: c1Ongoing, C3: c3Ongoing, C2: wcAtOctavos },
      allLeaguesFinished: false,
      careerWorldCupEliminated: false
    }),
    false
  );
  assert.equal(
    canAutoOpenCareerEndSeasonModals({
      careerActive: true,
      careerDivisionFinished: true,
      allLeaguesFinished: false,
      currentWeek: 21,
      hasPendingUserEuropeanMatches: false,
      comps: { C1: c1Ongoing, C3: c3Ongoing, C2: wcAtOctavos },
      reviewDone: false,
      contractSigned: false,
      careerWorldCupEliminated: false
    }),
    false
  );
});

test('Paso 5.1: C2 individual respeta semanas FIFA [5, 13, 21, 29, 35, 41, 42] y detiene cupAutoSim fuera de ventana', () => {
  const c2J0 = makeCup('C2', 0, 'groups');
  const c2J1Done = makeCup('C2', 1, 'groups');
  const c2ThirdPlace = makeCup('C2', 6, 'TercerPuesto');
  const c2Final = makeCup('C2', 7, 'Final');
  const c2Done = makeCup('C2', 8, 'Terminado', {
    showWinner: true,
    bracket: { Final: [{ hId: 1, aId: 2, sh: 2, sa: 1 }] }
  });

  // Up-to-date C2 on off-weeks blocks getCompetitionWeekStatus & shouldContinueCupAutoSim
  const offWeekCases: Array<{ wk: number; md: number; phase: string }> = [
    { wk: 1, md: 0, phase: 'groups' },
    { wk: 4, md: 0, phase: 'groups' },
    { wk: 6, md: 1, phase: 'groups' },
    { wk: 14, md: 2, phase: 'groups' },
    { wk: 22, md: 3, phase: 'Octavos' },
    { wk: 30, md: 4, phase: 'Cuartos' },
    { wk: 36, md: 5, phase: 'Semis' }
  ];
  for (const { wk, md, phase } of offWeekCases) {
    const compForOffWk = makeCup('C2', md, phase);
    const status = getCompetitionWeekStatus(compForOffWk, wk, false, { C2: compForOffWk });
    assert.equal(status.canPlayOrSimulate, false, `Week ${wk} (md=${md}) should block C2 auto-sim`);
    assert.deepEqual(
      shouldContinueCupAutoSim({
        cupAutoSim: true,
        activeComp: compForOffWk,
        compView: 'main',
        currentWeek: wk,
        allComps: { C2: compForOffWk }
      }),
      { shouldRun: false, shouldStop: true }
    );
  }

  // Catch-up: J2 was Week 13, so if still md=1 at Week 14 it CAN simulate J2 to catch up
  assert.deepEqual(
    shouldContinueCupAutoSim({
      cupAutoSim: true,
      activeComp: c2J1Done,
      compView: 'main',
      currentWeek: 14,
      allComps: { C2: c2J1Done }
    }),
    { shouldRun: true, shouldStop: false }
  );

  // FIFA match weeks allow C2 auto-sim on schedule (e.g., Week 5 for J1, Week 13 for J2)
  assert.deepEqual(
    shouldContinueCupAutoSim({
      cupAutoSim: true,
      activeComp: c2J0,
      compView: 'main',
      currentWeek: 5,
      allComps: { C2: c2J0 }
    }),
    { shouldRun: true, shouldStop: false }
  );
  // After Week 5 J1 finishes, currentWeek becomes 6 -> must stop cleanly!
  assert.deepEqual(
    shouldContinueCupAutoSim({
      cupAutoSim: true,
      activeComp: c2J1Done,
      compView: 'main',
      currentWeek: 6,
      allComps: { C2: c2J1Done }
    }),
    { shouldRun: false, shouldStop: true }
  );

  // Week 42 supports both TercerPuesto (md=6) and Final (md=7), then stops at Terminado
  assert.deepEqual(
    shouldContinueCupAutoSim({
      cupAutoSim: true,
      activeComp: c2ThirdPlace,
      compView: 'main',
      currentWeek: 42,
      allComps: { C2: c2ThirdPlace }
    }),
    { shouldRun: true, shouldStop: false }
  );
  assert.deepEqual(
    shouldContinueCupAutoSim({
      cupAutoSim: true,
      activeComp: c2Final,
      compView: 'main',
      currentWeek: 42,
      allComps: { C2: c2Final }
    }),
    { shouldRun: true, shouldStop: false }
  );
  assert.deepEqual(
    shouldContinueCupAutoSim({
      cupAutoSim: true,
      activeComp: c2Done,
      compView: 'main',
      currentWeek: 42,
      allComps: { C2: c2Done }
    }),
    { shouldRun: false, shouldStop: true }
  );

  // Pausing in sub-view keeps cupAutoSim without running or forcing stop
  assert.deepEqual(
    shouldContinueCupAutoSim({
      cupAutoSim: true,
      activeComp: c2J0,
      compView: 'bracket',
      currentWeek: 5,
      allComps: { C2: c2J0 }
    }),
    { shouldRun: false, shouldStop: false }
  );
});

test('syncOtherLeagueDivisions advances non-user divisions so career league stays synced in general interface', () => {
  const makeDivTeams = (prefix: string, count = 20) =>
    Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i + 1}`, name: `${prefix} ${i + 1}`, p: 0, pts: 0 }));

  const fakeAdvanceDivision = (
    teams: any[],
    currentMd: number,
    history: any[],
    _compId: string,
    _div: 1 | 2 | 3,
    targetMd: number
  ) => {
    const total = (teams.length - 1) * 2;
    const nextMd = Math.min(total, Math.max(currentMd, targetMd));
    return {
      updatedTeams: teams.map(t => ({ ...t, p: nextMd })),
      nextMatchday: nextMd,
      newHistory: [{ day: nextMd, results: [] }, ...history].slice(0, 38),
      isFinished: nextMd >= total
    };
  };

  // Scenario A: Managing a 3ª División club after playing matchday 1 (1ª & 2ª still at 0)
  const compDiv3User = {
    id: 'L1',
    type: 'league',
    teams: makeDivTeams('D1'),
    matchday: 0,
    history: [],
    showWinner: false,
    teams2: makeDivTeams('D2'),
    matchday2: 0,
    history2: [],
    showWinner2: false,
    teams3: makeDivTeams('D3').map(t => ({ ...t, p: 1 })),
    matchday3: 1,
    history3: [{ day: 1, results: [] }],
    showWinner3: false
  };
  assert.equal(leaguePendingAt(compDiv3User, 1), true);

  const syncedFromDiv3 = syncOtherLeagueDivisions({
    comp: compDiv3User,
    compId: 'L1',
    userDiv: 3,
    targetMatchday: 1,
    advanceDivision: fakeAdvanceDivision
  });
  assert.equal(syncedFromDiv3.matchday, 1);
  assert.equal(syncedFromDiv3.matchday2, 1);
  assert.equal(syncedFromDiv3.matchday3, 1);
  assert.equal(syncedFromDiv3.teams[0].p, 1);
  assert.equal(syncedFromDiv3.teams2[0].p, 1);
  assert.equal(leaguePendingAt(syncedFromDiv3, 1), false);

  // Scenario B: Managing a 1ª División club at final matchday 38 (2ª & 3ª catch up and finish)
  const compDiv1User = {
    id: 'L2',
    type: 'league',
    teams: makeDivTeams('D1').map(t => ({ ...t, p: 38 })),
    matchday: 38,
    history: [],
    showWinner: true,
    teams2: makeDivTeams('D2'),
    matchday2: 37,
    history2: [],
    showWinner2: false,
    teams3: makeDivTeams('D3'),
    matchday3: 37,
    history3: [],
    showWinner3: false
  };
  const syncedFromDiv1 = syncOtherLeagueDivisions({
    comp: compDiv1User,
    compId: 'L2',
    userDiv: 1,
    targetMatchday: 38,
    advanceDivision: fakeAdvanceDivision
  });
  assert.equal(syncedFromDiv1.matchday, 38);
  assert.equal(syncedFromDiv1.matchday2, 38);
  assert.equal(syncedFromDiv1.matchday3, 38);
  assert.equal(syncedFromDiv1.showWinner2, true);
  assert.equal(syncedFromDiv1.showWinner3, true);
  assert.equal(leaguePendingAt(syncedFromDiv1, 38), false);
});

test('resolveCareerMainViewMode prioritizes pending_match over divisionFinished and isGlobalSeasonOver', () => {
  // Post-league Copa Final (Sem. 38) or UCL Final (Sem. 41) after 18-team league ended (J34)
  assert.equal(
    resolveCareerMainViewMode({
      fired: false,
      isPreseasonWeek: false,
      totalPendingMatchesThisWeek: 1,
      isGlobalSeasonOver: false,
      divisionFinished: true
    }),
    'pending_match'
  );

  // Even at Week 42 / global edge cases, pending matches render preview first
  assert.equal(
    resolveCareerMainViewMode({
      fired: false,
      isPreseasonWeek: false,
      totalPendingMatchesThisWeek: 1,
      isGlobalSeasonOver: true,
      divisionFinished: true
    }),
    'pending_match'
  );

  assert.equal(
    resolveCareerMainViewMode({
      fired: false,
      isPreseasonWeek: false,
      totalPendingMatchesThisWeek: 0,
      isGlobalSeasonOver: false,
      divisionFinished: true
    }),
    'waiting_post_league'
  );

  assert.equal(
    resolveCareerMainViewMode({
      fired: false,
      isPreseasonWeek: false,
      totalPendingMatchesThisWeek: 0,
      isGlobalSeasonOver: true,
      divisionFinished: true
    }),
    'season_over'
  );

  assert.equal(
    resolveCareerMainViewMode({
      fired: true,
      isPreseasonWeek: false,
      totalPendingMatchesThisWeek: 1,
      isGlobalSeasonOver: false,
      divisionFinished: true
    }),
    'fired'
  );
});

test('resolveOfferDivisionStatus detects 18-team finished club transferring into active 20-team club mid-season', () => {
  const esLeague20 = {
    id: 'ES',
    type: 'league',
    teams: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `ES ${i + 1}` })),
    matchday: 34,
    showWinner: false
  };
  const nlLeague18 = {
    id: 'NL',
    type: 'league',
    teams: Array.from({ length: 18 }, (_, i) => ({ id: 100 + i, name: `NL ${i + 1}` })),
    matchday: 34,
    showWinner: true
  };

  // Moving from finished 18-team league (NL, Week 36) -> unfinished 20-team league (ES, 34/38)
  const stTo20 = resolveOfferDivisionStatus({
    targetComp: esLeague20,
    resolvedDiv: 1,
    isCountryOffer: false,
    prevCompId: 'NL',
    prevDivisionFinished: true,
    allLeaguesFinished: false,
    currentWeek: 36,
    hasActiveCareerReview: true,
    offerIsEndOfSeason: true
  });
  assert.equal(stTo20.targetDivisionFinished, false);
  assert.equal(stTo20.isActiveLeagueClubTransition, true);
  assert.equal(stTo20.effectiveDivisionFinished, false);
  assert.equal(stTo20.effectiveIsEndOfSeasonOffer, false);

  const contractTo20 = resolveSignedForSeasonOnOffer({
    currentSeason: 2,
    currentWeek: 36,
    divisionFinished: stTo20.effectiveDivisionFinished,
    allLeaguesFinished: false,
    isEndOfSeasonOffer: stTo20.effectiveIsEndOfSeasonOffer,
    isMidSeasonClubTransition: stTo20.isActiveLeagueClubTransition,
    prevSignedForSeason: 0
  });
  assert.equal(contractTo20.signedForSeason, 0);
  assert.equal(contractTo20.transferredInSeason, 2);

  // Moving to an already-finished 18-team league keeps finished status
  const stTo18 = resolveOfferDivisionStatus({
    targetComp: nlLeague18,
    resolvedDiv: 1,
    isCountryOffer: false,
    prevCompId: 'DE',
    prevDivisionFinished: true,
    allLeaguesFinished: false,
    currentWeek: 36,
    hasActiveCareerReview: true,
    offerIsEndOfSeason: true
  });
  assert.equal(stTo18.targetDivisionFinished, true);
  assert.equal(stTo18.isActiveLeagueClubTransition, false);
  assert.equal(stTo18.effectiveDivisionFinished, true);
});

test('computePostRemainingLeaguesPlan advances Week 41 and Week 42 cleanly without stalling', () => {
  const c1OpenFinal = makeCup('C1', 12, 'Final');
  const c1Done = makeCup('C1', 13, 'Terminado', { showWinner: true });
  const c2Inactive = { id: 'C2', type: 'cup', inactiveForSeason: true, teams: [] };

  const w41Unblocked = computePostRemainingLeaguesPlan({
    currentWeek: 41,
    maxWeeks: 42,
    comps: { C1: c1OpenFinal, C2: c2Inactive },
    careerActive: true,
    careerPlaysCl: false,
    careerPlaysWc: false
  });
  assert.equal(w41Unblocked.stopWeek, null);
  assert.equal(w41Unblocked.targetCupWeekCeiling, 41);
  assert.equal(w41Unblocked.nextCurrentWeek, 42);

  const w41UserUcl = computePostRemainingLeaguesPlan({
    currentWeek: 41,
    maxWeeks: 42,
    comps: { C1: c1OpenFinal, C2: c2Inactive },
    careerActive: true,
    careerPlaysCl: true,
    careerPlaysWc: false
  });
  assert.equal(w41UserUcl.stopWeek, 41);
  assert.equal(w41UserUcl.nextCurrentWeek, 41);

  const w42Close = computePostRemainingLeaguesPlan({
    currentWeek: 42,
    maxWeeks: 42,
    comps: { C1: c1Done, C2: c2Inactive },
    careerActive: true,
    careerPlaysCl: false,
    careerPlaysWc: false
  });
  assert.equal(w42Close.stopWeek, null);
  assert.equal(w42Close.targetCupWeekCeiling, 42);
  assert.equal(w42Close.nextCurrentWeek, 43);
});

test('resolveContractTakeoverTiming distinguishes immediate vs Football Manager start-of-season pre-contracts', () => {
  const activeClub20 = {
    id: 'ES',
    type: 'league',
    teams: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `ES ${i + 1}` })),
    matchday: 12,
    showWinner: false
  };
  const lateClub20 = {
    id: 'ES',
    type: 'league',
    teams: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `ES ${i + 1}` })),
    matchday: 32,
    showWinner: false
  };
  const finishedClub18 = {
    id: 'NL',
    type: 'league',
    teams: Array.from({ length: 18 }, (_, i) => ({ id: i + 1, name: `NL ${i + 1}` })),
    matchday: 34,
    showWinner: true
  };
  const wcNotStarted = {
    id: 'C2',
    type: 'cup',
    isWorldCup: true,
    inactiveForSeason: false,
    phase: 'groups',
    matchday: 0,
    teams: Array.from({ length: 32 }, (_, i) => ({ id: 500 + i, name: `Sel ${i + 1}` }))
  };
  const wcStarted = {
    ...wcNotStarted,
    matchday: 2
  };

  // 1. Preseason Week 1-2 club signing is immediate
  const wk2Club = resolveContractTakeoverTiming({
    offer: { compId: 'ES', div: 1, teamName: 'ES 1' },
    targetComp: { ...activeClub20, matchday: 0 },
    currentSeason: 2,
    currentWeek: 2,
    allLeaguesFinished: false
  });
  assert.equal(wk2Club.mode, 'immediate');
  assert.equal(wk2Club.reasonCode, 'preseason');

  // 2. Active mid-season club (Week 16, >=8 rounds left) takes over immediately
  const midClub = resolveContractTakeoverTiming({
    offer: { compId: 'ES', div: 1, teamName: 'ES 1' },
    targetComp: activeClub20,
    currentSeason: 2,
    currentWeek: 16,
    allLeaguesFinished: false
  });
  assert.equal(midClub.mode, 'immediate');
  assert.equal(midClub.reasonCode, 'midseason_window');

  // 3. Late-season club (Week 32, only 6 rounds left and past Week 29) becomes Season S+1 pre-contract
  const lateClub = resolveContractTakeoverTiming({
    offer: { compId: 'ES', div: 1, teamName: 'ES 1' },
    targetComp: lateClub20,
    currentSeason: 2,
    currentWeek: 32,
    allLeaguesFinished: false
  });
  assert.equal(lateClub.mode, 'next_season');
  assert.equal(lateClub.startSeason, 3);
  assert.equal(lateClub.reasonCode, 'late_season');

  // 4. Finished 18-team target division (e.g. Week 35) becomes Season S+1 pre-contract
  const finished18 = resolveContractTakeoverTiming({
    offer: { compId: 'NL', div: 1, teamName: 'NL 1' },
    targetComp: finishedClub18,
    currentSeason: 2,
    currentWeek: 35,
    allLeaguesFinished: false
  });
  assert.equal(finished18.mode, 'next_season');
  assert.equal(finished18.startSeason, 3);
  assert.equal(finished18.reasonCode, 'target_finished');

  // 5. Fired manager rescue in Week 20 (>= 6 rounds left) is immediate; fired in Week 38 becomes Season S+1 pre-contract
  const firedMid = resolveContractTakeoverTiming({
    offer: { compId: 'ES', div: 1, teamName: 'ES 1', isRescue: true },
    targetComp: activeClub20,
    currentSeason: 2,
    currentWeek: 20,
    allLeaguesFinished: false,
    careerFired: true
  });
  assert.equal(firedMid.mode, 'immediate');
  assert.equal(firedMid.reasonCode, 'midseason_rescue');

  const firedVeryLate = resolveContractTakeoverTiming({
    offer: { compId: 'ES', div: 1, teamName: 'ES 1', isRescue: true },
    targetComp: { ...activeClub20, matchday: 36 },
    currentSeason: 2,
    currentWeek: 38,
    allLeaguesFinished: false,
    careerFired: true
  });
  assert.equal(firedVeryLate.mode, 'next_season');
  assert.equal(firedVeryLate.startSeason, 3);

  // 6. CareerSeasonReviewModal end-of-season offers always start in Season S+1
  const reviewClub = resolveContractTakeoverTiming({
    offer: { compId: 'ES', div: 1, teamName: 'ES 1', isEndOfSeason: true },
    targetComp: activeClub20,
    currentSeason: 2,
    currentWeek: 42,
    allLeaguesFinished: true,
    hasActiveCareerReview: true
  });
  assert.equal(reviewClub.mode, 'next_season');
  assert.equal(reviewClub.startSeason, 3);
  assert.equal(reviewClub.reasonCode, 'end_of_season');

  // 7. World Cup C2 takeover rules:
  // Season 4 Week 2 before WC kickoff -> immediate
  const wcSeason4Pre = resolveContractTakeoverTiming({
    offer: { compId: 'C2', teamName: 'Sel 1' },
    targetComp: wcNotStarted,
    currentSeason: 4,
    currentWeek: 2,
    allLeaguesFinished: false
  });
  assert.equal(wcSeason4Pre.mode, 'immediate');
  assert.equal(wcSeason4Pre.reasonCode, 'preseason');

  // Season 4 Week 10 once WC started -> next_season (not mid-tournament dead club)
  const wcSeason4Mid = resolveContractTakeoverTiming({
    offer: { compId: 'C2', teamName: 'Sel 1' },
    targetComp: wcStarted,
    currentSeason: 4,
    currentWeek: 10,
    allLeaguesFinished: false
  });
  assert.equal(wcSeason4Mid.mode, 'next_season');
  assert.equal(wcSeason4Mid.startSeason, 5);
  assert.equal(wcSeason4Mid.reasonCode, 'wc_next_cycle');

  // Season 3 end pre-contract for Season 4 WC -> next_season (Season 4)
  const wcSeason3End = resolveContractTakeoverTiming({
    offer: { compId: 'C2', teamName: 'Sel 1', targetSeason: 4, isEndOfSeason: true },
    targetComp: wcNotStarted,
    currentSeason: 3,
    currentWeek: 42,
    allLeaguesFinished: true,
    hasActiveCareerReview: true
  });
  assert.equal(wcSeason3End.mode, 'next_season');
  assert.equal(wcSeason3End.startSeason, 4);
  assert.equal(wcSeason3End.reasonCode, 'wc_next_cycle');
});

test('isDetachedFromCurrentClub and resolveCareerMainViewMode hide old club matches after fired pre-contract signing', () => {
  assert.equal(isDetachedFromCurrentClub({ fired: true, pendingNextSeasonContract: null }), true);
  assert.equal(
    isDetachedFromCurrentClub({ fired: false, pendingNextSeasonContract: { wasFiredBeforeSigning: true } }),
    true
  );
  assert.equal(
    isDetachedFromCurrentClub({ fired: false, pendingNextSeasonContract: { wasFiredBeforeSigning: false } }),
    false
  );

  // Fired manager who signed next-season pre-contract waits cleanly until global season ends
  assert.equal(
    resolveCareerMainViewMode({
      fired: false,
      detachedFromCurrentClub: true,
      divisionFinished: false,
      isPreseasonWeek: false,
      totalPendingMatchesThisWeek: 2,
      isGlobalSeasonOver: false
    }),
    'waiting_post_league'
  );
  assert.equal(
    resolveCareerMainViewMode({
      fired: false,
      detachedFromCurrentClub: true,
      divisionFinished: false,
      isPreseasonWeek: false,
      totalPendingMatchesThisWeek: 1,
      isGlobalSeasonOver: true
    }),
    'season_over'
  );
});

test('isUserAliveInCupComp avoids cross-competition team ID collisions (Feyenoord L5 id=3 vs C1 id=3)', () => {
  const c1 = {
    id: 'C1',
    phase: 'swiss',
    matchday: 0,
    teams: [
      { id: 1, name: 'Real Madrid' },
      { id: 2, name: 'FC Barcelona' },
      { id: 3, name: 'Atlético Madrid' }
    ]
  };
  const c3 = {
    id: 'C3',
    phase: 'swiss',
    matchday: 0,
    teams: [
      { id: 3, name: 'Real Sociedad' },
      { id: 23, name: 'Feyenoord' }
    ]
  };

  // Feyenoord (local L5 id=3) is NOT in C1 even though Atlético Madrid has C1 id=3
  assert.equal(isUserAliveInCupComp(c1, 'Feyenoord', 3), false);
  // Feyenoord IS alive in C3 (matched by name regardless of local id=3 vs cup id=23)
  assert.equal(isUserAliveInCupComp(c3, 'Feyenoord', 3), true);
  // When teamName is case-different, still matches accurately
  assert.equal(isUserAliveInCupComp(c3, '  feyenoord  ', 3), true);
  // Fallback to teamId still works when no teamName is provided
  assert.equal(isUserAliveInCupComp(c1, null, 3), true);
  assert.equal(isUserAliveInCupComp(c1, undefined, 99), false);
});

