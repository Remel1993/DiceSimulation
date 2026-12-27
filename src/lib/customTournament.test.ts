import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildCustomClubCatalog,
  buildCustomCompetitionState,
  buildInlineRoundResultView,
  formatHistoryDayLabel,
  getCustomTargetTeamCount,
  isNationalTeamCandidate,
  normalizeCustomClubKey,
  resetCustomCompetitionPreservingTeams,
  resolveCustomTournamentParticipants,
  resolveCustomTournamentResetPlan,
  resolveMatchOutcomeForTeam
} from './customTournament';
import { pushRecord, sanitizeArchive } from './palmaresHelper';
import { generateLeagueSchedule } from './leagueEngine';
import { getCompetitionWeekStatus } from './seasonCalendar';
import { simulateEntireCupToFinish, resolveCupFinalWinnerTeam } from './cupProgression';
import { generateKnockoutBrackets } from './knockoutEngine';
import { buildSlotSummaries, createEmptyRegistry, saveSlotInRegistry } from './saveSlots';
import { restoreCompsSnapshot } from './appBootstrap';
import { resolveAppBackAction } from './backNavigation';
import { createDefaultClubBank } from './clubBank';
import { DEFAULT_SEASON_STATE } from './leagueEngine';

test('customTournament excludes all national teams while retaining clubs with country words', () => {
  assert.equal(isNationalTeamCandidate({ name: 'Argentina', isFlag: true }), true);
  assert.equal(isNationalTeamCandidate({ name: 'Brasil', targetLeague: 'WC' }), true);
  assert.equal(isNationalTeamCandidate({ name: 'Selección de Alemania' }), true);
  assert.equal(isNationalTeamCandidate({ name: 'Estados Unidos' }), true);

  assert.equal(isNationalTeamCandidate({ name: 'Austria Viena', league: 'MI' }), false);
  assert.equal(isNationalTeamCandidate({ name: 'Sporting CP', league: 'MB' }), false);
  assert.equal(isNationalTeamCandidate({ name: 'Real Madrid', league: 'ES' }), false);

  const baseBank = createDefaultClubBank();
  const catalog = buildCustomClubCatalog({
    clubBank: {
      ...baseBank,
      clubs: [
        ...baseBank.clubs,
        {
          id: 'bank-wc-1',
          name: 'Francia',
          code: 'FRA',
          att: 5,
          opp: 5,
          def: 4,
          color1: '#1d4ed8',
          color2: '#ffffff',
          targetLeague: 'WC',
          isFlag: true,
          enabled: true
        } as any,
        {
          id: 'bank-wc-2',
          name: 'Argentina',
          code: 'ARG',
          att: 5,
          opp: 5,
          def: 4,
          color1: '#60a5fa',
          color2: '#ffffff',
          targetLeague: 'ANY',
          enabled: true
        },
        {
          id: 'bank-disabled-club',
          name: 'FC Deshabilitado Test',
          code: 'FCD',
          att: 3,
          opp: 3,
          def: 2,
          color1: '#111111',
          color2: '#eeeeee',
          targetLeague: 'ANY',
          enabled: false
        },
        {
          id: 'bank-active-club',
          name: 'Atlético Banco Test',
          code: 'ABT',
          att: 4,
          opp: 4,
          def: 3,
          color1: '#065f46',
          color2: '#ffffff',
          targetLeague: 'ANY',
          enabled: true
        }
      ]
    }
  });

  const keys = new Set(catalog.map((c) => c.key));
  assert.equal(keys.has(normalizeCustomClubKey('Austria Viena')), true);
  assert.equal(keys.has(normalizeCustomClubKey('Sporting CP')), true);
  assert.equal(keys.has(normalizeCustomClubKey('Atlético Banco Test')), true);
  assert.equal(keys.has(normalizeCustomClubKey('FC Deshabilitado Test')), false);
  assert.equal(keys.has(normalizeCustomClubKey('Francia')), false);
  assert.equal(keys.has(normalizeCustomClubKey('Argentina')), false);
  assert.equal(catalog.some((c) => isNationalTeamCandidate(c)), false);
});

