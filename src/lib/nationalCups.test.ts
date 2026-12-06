import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDefaultComps,
  generateKnockoutBrackets,
  buildUELKnockout
} from './knockoutEngine';
import { simulateSingleCupStage, simulateEntireCupToFinish } from './cupProgression';
import { syncChampionsRepescadosToUEL } from './championsSanitizer';
import {
  NATIONAL_CUP_IDS,
  NATIONAL_CUP_CONFIGS,
  NATIONAL_CUP_MATCH_WEEKS,
  NATIONAL_CUP_PRELIM_MATCH_WEEKS,
  buildNationalCupFromLeague,
  getNationalCupIdForLeague,
  getNationalCupMatchWeeks,
  hasNationalCupPrelimRound,
  resolveNationalCupMatchForTeam
} from './nationalCups';
import {
  getCompetitionWeekStatus,
  getExpectedCupMatchdayForWeek,
  isNationalCupMatchWeek,
  findNextPlayableWeek
} from './seasonCalendar';
import {
  computePostRemainingLeaguesPlan,
  isCupDateActiveForWeek,
  isGlobalSeasonComplete,
  hasPlayableUserMatchInNationalCup,
  isUserPendingNationalCupInWeek,
  syncNationalCupToWeekSafe
} from './seasonSync';

test('all 8 domestic cups replicate authentic entry rounds, tie counts, and zero early Div1 vs Div1 clashes', () => {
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
    assert.equal(cup.matchday, 0);

    const expectedTotal = league.teams.length + league.teams2.length + league.teams3.length;
    assert.equal(cup.teams.length, expectedTotal, `${ncId} must include all 3 divisions`);

    const ids = new Set(cup.teams.map((t: any) => t.id));
    assert.equal(ids.size, cup.teams.length, `${ncId} must assign unique IDs across divisions`);

    const teamById = new Map<number, any>(cup.teams.map((t: any) => [t.id, t]));
    const firstStageKey = hasNationalCupPrelimRound(ncId) ? 'RondaPreliminar' : 'PrimeraRonda';
    assert.equal(cup.phase, firstStageKey);

    const firstMatches: any[] = cup.bracket[firstStageKey] || [];
    for (const m of firstMatches) {
      const home = teamById.get(m.hId);
      const away = teamById.get(m.aId);
      assert.ok(home && away);
      assert.ok(
        home.originDiv >= away.originDiv,
        `${ncId}: lower-division club (${home.name} div ${home.originDiv}) must host higher-division (${away.name} div ${away.originDiv})`
      );
      if (ncId !== 'NC2' && ncId !== 'NC3' && ncId !== 'NC6') {
        assert.ok(
          !(home.originDiv === 1 && away.originDiv === 1),
          `${ncId}: Round 1 must avoid Div 1 vs Div 1 clashes (${home.name} vs ${away.name})`
        );
      }
    }

    if (ncId === 'NC1') {
      assert.equal(firstMatches.length, 28, 'Copa del Rey PrimeraRonda has 28 ties');
      assert.equal((cup.bracket.byeTeamIds || []).length, 4, 'Copa del Rey grants Top 4 Supercopa bye');
      for (const id of cup.bracket.byeTeamIds || []) {
        assert.equal(teamById.get(id)?.originDiv, 1);
      }
    } else if (ncId === 'NC2') {
      assert.equal(firstMatches.length, 20, 'Coppa Italia RondaPreliminar has 20 Serie B vs C ties');
      assert.equal((cup.bracket.octavosByeTeamIds || []).length, 8, 'Coppa Italia seeds Top 8 Serie A directly to Octavos');
      for (const m of firstMatches) {
        assert.equal(teamById.get(m.hId)?.originDiv, 3);
        assert.equal(teamById.get(m.aId)?.originDiv, 2);
      }
    } else if (ncId === 'NC3') {
      assert.equal(firstMatches.length, 10, 'FA Cup RondaPreliminar has 10 League One ties');
      for (const m of firstMatches) {
        assert.equal(teamById.get(m.hId)?.originDiv, 3);
        assert.equal(teamById.get(m.aId)?.originDiv, 3);
      }
      assert.equal((cup.bracket.byeTeamIds || []).length, 14, 'FA Cup exempts Top 14 Premier League clubs to 1/16');
    } else if (ncId === 'NC6') {
      assert.equal(firstMatches.length, 8, 'Coupe de France RondaPreliminar has 8 National ties');
      for (const m of firstMatches) {
        assert.equal(teamById.get(m.hId)?.originDiv, 3);
        assert.equal(teamById.get(m.aId)?.originDiv, 3);
      }
      assert.equal((cup.bracket.byeTeamIds || []).length, 18, 'Coupe de France exempts all 18 Ligue 1 clubs to 1/16');
    } else {
      // NC4, NC5, NC7, NC8 (54 clubs)
      assert.equal(firstMatches.length, 22, `${ncId} PrimeraRonda has 22 ties`);
      assert.equal((cup.bracket.byeTeamIds || []).length, 10, `${ncId} grants Top 10 Div1 clubs bye to 1/16`);
    }
  }
});

