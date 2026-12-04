import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORLD_CUP_CYCLE_SEASONS,
  findNextPlayableWeek,
  getCalendarForSeason,
  getCompetitionWeekStatus,
  getNextWorldCupSeason,
  getNextWorldCupSeasonAfter,
  getSemanaCalendario,
  isWorldCupSeason
} from './seasonCalendar';
import {
  computePostRemainingLeaguesPlan,
  getHubCupBadgeMeta,
  isCupDateActiveForWeek,
  isWorldCupActive,
  resolveStandaloneWorldCupResetPlan,
  shouldContinueCupAutoSim
} from './seasonSync';
import { buildOffers } from './career';
import {
  buildSlotSummaries,
  createEmptyRegistry,
  loadSaveSlotsRegistry,
  persistSaveSlotsRegistry,
  saveSlotInRegistry,
  type SaveSlotSnapshot
} from './saveSlots';
import { DEFAULT_SEASON_STATE } from './leagueEngine';
import { resolveAppBackAction } from './backNavigation';

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, String(value));
    },
    removeItem(key: string) {
      data.delete(key);
    }
  };
}

test('World Cup cycle runs exclusively every 4 seasons (Temp. 4, 8, 12...)', () => {
  assert.equal(WORLD_CUP_CYCLE_SEASONS, 4);
  assert.equal(isWorldCupSeason(1), false);
  assert.equal(isWorldCupSeason(2), false);
  assert.equal(isWorldCupSeason(3), false);
  assert.equal(isWorldCupSeason(4), true);
  assert.equal(isWorldCupSeason(5), false);
  assert.equal(isWorldCupSeason(8), true);

  assert.equal(getNextWorldCupSeason(1), 4);
  assert.equal(getNextWorldCupSeason(3), 4);
  assert.equal(getNextWorldCupSeason(4), 4);
  assert.equal(getNextWorldCupSeason(5), 8);
  assert.equal(getNextWorldCupSeasonAfter(4), 8);
  assert.equal(getNextWorldCupSeasonAfter(5), 8);
});

test('getCalendarForSeason and getSemanaCalendario strip MUNDIAL on non-World Cup seasons', () => {
  const s1Week5 = getSemanaCalendario(5, 1);
  assert.ok(s1Week5);
  assert.equal(s1Week5!.fixtures.some((f) => f.competicion === 'MUNDIAL'), false);

  const s1Calendar = getCalendarForSeason(1);
  assert.equal(
    s1Calendar.some((w) => w.fixtures.some((f) => f.competicion === 'MUNDIAL')),
    false
  );

  const s4Week5 = getSemanaCalendario(5, 4);
  assert.ok(s4Week5);
  assert.equal(s4Week5!.fixtures.some((f) => f.competicion === 'MUNDIAL'), true);

  const s4Week42 = getSemanaCalendario(42, 4);
  assert.ok(s4Week42);
  assert.equal(s4Week42!.fixtures.some((f) => f.competicion === 'MUNDIAL'), true);
});