test('selection modes manual, autofill, and mixed produce unique clubs matching target count', () => {
  const catalog = buildCustomClubCatalog({ clubBank: createDefaultClubBank() });
  const manualPicks = catalog.slice(0, 4).map((c) => c.key);

  const manual = resolveCustomTournamentParticipants({
    catalog,
    targetCount: 10,
    selectionMode: 'manual',
    manualKeys: [...manualPicks, manualPicks[0]]
  });
  assert.equal(manual.length, 4);

  const autofill20 = resolveCustomTournamentParticipants({
    catalog,
    targetCount: 20,
    selectionMode: 'autofill',
    allowedSources: ['L1', 'BANK'],
    randomize: true
  });
  assert.equal(autofill20.length, 20);
  assert.equal(new Set(autofill20.map((c) => c.key)).size, 20);
  assert.equal(autofill20.every((c) => c.sourceId === 'L1' || c.sourceId === 'BANK'), true);

  const mixed10 = resolveCustomTournamentParticipants({
    catalog,
    targetCount: 10,
    selectionMode: 'mixed',
    manualKeys: manualPicks,
    allowedSources: ['L2'],
    randomize: false
  });
  assert.equal(mixed10.length, 10);
  assert.equal(new Set(mixed10.map((c) => c.key)).size, 10);
  for (const key of manualPicks) {
    assert.equal(mixed10.some((c) => c.key === key), true);
  }
});

test('custom league10 and league20 initialize proper double round-robin schedules and direct week status', () => {
  const catalog = buildCustomClubCatalog({ clubBank: createDefaultClubBank() });

  for (const format of ['league10', 'league20'] as const) {
    const count = getCustomTargetTeamCount(format);
    const clubs = resolveCustomTournamentParticipants({
      catalog,
      targetCount: count,
      selectionMode: 'autofill',
      randomize: false
    });
    const comp = buildCustomCompetitionState({
      name: `Test ${format}`,
      format,
      selectionMode: 'autofill',
      selectedClubs: clubs,
      userTeamKey: clubs[0].key
    });

    assert.equal(comp.id, 'CUSTOM');
    assert.equal(comp.type, 'league');
    assert.equal(comp.isCustomTournament, true);
    assert.equal(comp.teams.length, count);
    assert.equal(comp.userTeamId, 1);

    const schedule = generateLeagueSchedule(comp.teams);
    assert.equal(schedule.length, (count - 1) * 2);

    const status = getCompetitionWeekStatus(comp, 1, 1, { CUSTOM: comp }, { ignoreCalendarSchedule: true });
    assert.equal(status.canPlayOrSimulate, true);
  }
});

test('groups8 builds 2 groups of 4, crosses A1 vs B2 and B1 vs A2 into Semis, and finishes in 5 stages', () => {
  const catalog = buildCustomClubCatalog({ clubBank: createDefaultClubBank() });
  const clubs = resolveCustomTournamentParticipants({
    catalog,
    targetCount: 8,
    selectionMode: 'autofill',
    randomize: false
  });
  const comp = buildCustomCompetitionState(
    {
      name: 'Torneo Champions Mundial',
      format: 'groups8',
      selectionMode: 'autofill',
      selectedClubs: clubs,
      userTeamKey: clubs[0].key
    },
    { randomize: false }
  );

  assert.equal(comp.phase, 'groups');
  assert.equal(comp.groups.length, 2);
  assert.equal(comp.groupMatchdays, 3);
  assert.deepEqual(comp.groups[0].teamIds, [1, 2, 3, 4]);
  assert.deepEqual(comp.groups[1].teamIds, [5, 6, 7, 8]);

  const seededTeams = comp.teams.map((t: any, idx: number) => ({
    ...t,
    pts: idx < 4 ? 10 - idx : 10 - (idx - 4)
  }));
  const bracket = generateKnockoutBrackets({ ...comp, teams: seededTeams });
  assert.equal(bracket.Octavos, null);
  assert.equal(bracket.Cuartos, null);
  assert.equal(bracket.Semis.length, 2);
  assert.deepEqual(
    bracket.Semis.map((m: any) => [m.hId, m.aId]),
    [
      [1, 6],
      [5, 2]
    ]
  );

  const finished = simulateEntireCupToFinish(comp, 'CUSTOM');
  assert.equal(finished.phase, 'Terminado');
  assert.equal(finished.showWinner, true);
  assert.equal(finished.matchday, 5);
  assert.ok(resolveCupFinalWinnerTeam(finished));
});

test('knockout formats of 4, 8, and 16 clubs simulate cleanly to a champion and preserve teams on reset', () => {
  const catalog = buildCustomClubCatalog({ clubBank: createDefaultClubBank() });

  for (const size of [4, 8, 16] as const) {
    const clubs = resolveCustomTournamentParticipants({
      catalog,
      targetCount: size,
      selectionMode: 'autofill',
      randomize: false
    });
    const comp = buildCustomCompetitionState(
      {
        name: `Copa ${size}`,
        format: 'knockout',
        knockoutSize: size,
        selectionMode: 'autofill',
        selectedClubs: clubs
      },
      { randomize: false }
    );

    const expectedInitialPhase = size === 16 ? 'Octavos' : size === 8 ? 'Cuartos' : 'Semis';
    assert.equal(comp.phase, expectedInitialPhase);

    const finished = simulateEntireCupToFinish(comp, 'CUSTOM');
    assert.equal(finished.phase, 'Terminado');
    assert.equal(finished.showWinner, true);
    const champion = resolveCupFinalWinnerTeam(finished);
    assert.ok(champion);

    const reset = resetCustomCompetitionPreservingTeams(
      { ...finished, championsHistory: [{ season: 1, champion: champion.name }] },
      2,
      { randomize: false }
    );
    assert.equal(reset.season, 2);
    assert.equal(reset.matchday, 0);
    assert.equal(reset.phase, expectedInitialPhase);
    assert.equal(reset.showWinner, false);
    assert.equal(reset.teams.length, size);
    assert.equal(reset.teams.every((t: any) => t.p === 0 && t.pts === 0), true);
    assert.equal(reset.championsHistory.length, 1);
  }
});