test('all 8 domestic cups progress cleanly to Terminado with seeded bracket separation', () => {
  const comps = getDefaultComps();

  for (const ncId of NATIONAL_CUP_IDS) {
    let cup = comps[ncId];
    const validTeamIds = new Set<number>(cup.teams.map((t: any) => t.id));
    const hasPrelim = hasNationalCupPrelimRound(ncId);

    if (hasPrelim) {
      cup = simulateSingleCupStage(cup, ncId);
      assert.equal(cup.phase, 'PrimeraRonda');
      assert.equal(cup.matchday, 1);

      if (ncId === 'NC2') {
        assert.equal(cup.bracket.PrimeraRonda.length, 16, 'Coppa Italia PrimeraRonda has 16 ties');
      } else if (ncId === 'NC3') {
        assert.equal(cup.bracket.PrimeraRonda.length, 18, 'FA Cup PrimeraRonda has 18 ties');
      } else if (ncId === 'NC6') {
        assert.equal(cup.bracket.PrimeraRonda.length, 14, 'Coupe de France PrimeraRonda has 14 ties');
        const tMap = new Map<number, any>(cup.teams.map((t: any) => [t.id, t]));
        for (const m of cup.bracket.PrimeraRonda) {
          assert.notEqual(tMap.get(m.hId)?.originDiv, 1, 'Coupe de France PrimeraRonda has no Ligue 1');
          assert.notEqual(tMap.get(m.aId)?.originDiv, 1, 'Coupe de France PrimeraRonda has no Ligue 1');
        }
      }
    }

    // Advance PrimeraRonda -> Dieciseisavos
    cup = simulateSingleCupStage(cup, ncId);
    assert.equal(cup.phase, 'Dieciseisavos');

    if (ncId === 'NC2') {
      // Coppa Italia: 16 PrimeraRonda winners -> 8 Dieciseisavos ties -> 8 survivors visit Top 8 Serie A in Octavos
      assert.equal(cup.bracket.Dieciseisavos.length, 8);
      cup = simulateSingleCupStage(cup, ncId);
      assert.equal(cup.phase, 'Octavos');
      assert.equal(cup.bracket.Octavos.length, 8);
      const tMap = new Map<number, any>(cup.teams.map((t: any) => [t.id, t]));
      for (const m of cup.bracket.Octavos) {
        assert.ok(cup.bracket.octavosByeTeamIds.includes(m.hId), 'Coppa Italia Top 8 Serie A host Octavos');
        assert.equal(tMap.get(m.hId)?.originDiv, 1);
      }
      // Top 2 seeds sit in opposite halves of Octavos (slots 0..3 vs 4..7)
      const [s1, s2] = cup.bracket.octavosByeTeamIds;
      const idx1 = cup.bracket.Octavos.findIndex((m: any) => m.hId === s1);
      const idx2 = cup.bracket.Octavos.findIndex((m: any) => m.hId === s2);
      assert.notEqual(Math.floor(idx1 / 4), Math.floor(idx2 / 4), 'Coppa Italia #1 and #2 sit in opposite halves');
    } else {
      assert.equal(cup.bracket.Dieciseisavos.length, 16);
      const byeIds: number[] = cup.bracket.byeTeamIds || [];
      if (byeIds.length >= 2) {
        const s1 = byeIds[0];
        const s2 = byeIds[1];
        const idx1 = cup.bracket.Dieciseisavos.findIndex((m: any) => m.hId === s1 || m.aId === s1);
        const idx2 = cup.bracket.Dieciseisavos.findIndex((m: any) => m.hId === s2 || m.aId === s2);
        assert.ok(idx1 !== -1 && idx2 !== -1 && idx1 !== idx2);
        assert.notEqual(Math.floor(idx1 / 8), Math.floor(idx2 / 8), `${ncId}: #1 and #2 cannot meet before Final`);
      }

      cup = simulateSingleCupStage(cup, ncId);
      assert.equal(cup.phase, 'Octavos');
      assert.equal(cup.bracket.Octavos.length, 8);
    }

    const octavosIds = new Set<number>();
    for (const m of cup.bracket.Octavos) {
      assert.ok(validTeamIds.has(m.hId) && validTeamIds.has(m.aId));
      assert.notEqual(m.hId, m.aId);
      octavosIds.add(m.hId);
      octavosIds.add(m.aId);
    }
    assert.equal(octavosIds.size, 16, `${ncId} Octavos must have 16 distinct club IDs`);

    const finished = simulateEntireCupToFinish(cup, ncId);
    assert.equal(finished.phase, 'Terminado');
    assert.equal(finished.matchday, hasPrelim ? 7 : 6);
    assert.equal(finished.showWinner, true);
    const finalMatch = finished.bracket.Final[0];
    assert.ok(finalMatch.sh !== null && finalMatch.sa !== null);
    assert.ok(validTeamIds.has(finalMatch.hId) && validTeamIds.has(finalMatch.aId));
  }
});

