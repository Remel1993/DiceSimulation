import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultComps } from './knockoutEngine';
import { simulateSingleCupStage, simulateEntireCupToFinish } from './cupProgression';
import {
  NATIONAL_CUP_IDS,
  NATIONAL_CUP_CONFIGS,
  NATIONAL_CUP_MATCH_WEEKS,
  buildNationalCupFromLeague,
  getNationalCupIdForLeague,
  resolveNationalCupMatchForTeam
} from './nationalCups';
import {
  getCompetitionWeekStatus,
  getExpectedCupMatchdayForWeek,
  isNationalCupMatchWeek
} from './seasonCalendar';
import {
  computePostRemainingLeaguesPlan,
  isCupDateActiveForWeek,
  isGlobalSeasonComplete
} from './seasonSync';

test('all 8 leagues (including L7 Miscelánea & L8 Miscelánea B) build valid National Cups NC1..NC8', () => {
  const comps = getDefaultComps();

  for (const ncId of NATIONAL_CUP_IDS) {
    const cfg = NATIONAL_CUP_CONFIGS[ncId];
    const league = comps[cfg.leagueId];
    assert.ok(league, `League ${cfg.leagueId} must exist`);
    assert.equal(getNationalCupIdForLeague(cfg.leagueId), ncId);

    const cup = comps[ncId];
    assert.ok(cup, `Cup ${ncId} must be initialized in getDefaultComps()`);
    assert.equal(cup.isNationalCup, true);
    assert.equal(cup.leagueId, cfg.leagueId);
    assert.equal(cup.phase, 'PrimeraRonda');
    assert.equal(cup.matchday, 0);

    const div1Count = league.teams.length;
    const div2Count = league.teams2.length;
    const div3Count = league.teams3.length;
    const expectedTotal = div1Count + div2Count + div3Count;
    assert.equal(cup.teams.length, expectedTotal, `${ncId} must include all 3 divisions`);

    // Ensure unique IDs across all 3 divisions
    const ids = new Set(cup.teams.map((t: any) => t.id));
    assert.equal(ids.size, cup.teams.length, `${ncId} must assign unique IDs across divisions`);

    const byes: number[] = cup.bracket.byeTeamIds || [];
    const prelim: any[] = cup.bracket.PrimeraRonda || [];
    const expectedByes = 64 - expectedTotal;
    const expectedPrelim = (expectedTotal - expectedByes) / 2;
    assert.equal(byes.length, expectedByes, `${ncId} should have ${expectedByes} 1ª Ronda byes`);
    assert.equal(prelim.length, expectedPrelim, `${ncId} should have ${expectedPrelim} 1ª Ronda ties`);
    assert.equal(byes.length + prelim.length, 32, `${ncId} must produce exactly 32 teams for Dieciseisavos`);

    // Verify underdog host rule whenever cross-division clubs meet
    const teamById = new Map<number, any>(cup.teams.map((t: any) => [t.id, t]));
    for (const m of prelim) {
      const home = teamById.get(m.hId);
      const away = teamById.get(m.aId);
      assert.ok(home && away);
      assert.ok(
        home.originDiv >= away.originDiv,
        `${ncId}: lower-division club (${home.name} div ${home.originDiv}) must host higher-division (${away.name} div ${away.originDiv})`
      );
    }
  }
});

test('NC1 (60 clubs) and NC7/NC8 Miscelánea (54 clubs) progress cleanly across all 6 rounds to Terminado without repesca leaks', () => {
  const comps = getDefaultComps();

  for (const ncId of ['NC1', 'NC7', 'NC8'] as const) {
    let cup = comps[ncId];
    const validTeamIds = new Set<number>(cup.teams.map((t: any) => t.id));

    // Round 0: PrimeraRonda -> Dieciseisavos
    cup = simulateSingleCupStage(cup, ncId);
    assert.equal(cup.phase, 'Dieciseisavos');
    assert.equal(cup.matchday, 1);
    assert.equal(cup.bracket.Dieciseisavos.length, 16);
    for (const m of cup.bracket.Dieciseisavos) {
      assert.ok(validTeamIds.has(m.hId) && validTeamIds.has(m.aId));
      assert.notEqual(m.hId, m.aId);
    }

    // Round 1: Dieciseisavos -> Octavos (16 winners -> 8 matches, NO UCL repesca IDs)
    cup = simulateSingleCupStage(cup, ncId);
    assert.equal(cup.phase, 'Octavos');
    assert.equal(cup.matchday, 2);
    assert.equal(cup.bracket.Octavos.length, 8);
    const octavosIds = new Set<number>();
    for (const m of cup.bracket.Octavos) {
      assert.ok(validTeamIds.has(m.hId) && validTeamIds.has(m.aId));
      assert.notEqual(m.hId, m.aId);
      octavosIds.add(m.hId);
      octavosIds.add(m.aId);
    }
    assert.equal(octavosIds.size, 16, `${ncId} Octavos must have 16 distinct club IDs`);

    // Simulate remaining rounds to completion (Cuartos -> Semis -> Final -> Terminado)
    const finished = simulateEntireCupToFinish(cup, ncId);
    assert.equal(finished.phase, 'Terminado');
    assert.equal(finished.matchday, 6);
    assert.equal(finished.showWinner, true);
    const finalMatch = finished.bracket.Final[0];
    assert.ok(finalMatch.sh !== null && finalMatch.sa !== null);
    assert.ok(validTeamIds.has(finalMatch.hId) && validTeamIds.has(finalMatch.aId));
  }
});