test('saveSlots, appBootstrap restore, and backNavigation support custom gameMode', () => {
  const catalog = buildCustomClubCatalog({ clubBank: createDefaultClubBank() });
  const clubs = resolveCustomTournamentParticipants({
    catalog,
    targetCount: 8,
    selectionMode: 'autofill',
    randomize: false
  });
  const customComp = buildCustomCompetitionState({
    name: 'Supercopa Elite',
    format: 'groups8',
    selectionMode: 'autofill',
    selectedClubs: clubs
  });

  let reg = createEmptyRegistry();
  reg = saveSlotInRegistry(reg, {
    slotId: 1,
    name: 'Supercopa Elite',
    updatedAt: 1700000100000,
    gameMode: 'custom',
    comps: { CUSTOM: customComp },
    seasonState: { ...DEFAULT_SEASON_STATE, gameMode: 'custom' },
    archive: [],
    career: { active: false },
    pastCareers: [],
    palmares: []
  });

  const summary = buildSlotSummaries(reg)[0];
  assert.equal(summary.isEmpty, false);
  assert.equal(summary.gameMode, 'custom');
  assert.equal(summary.customCompName, 'Supercopa Elite');
  assert.equal(summary.customFormat, 'groups8');

  const restored = restoreCompsSnapshot({ CUSTOM: customComp }, {}, null, 1, 'custom');
  assert.equal(restored.CUSTOM?.id, 'CUSTOM');
  assert.equal(restored.CUSTOM?.isCustomTournament, true);
  assert.equal(restored.CUSTOM?.teams?.length, 8);

  const backAction = resolveAppBackAction({
    view: 'competition',
    compView: 'main',
    careerTab: 'main',
    gameMode: 'custom',
    isChampionModalOpen: false,
    showChampionsHistory: false,
    showNewsModal: false,
    resetConfirmModal: false,
    hasEliminatedModal: false,
    isSeasonCalendarOpen: false,
    hasSimulationInjuryAlert: false,
    hasCareerReview: false,
    hasSelectedArchiveEntry: false,
    showExitConfirmModal: false,
    activeStackCount: 0
  });
  assert.equal(backAction, 'goWelcome');
});

test('inline round result summary resolves user outcome, penalties, labels, and bounds', () => {
  assert.equal(buildInlineRoundResultView([], 0, 1), null);
  assert.equal(formatHistoryDayLabel(4), 'Jornada 4');
  assert.equal(formatHistoryDayLabel('Semis'), 'Semis');

  const history = [
    {
      day: 'Gran Final',
      results: [{ hId: 10, aId: 20, sh: 1, sa: 1, penH: 3, penA: 5 }]
    },
    {
      day: 3,
      results: [
        { hId: 30, aId: 40, sh: 0, sa: 2 },
        { hId: 10, aId: 50, sh: 2, sa: 1 },
        { hId: 60, aId: 70, sh: 1, sa: 1 }
      ]
    }
  ];

  // Penalty shootout away victory for user team 20
  const finalView = buildInlineRoundResultView(history, 0, 20);
  assert.ok(finalView);
  assert.equal(finalView.roundLabel, 'Gran Final');
  assert.equal(finalView.userOutcome, 'W');
  assert.equal(finalView.otherMatches.length, 0);

  // Penalty shootout home defeat for user team 10
  assert.equal(resolveMatchOutcomeForTeam(history[0].results[0], 10), 'L');

  // League round splits user match first and preserves remaining matches
  const round3View = buildInlineRoundResultView(history, 1, 10);
  assert.ok(round3View);
  assert.equal(round3View.roundLabel, 'Jornada 3');
  assert.deepEqual(round3View.userMatch, { hId: 10, aId: 50, sh: 2, sa: 1 });
  assert.equal(round3View.userOutcome, 'W');
  assert.equal(round3View.otherMatches.length, 2);

  // Out-of-bounds offset clamps cleanly and missing user match leaves allMatches in otherMatches
  const noUserView = buildInlineRoundResultView(history, 99, 999);
  assert.ok(noUserView);
  assert.equal(noUserView.roundLabel, 'Jornada 3');
  assert.equal(noUserView.userMatch, null);
  assert.equal(noUserView.userOutcome, null);
  assert.equal(noUserView.otherMatches.length, 3);
});