test('getCompetitionWeekStatus and shouldContinueCupAutoSim enforce 4-year cycle vs standalone worldcup mode', () => {
  const activeWcComp = {
    id: 'C2',
    type: 'cup',
    isWorldCup: true,
    inactiveForSeason: false,
    phase: 'groups',
    matchday: 0,
    teams: Array.from({ length: 32 }, (_, i) => ({ id: i + 1, name: `Country ${i + 1}` })),
    showWinner: false
  };
  const dormantWcComp = {
    ...activeWcComp,
    inactiveForSeason: true,
    teams: []
  };

  const offYearStatus = getCompetitionWeekStatus(dormantWcComp, 5, false, { C2: dormantWcComp }, { seasonNumber: 1 });
  assert.equal(offYearStatus.canPlayOrSimulate, false);
  assert.equal(offYearStatus.reason, 'OFF_WEEK');
  assert.match(offYearStatus.badge, /TEMP\. 4/i);

  const wcYearWeek5 = getCompetitionWeekStatus(activeWcComp, 5, false, { C2: activeWcComp }, { seasonNumber: 4 });
  assert.equal(wcYearWeek5.canPlayOrSimulate, true);
  assert.equal(wcYearWeek5.reason, 'IN_WEEK');

  // Standalone World Cup ignores the 42-week calendar lock even on week 1
  const standaloneWeek1 = getCompetitionWeekStatus(activeWcComp, 1, false, { C2: activeWcComp }, {
    seasonNumber: 1,
    ignoreCalendarSchedule: true
  });
  assert.equal(standaloneWeek1.canPlayOrSimulate, true);
  assert.equal(standaloneWeek1.reason, 'IN_WEEK');

  const autoSimStandalone = shouldContinueCupAutoSim({
    cupAutoSim: true,
    activeComp: activeWcComp,
    compView: 'main',
    currentWeek: 1,
    allComps: { C2: activeWcComp },
    seasonNumber: 1,
    ignoreCalendarSchedule: true
  });
  assert.equal(autoSimStandalone.shouldRun, true);
  assert.equal(autoSimStandalone.shouldStop, false);

  const autoSimOffYear = shouldContinueCupAutoSim({
    cupAutoSim: true,
    activeComp: dormantWcComp,
    compView: 'main',
    currentWeek: 5,
    allComps: { C2: dormantWcComp },
    seasonNumber: 1
  });
  assert.equal(autoSimOffYear.shouldRun, false);
  assert.equal(autoSimOffYear.shouldStop, true);
});

test('seasonSync helpers respect dormant World Cup and non-WC seasons', () => {
  const dormantWc = { id: 'C2', type: 'cup', isWorldCup: true, inactiveForSeason: true, teams: [], matchday: 0, phase: 'Inactivo', showWinner: false };
  assert.equal(isWorldCupActive(dormantWc), false);
  assert.equal(isCupDateActiveForWeek({ compId: 'C2', currentWeek: 5, comp: dormantWc, allComps: { C2: dormantWc }, seasonNumber: 1 }), false);

  const badgeOffYear = getHubCupBadgeMeta({ compId: 'C2', comp: dormantWc, seasonNumber: 2 });
  assert.equal(badgeOffYear.label, 'T.4');
  assert.equal(badgeOffYear.isFinished, false);

  const activeWc = {
    id: 'C2',
    type: 'cup',
    isWorldCup: true,
    inactiveForSeason: false,
    teams: Array.from({ length: 32 }, (_, i) => ({ id: i + 1, name: `Nat ${i + 1}` })),
    matchday: 0,
    phase: 'groups',
    showWinner: false
  };
  const nextWeekNonWc = findNextPlayableWeek(4, {
    careerActive: true,
    careerDivisionFinished: true,
    careerPlaysCl: false,
    careerPlaysUel: false,
    careerPlaysWc: false,
    hasWorldCupActive: false,
    seasonNumber: 1
  });
  assert.notEqual(nextWeekNonWc, 5);

  const plan = computePostRemainingLeaguesPlan({
    currentWeek: 40,
    comps: {
      C1: { id: 'C1', type: 'cup', matchday: 12, phase: 'Final', showWinner: false, teams: [{ id: 1 }, { id: 2 }] },
      C3: { id: 'C3', type: 'cup', matchday: 9, phase: 'Terminado', showWinner: true, teams: [{ id: 1 }, { id: 2 }] },
      C2: dormantWc
    },
    careerActive: false,
    careerPlaysCl: false,
    careerPlaysUel: false,
    careerPlaysWc: false
  });
  assert.equal(plan.nextCurrentWeek, 41);
  assert.equal(isWorldCupActive(activeWc), true);
});