test('National Cup week schedule differentiates 7-round (Week 4 prelim) vs 6-round (Week 6 start) cups', () => {
  assert.deepEqual([...NATIONAL_CUP_MATCH_WEEKS], [6, 12, 19, 26, 33, 38]);
  assert.deepEqual([...NATIONAL_CUP_PRELIM_MATCH_WEEKS], [4, 6, 12, 19, 26, 33, 38]);
  assert.deepEqual([...getNationalCupMatchWeeks('NC2')], [4, 6, 12, 19, 26, 33, 38]);
  assert.deepEqual([...getNationalCupMatchWeeks('NC1')], [6, 12, 19, 26, 33, 38]);

  const comps = getDefaultComps();
  const nc7 = comps.NC7; // 6 rounds (starts W6)
  const nc2 = comps.NC2; // 7 rounds (starts W4)

  // Week 4: active ONLY for NC2/NC3/NC6, inactive for NC1/NC4/NC5/NC7/NC8
  assert.equal(isNationalCupMatchWeek(4, 'NC2'), true);
  assert.equal(isNationalCupMatchWeek(4, 'NC7'), false);
  assert.equal(getExpectedCupMatchdayForWeek('NC2', 4), 1);
  assert.equal(getExpectedCupMatchdayForWeek('NC7', 4), null);
  assert.equal(isCupDateActiveForWeek({ compId: 'NC2', currentWeek: 4, comp: nc2, allComps: comps }), true);
  assert.equal(isCupDateActiveForWeek({ compId: 'NC7', currentWeek: 4, comp: nc7, allComps: comps }), false);
  assert.equal(getCompetitionWeekStatus(nc2, 4, false, comps).canPlayOrSimulate, true);
  assert.equal(getCompetitionWeekStatus(nc7, 4, false, comps).canPlayOrSimulate, false);

  // findNextPlayableWeek respects careerNcId on Week 3 -> Week 4
  assert.equal(
    findNextPlayableWeek(3, { careerActive: true, careerDivisionFinished: true, careerPlaysNc: true, careerNcId: 'NC2' }),
    4
  );
  assert.equal(
    findNextPlayableWeek(3, { careerActive: true, careerDivisionFinished: true, careerPlaysNc: true, careerNcId: 'NC1' }),
    6
  );

  // On Week 6: active for NC7
  assert.equal(isNationalCupMatchWeek(6, 'NC7'), true);
  assert.equal(getExpectedCupMatchdayForWeek('NC7', 6), 1);
  assert.equal(isCupDateActiveForWeek({ compId: 'NC7', currentWeek: 6, comp: nc7, allComps: comps }), true);
  assert.equal(getCompetitionWeekStatus(nc7, 6, false, comps).canPlayOrSimulate, true);

  // Catch-up on Week 8 if Week 6 was not played yet
  assert.equal(getCompetitionWeekStatus(nc7, 8, false, comps).canPlayOrSimulate, true);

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

test('resolveNationalCupMatchForTeam reports PrimeraRonda bye, active tie, and exempt states', () => {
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
  assert.equal(byeSummary.exemptUntilPhase, 'Dieciseisavos');

  const prelimMatch = nc7.bracket.PrimeraRonda[0];
  const prelimHome = nc7.teams.find((t: any) => t.id === prelimMatch.hId);
  assert.ok(prelimHome);
  const prelimSummary = resolveNationalCupMatchForTeam(nc7, prelimHome.name, prelimHome.id);
  assert.ok(prelimSummary);
  assert.equal(prelimSummary.hasByeThisRound, false);
  assert.equal(prelimSummary.alive, true);
  assert.equal(prelimSummary.isHome, true);
  assert.ok(prelimSummary.rivalTeam);

  // Coppa Italia Top 8 Serie A reports exemptUntilPhase: 'Octavos'
  const nc2 = buildNationalCupFromLeague(comps.L2, 'NC2', null, 1);
  assert.ok(nc2);
  const octByeId = nc2.bracket.octavosByeTeamIds[0];
  const octByeTeam = nc2.teams.find((t: any) => t.id === octByeId);
  const octByeSummary = resolveNationalCupMatchForTeam(nc2, octByeTeam.name, octByeTeam.id);
  assert.ok(octByeSummary);
  assert.equal(octByeSummary.hasByeThisRound, true);
  assert.equal(octByeSummary.exemptUntilPhase, 'Octavos');
});

test('Champions League Octavos seeds group winners across bracket halves, grants Leg 2 home, and preserves World Cup cross-pairing', () => {
  const comps = getDefaultComps();
  const c1 = comps.C1;

  // Give groups deterministic standings where group index 0..7 winners have descending points
  const updatedC1Teams = c1.teams.map((t: any) => ({ ...t }));
  const tById = new Map<number, any>(updatedC1Teams.map((t: any) => [t.id, t]));
  c1.groups.forEach((g: any, gIdx: number) => {
    const gTeams = g.teamIds.map((id: number) => tById.get(id));
    gTeams.forEach((gt: any, pos: number) => {
      if (pos === 0) {
        gt.pts = 18 - gIdx;
        gt.gf = 15 - gIdx;
        gt.ga = 2;
      } else if (pos === 1) {
        gt.pts = 10;
        gt.gf = 8;
        gt.ga = 6;
      } else {
        gt.pts = 4 - pos;
        gt.gf = 3;
        gt.ga = 9;
      }
    });
  });

  const c1Bracket = generateKnockoutBrackets({ ...c1, id: 'C1', teams: updatedC1Teams });
  assert.ok(c1Bracket && Array.isArray(c1Bracket.Octavos) && c1Bracket.Octavos.length === 8);

  const winners = c1.groups.map((g: any) => g.teamIds[0]);
  const winner1Id = winners[0];
  const winner2Id = winners[1];

  // Winners sit in aId (Leg 2 at home)
  for (const m of c1Bracket.Octavos) {
    assert.ok(winners.includes(m.aId), 'C1 group winner must be aId for Leg 2 home advantage');
    assert.ok(!winners.includes(m.hId), 'C1 runner-up must be hId');
    const wTeam = tById.get(m.aId);
    const rTeam = tById.get(m.hId);
    const wGroup = c1.groups.find((g: any) => g.teamIds.includes(m.aId));
    const rGroup = c1.groups.find((g: any) => g.teamIds.includes(m.hId));
    assert.notEqual(wGroup?.name, rGroup?.name, 'C1 Octavos must avoid same-group teams');
    if (wTeam?.league && rTeam?.league) {
      assert.notEqual(wTeam.league, rTeam.league, 'C1 Octavos must avoid same-league clash when solvable');
    }
  }

  // #1 and #2 group winners are in opposite halves (0..3 vs 4..7)
  const slot1 = c1Bracket.Octavos.findIndex((m: any) => m.aId === winner1Id);
  const slot2 = c1Bracket.Octavos.findIndex((m: any) => m.aId === winner2Id);
  assert.notEqual(Math.floor(slot1 / 4), Math.floor(slot2 / 4), 'C1 #1 and #2 group winners cannot meet before Final');

  // World Cup (C2) preserves classic O1: 1A vs 2B, O2: 1B vs 2A
  const c2 = comps.C2;
  const c2Teams = c2.teams.map((t: any) => ({ ...t }));
  const c2Map = new Map<number, any>(c2Teams.map((t: any) => [t.id, t]));
  c2.groups.forEach((g: any) => {
    g.teamIds.forEach((id: number, pos: number) => {
      const tm = c2Map.get(id);
      if (tm) {
        tm.pts = 9 - pos * 3;
        tm.gf = 6 - pos;
        tm.ga = pos;
      }
    });
  });
  const wcBracket = generateKnockoutBrackets({ ...c2, id: 'C2', isWorldCup: true, teams: c2Teams });
  assert.equal(wcBracket.Octavos[0].hId, c2.groups[0].teamIds[0]);
  assert.equal(wcBracket.Octavos[0].aId, c2.groups[1].teamIds[1]);
  assert.equal(wcBracket.Octavos[1].hId, c2.groups[1].teamIds[0]);
  assert.equal(wcBracket.Octavos[1].aId, c2.groups[0].teamIds[1]);
});

test('Europa League Dieciseisavos separates same-league clubs across halves and seeds UCL repescados', () => {
  const comps = getDefaultComps();
  const c3 = buildUELKnockout(comps);
  assert.equal(c3.bracket.Dieciseisavos.length, 8);

  const tMap = new Map<number, any>(c3.teams.map((t: any) => [t.id, t]));
  const fifthTeams = [1, 3, 5, 7, 9, 11, 13, 15].map((id) => tMap.get(id)).sort((a, b) => (b.att + b.opp + b.def) - (a.att + a.opp + a.def));
  const bestFifthId = fifthTeams[0].id;
  const secondFifthId = fifthTeams[1].id;

  const slot1 = c3.bracket.Dieciseisavos.findIndex((m: any) => m.aId === bestFifthId);
  const slot2 = c3.bracket.Dieciseisavos.findIndex((m: any) => m.aId === secondFifthId);
  assert.notEqual(Math.floor(slot1 / 4), Math.floor(slot2 / 4), 'UEL #1 and #2 5º clubs sit in opposite halves');

  for (const m of c3.bracket.Dieciseisavos) {
    const home = tMap.get(m.hId);
    const away = tMap.get(m.aId);
    assert.ok(home && away);
    assert.notEqual(home.league, away.league, 'UEL Dieciseisavos avoids same-league clashes');
  }

  // Simulate C1 group stage completion (6 matchdays) and sync repescados into C3 Octavos
  let c1Done = comps.C1;
  for (let md = 0; md < 6; md++) {
    c1Done = simulateSingleCupStage(c1Done, 'C1');
  }
  assert.equal(c1Done.phase, 'Octavos');
  const syncedC3 = syncChampionsRepescadosToUEL(c1Done, c3);
  assert.equal(syncedC3.bracket.Octavos.length, 8);
  const repIds = new Set(syncedC3.bracket.Octavos.map((m: any) => m.aId));
  assert.equal(repIds.size, 8, 'All 8 UCL 3rd-place clubs occupy distinct Octavos aId slots');
});

test('syncNationalCupToWeekSafe advances through user byes and stops before user live ties without auto-simulation', () => {
  const comps = getDefaultComps();
  const nc1 = buildNationalCupFromLeague(comps.L1, 'NC1', null, 1);
  assert.ok(nc1);

  const byeId = nc1.bracket.byeTeamIds[0];
  const byeTeam = nc1.teams.find((t: any) => t.id === byeId);
  assert.ok(byeTeam);

  // On Week 6 (targetMatchday = 1), Supercopa team has bye in PrimeraRonda -> not pending on W6
  assert.equal(
    isUserPendingNationalCupInWeek({
      ncComp: nc1,
      ncId: 'NC1',
      currentWeek: 6,
      careerActive: true,
      detached: false,
      teamName: byeTeam.name,
      teamId: byeTeam.id
    }),
    false
  );

  // If simulation reaches Week 12 (targetMatchday = 2) while cup is still at matchday 0,
  // syncNationalCupToWeekSafe simulates PrimeraRonda (bye) and STOPS at Dieciseisavos (matchday 1)!
  const syncedW12 = syncNationalCupToWeekSafe({
    cup: nc1,
    ncId: 'NC1',
    targetMatchday: 2,
    userTeamName: byeTeam.name,
    userTeamId: byeTeam.id,
    simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
  });
  assert.equal(syncedW12.changed, true);
  assert.equal(syncedW12.stoppedForUserMatch, true);
  assert.equal(syncedW12.cup.matchday, 1);
  assert.equal(syncedW12.cup.phase, 'Dieciseisavos');
  assert.equal(
    hasPlayableUserMatchInNationalCup(syncedW12.cup, byeTeam.name, byeTeam.id),
    true
  );
  assert.equal(
    isUserPendingNationalCupInWeek({
      ncComp: syncedW12.cup,
      ncId: 'NC1',
      currentWeek: 12,
      careerActive: true,
      detached: false,
      teamName: byeTeam.name,
      teamId: byeTeam.id
    }),
    true
  );

  // Calling again at W12 must NOT auto-simulate the user's Dieciseisavos tie
  const syncedAgain = syncNationalCupToWeekSafe({
    cup: syncedW12.cup,
    ncId: 'NC1',
    targetMatchday: 2,
    userTeamName: byeTeam.name,
    userTeamId: byeTeam.id,
    simulateStage: (cupState, id, override) => simulateSingleCupStage(cupState, id, null, override)
  });
  assert.equal(syncedAgain.changed, false);
  assert.equal(syncedAgain.stoppedForUserMatch, true);
  assert.equal(syncedAgain.cup.matchday, 1);

  // Eliminated user preserves exact eliminatedPhaseKey even after tournament finishes
  const round1Match = nc1.bracket.PrimeraRonda[0];
  const r1Home = nc1.teams.find((t: any) => t.id === round1Match.hId);
  const r1Away = nc1.teams.find((t: any) => t.id === round1Match.aId);
  assert.ok(r1Home && r1Away);
  assert.equal(
    isUserPendingNationalCupInWeek({
      ncComp: nc1,
      ncId: 'NC1',
      currentWeek: 6,
      careerActive: true,
      detached: false,
      teamName: r1Home.name,
      teamId: r1Home.id
    }),
    true
  );

  const finishedCup = simulateEntireCupToFinish(nc1, 'NC1');
  const sumHome = resolveNationalCupMatchForTeam(finishedCup, r1Home.name, r1Home.id);
  const sumAway = resolveNationalCupMatchForTeam(finishedCup, r1Away.name, r1Away.id);
  const loserSummary = sumHome?.eliminatedPhaseKey === 'PrimeraRonda' ? sumHome : sumAway;
  assert.equal(loserSummary?.eliminated, true);
  assert.equal(loserSummary?.eliminatedPhaseKey, 'PrimeraRonda');
});