test('National Cup week schedule [6, 12, 19, 26, 33, 38], catch-up status, and global season completion check', () => {
  assert.deepEqual([...NATIONAL_CUP_MATCH_WEEKS], [6, 12, 19, 26, 33, 38]);

  const comps = getDefaultComps();
  const nc7 = comps.NC7; // Miscelánea (54 clubs)

  // Before Week 6: upcoming on Week 6
  assert.equal(isNationalCupMatchWeek(5), false);
  assert.equal(isNationalCupMatchWeek(6), true);
  assert.equal(getExpectedCupMatchdayForWeek('NC7', 6), 1);

  const stBefore = getCompetitionWeekStatus(nc7, 5, false, comps);
  assert.equal(stBefore.canPlayOrSimulate, false);
  assert.equal(stBefore.targetWeek, 6);

  // On Week 6: active
  assert.equal(isCupDateActiveForWeek({ compId: 'NC7', currentWeek: 6, comp: nc7, allComps: comps }), true);
  const stWeek6 = getCompetitionWeekStatus(nc7, 6, false, comps);
  assert.equal(stWeek6.canPlayOrSimulate, true);

  // Catch-up on Week 8 if Week 6 was not played yet
  const stCatchup = getCompetitionWeekStatus(nc7, 8, false, comps);
  assert.equal(stCatchup.canPlayOrSimulate, true);

  // On Week 6, after PrimeraRonda finishes (matchday: 1, phase: Dieciseisavos), Dieciseisavos waits for Week 12
  const afterR1 = simulateSingleCupStage(nc7, 'NC7');
  const stWaitR32 = getCompetitionWeekStatus(afterR1, 6, false, { ...comps, NC7: afterR1 });
  assert.equal(stWaitR32.canPlayOrSimulate, false);
  assert.equal(stWaitR32.targetWeek, 12);

  // Global season cannot finish if any National Cup (including NC7/NC8) is not Terminado
  const finishAllButNc8: Record<string, any> = {};
  Object.entries(comps).forEach(([id, c]: [string, any]) => {
    if (c.type === 'cup' && id !== 'C2') {
      finishAllButNc8[id] = id === 'NC8' ? { ...c } : simulateEntireCupToFinish(c, id, finishAllButNc8.C1 || comps.C1);
    } else if (id === 'C2') {
      finishAllButNc8[id] = { ...c, inactiveForSeason: true };
    } else {
      finishAllButNc8[id] = c;
    }
  });
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 42,
      comps: finishAllButNc8,
      allLeaguesFinished: true
    }),
    false
  );

  // Once NC8 finishes too, season is complete at Week 42
  const allDone = {
    ...finishAllButNc8,
    NC8: simulateEntireCupToFinish(finishAllButNc8.NC8, 'NC8')
  };
  assert.equal(
    isGlobalSeasonComplete({
      currentWeek: 42,
      comps: allDone,
      allLeaguesFinished: true
    }),
    true
  );

  // Remaining leagues plan pauses on Week 38 when National Cup Final is unresolved
  const preFinalNc1 = (() => {
    let c = comps.NC1;
    for (let i = 0; i < 5; i++) c = simulateSingleCupStage(c, 'NC1');
    return c;
  })();
  assert.equal(preFinalNc1.phase, 'Final');
  const plan = computePostRemainingLeaguesPlan({
    currentWeek: 36,
    comps: { ...comps, NC1: preFinalNc1 },
    maxWeeks: 42
  });
  assert.equal(plan.targetWeek, 38);
});

test('resolveNationalCupMatchForTeam reports PrimeraRonda bye, active tie, and champion states', () => {
  const comps = getDefaultComps();
  const nc7 = buildNationalCupFromLeague(comps.L7, 'NC7', null, 1);
  assert.ok(nc7);

  const byeId = nc7.bracket.byeTeamIds[0];
  const byeTeam = nc7.teams.find((t: any) => t.id === byeId);
  assert.ok(byeTeam);

  const byeSummary = resolveNationalCupMatchForTeam(nc7, byeTeam.name, byeTeam.id);
  assert.ok(byeSummary);
  assert.equal(byeSummary.hasByeThisRound, true);
  assert.equal(byeSummary.alive, true);
  assert.equal(byeSummary.roundMatch, null);

  const prelimMatch = nc7.bracket.PrimeraRonda[0];
  const prelimHome = nc7.teams.find((t: any) => t.id === prelimMatch.hId);
  assert.ok(prelimHome);
  const prelimSummary = resolveNationalCupMatchForTeam(nc7, prelimHome.name, prelimHome.id);
  assert.ok(prelimSummary);
  assert.equal(prelimSummary.hasByeThisRound, false);
  assert.equal(prelimSummary.alive, true);
  assert.equal(prelimSummary.isHome, true);
  assert.ok(prelimSummary.rivalTeam);
});