test('buildOffers excludes C2 national team offers when target season is not a World Cup year', () => {
  const sampleClub = (id: number, name: string) => ({ id, name, att: 3, opp: 3, def: 3, p: 38, w: 12, d: 10, l: 16, gf: 40, ga: 45, pts: 46 });
  const comps: Record<string, any> = {
    L1: {
      id: 'L1',
      name: 'LaLiga',
      type: 'league',
      teams: Array.from({ length: 20 }, (_, i) => sampleClub(i + 1, `Club1_${i + 1}`)),
      teams2: Array.from({ length: 20 }, (_, i) => sampleClub(100 + i, `Club2_${i + 1}`))
    },
    C2: {
      id: 'C2',
      name: 'Copa del Mundo',
      type: 'cup',
      isWorldCup: true,
      teams: Array.from({ length: 32 }, (_, i) => ({ id: 500 + i, name: `Sel_${i + 1}`, att: 4, opp: 4, def: 4, isFlag: true }))
    }
  };

  const offersSeason1End = buildOffers({
    comps,
    career: { compId: 'L1', div: 1, teamId: 1, tier: 3 },
    reputation: 65,
    performance: { score: 2 },
    objectivesMet: 3,
    isChampion: true,
    isSeasonEnd: true,
    season: 1
  });
  assert.equal(offersSeason1End.some((o) => o.compId === 'C2'), false);

  // End of season 3 -> next season 4 (WC season!)
  const offersSeason3End = buildOffers({
    comps,
    career: { compId: 'L1', div: 1, teamId: 1, tier: 3 },
    reputation: 65,
    performance: { score: 2 },
    objectivesMet: 3,
    isChampion: true,
    isSeasonEnd: true,
    season: 3
  });
  assert.equal(offersSeason3End.some((o) => o.compId === 'C2'), true);
});

test('saveSlots persists gameMode for standalone World Cup and Technical Simulation and backNavigation routes accordingly', () => {
  const storage = createMemoryStorage();
  let reg = createEmptyRegistry();
  const wcSnap: SaveSlotSnapshot = {
    slotId: 1,
    name: 'Mundial 1',
    updatedAt: 1700000100000,
    gameMode: 'worldcup',
    comps: {
      C2: {
        id: 'C2',
        name: 'Copa del Mundo',
        type: 'cup',
        isWorldCup: true,
        phase: 'Cuartos',
        matchday: 4,
        teams: Array.from({ length: 32 }, (_, i) => ({ id: i + 1, name: `Country ${i + 1}` }))
      }
    },
    seasonState: { ...DEFAULT_SEASON_STATE, gameMode: 'worldcup' },
    archive: [],
    career: { active: false },
    pastCareers: [],
    palmares: []
  };
  reg = saveSlotInRegistry(reg, wcSnap);
  persistSaveSlotsRegistry(reg, storage);

  const reloaded = loadSaveSlotsRegistry(storage);
  assert.equal(reloaded.slots[1]?.gameMode, 'worldcup');
  const summaries = buildSlotSummaries(reloaded);
  assert.equal(summaries[0].gameMode, 'worldcup');
  assert.equal(summaries[0].wcPhase, 'Cuartos');

  assert.equal(
    resolveAppBackAction({
      view: 'competition',
      compView: 'main',
      careerTab: 'main',
      gameMode: 'worldcup',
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
    }),
    'goWelcome'
  );
});

test('standalone World Cup allows manual/sim play in all phases and increments edition only after completion', () => {
  const baseWc = {
    id: 'C2',
    type: 'cup',
    isWorldCup: true,
    inactiveForSeason: false,
    season: 1,
    teams: Array.from({ length: 32 }, (_, i) => ({ id: i + 1, name: `Sel ${i + 1}` })),
    showWinner: false
  };

  for (const [phase, matchday] of [
    ['groups', 0],
    ['Octavos', 3],
    ['Cuartos', 4],
    ['Semis', 5],
    ['TercerPuesto', 6],
    ['Final', 7]
  ] as const) {
    const st = getCompetitionWeekStatus({ ...baseWc, phase, matchday }, 1, false, { C2: baseWc }, {
      seasonNumber: 1,
      ignoreCalendarSchedule: true
    });
    assert.equal(st.canPlayOrSimulate, true, `Expected standalone WC phase ${phase} to allow play`);
  }

  const midReset = resolveStandaloneWorldCupResetPlan({
    c2Comp: { ...baseWc, phase: 'Cuartos', matchday: 4, championsHistory: [] },
    currentSeason: 1
  });
  assert.equal(midReset.isCompleted, false);
  assert.equal(midReset.nextEdition, 1);

  const postReset = resolveStandaloneWorldCupResetPlan({
    c2Comp: {
      ...baseWc,
      phase: 'Terminado',
      matchday: 8,
      showWinner: true,
      bracket: { Final: [{ id: 'F1', hId: 1, aId: 2, sh: 2, sa: 1 }] },
      championsHistory: [{ season: 1, champion: { name: 'Sel 1' } }]
    },
    currentSeason: 1
  });
  assert.equal(postReset.isCompleted, true);
  assert.equal(postReset.nextEdition, 2);
});