test('custom league reset plan increments season even after closing champion modal and preserves all editions', () => {
  const catalog = buildCustomClubCatalog({ clubBank: createDefaultClubBank() });
  const clubs = resolveCustomTournamentParticipants({
    catalog,
    targetCount: 10,
    selectionMode: 'autofill',
    randomize: false
  });
  const baseComp = buildCustomCompetitionState({
    name: 'Liga Custom Test',
    format: 'league10',
    selectionMode: 'autofill',
    selectedClubs: clubs
  });

  // Unfinished mid-season reset keeps current season
  const midSeasonPlan = resolveCustomTournamentResetPlan({ ...baseComp, matchday: 5, showWinner: false });
  assert.equal(midSeasonPlan.isCompleted, false);
  assert.equal(midSeasonPlan.nextSeason, 1);

  // Finished league with showWinner=false (user closed modal before clicking Nueva Edición) MUST advance season
  const finishedClosedModal = {
    ...baseComp,
    season: 1,
    matchday: 18,
    showWinner: false,
    championsHistory: [{ season: 1, champion: { id: 1, name: clubs[0].name, pts: 45, gf: 30, ga: 10 }, runnerUp: null, records: { topScoring: { name: clubs[0].name, value: 30 }, bestDefense: { name: clubs[0].name, value: 10 }, bestGoalDiff: { name: clubs[0].name, value: 20 }, mostWins: { name: clubs[0].name, value: 14 } } }]
  };
  const closedPlan = resolveCustomTournamentResetPlan(finishedClosedModal);
  assert.equal(closedPlan.isCompleted, true);
  assert.equal(closedPlan.nextSeason, 2);

  // Resetting preserves championsHistory and stores previousStandings
  const season2 = resetCustomCompetitionPreservingTeams(finishedClosedModal, closedPlan.nextSeason);
  assert.equal(season2.season, 2);
  assert.equal(season2.matchday, 0);
  assert.equal(season2.championsHistory.length, 1);
  assert.ok(Array.isArray(season2.previousStandings) && season2.previousStandings.length === 10);

  // Even if season counter lagged behind history, maxHistorySeason + 1 guarantees no overwrite
  const laggingComp = {
    ...baseComp,
    season: 1,
    matchday: 0,
    showWinner: false,
    championsHistory: [
      { season: 3, champion: { id: 3, name: clubs[2].name } },
      { season: 2, champion: { id: 2, name: clubs[1].name } },
      { season: 1, champion: { id: 1, name: clubs[0].name } }
    ]
  };
  assert.equal(resolveCustomTournamentResetPlan(laggingComp).nextSeason, 4);

  // pushRecord deduplicates by season and keeps descending order up to 10
  let hist: any[] = [];
  for (let s = 1; s <= 5; s++) {
    hist = pushRecord({
      season: s,
      type: 'league',
      champion: { id: s, name: clubs[s - 1].name, pts: 40 + s, gf: 30, ga: 10 },
      runnerUp: null,
      records: {
        topScoring: { name: clubs[s - 1].name, value: 30 },
        bestDefense: { name: clubs[s - 1].name, value: 10 },
        bestGoalDiff: { name: clubs[s - 1].name, value: 20 },
        mostWins: { name: clubs[s - 1].name, value: 13 }
      }
    }, hist);
  }
  assert.equal(hist.length, 5);
  assert.deepEqual(hist.map((r) => r.season), [5, 4, 3, 2, 1]);
  // Re-recording season 5 replaces rather than duplicating
  hist = pushRecord({ ...hist[0], champion: { ...hist[0].champion, pts: 55 } }, hist);
  assert.equal(hist.length, 5);
  assert.equal(hist[0].champion.pts, 55);

  // sanitizeArchive preserves every season for CUSTOM leagues (same as C1/C2/C3)
  const sanitized = sanitizeArchive([
    { id: 'cust-s1', compId: 'CUSTOM', name: 'Liga Custom', type: 'league', div: 1, season: 1, winner: { name: 'Equipo A' } },
    { id: 'cust-s2', compId: 'CUSTOM', name: 'Liga Custom', type: 'league', div: 1, season: 2, winner: { name: 'Equipo B' } },
    { id: 'cust-s3', compId: 'CUSTOM', name: 'Liga Custom', type: 'league', div: 1, season: 3, winner: { name: 'Equipo C' } }
  ]);
  assert.equal(sanitized.length, 3);
  assert.deepEqual(sanitized.map((e) => e.season), [3, 2, 1]);
});