test('buildOffers blocks C2 offers during active or finished Season 4 World Cup and allows pre-season or Season 3 end pre-contracts', () => {
  const sampleClub = (id: number, name: string) => ({ id, name, att: 3, opp: 3, def: 3, p: 20, w: 12, d: 4, l: 4, gf: 32, ga: 18, pts: 40 });
  const baseComps: Record<string, any> = {
    L1: {
      id: 'L1',
      name: 'LaLiga',
      type: 'league',
      teams: Array.from({ length: 20 }, (_, i) => sampleClub(i + 1, `Club1_${i + 1}`)),
      teams2: Array.from({ length: 20 }, (_, i) => sampleClub(100 + i, `Club2_${i + 1}`))
    },
    C2: {
      id: 'C2',
      name: 'Copa del Mundo',
      type: 'cup',
      isWorldCup: true,
      inactiveForSeason: false,
      phase: 'groups',
      matchday: 0,
      teams: Array.from({ length: 32 }, (_, i) => ({ id: 500 + i, name: `Sel_${i + 1}`, att: 4, opp: 4, def: 4, isFlag: true }))
    }
  };

  // Season 4 Week 10: WC already started (matchday 2) and Season 5 has NO WC -> must NOT offer dead C2 jobs
  const midWcComps = {
    ...baseComps,
    C2: { ...baseComps.C2, matchday: 2, phase: 'groups' }
  };
  const offersS4W10 = buildOffers({
    comps: midWcComps,
    career: { compId: 'L1', div: 1, teamId: 1, tier: 3 },
    reputation: 70,
    performance: { score: 2 },
    objectivesMet: 2,
    isChampion: false,
    isSeasonEnd: false,
    season: 4,
    currentWeek: 10
  });
  assert.equal(offersS4W10.some((o) => o.compId === 'C2'), false);

  // Season 4 Week 2: Preseason before WC starts (matchday 0) -> C2 offer IS allowed for Season 4
  const offersS4W2 = buildOffers({
    comps: baseComps,
    career: { compId: 'L1', div: 1, teamId: 1, tier: 3 },
    reputation: 70,
    performance: { score: 2 },
    objectivesMet: 2,
    isChampion: false,
    isSeasonEnd: false,
    season: 4,
    currentWeek: 2
  });
  const wcS4Offer = offersS4W2.find((o) => o.compId === 'C2');
  assert.ok(wcS4Offer);
  assert.equal(wcS4Offer.targetSeason, 4);

  // Season 3 Week 35 (late season before WC Season 4): C2 pre-contract for Season 4 IS allowed
  const offersS3W35 = buildOffers({
    comps: { ...baseComps, C2: { ...baseComps.C2, inactiveForSeason: true } },
    career: { compId: 'L1', div: 1, teamId: 1, tier: 3 },
    reputation: 70,
    performance: { score: 2 },
    objectivesMet: 2,
    isChampion: false,
    isSeasonEnd: false,
    season: 3,
    currentWeek: 35
  });
  const wcS3Pre = offersS3W35.find((o) => o.compId === 'C2');
  assert.ok(wcS3Pre);
  assert.equal(wcS3Pre.targetSeason, 4);
  assert.equal(wcS3Pre.isEndOfSeason, true);
});
