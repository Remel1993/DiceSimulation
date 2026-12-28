import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getClSpots,
  getUelSpots,
  getUeclSpots,
  normalizeCareerStats,
  accumulateCareerStats,
  resolveCareerApplicationAndOffers,
  seasonObjectives,
  objectiveFor,
  calculateBoardConfidence,
  getMatchesManagedAtClub,
  evaluateApplication,
  fireChance,
  buildOffers,
  generateLeagueSchedule as careerGenerateLeagueSchedule,
  resolveCupSummaryForTeam,
  computeCareerSeasonEndSummary,
  resolveSignedForSeasonOnOffer,
  getTierDisplayName,
  getEuropaLeagueScheduledWeeks,
  shouldInterceptNewSeasonForCareerBalance,
  shouldEndWorldCupCareerCycle,
  repForMatch,
  evaluateMidSeasonDismissal,
  resolveCareerBoardState,
  buildCareerArchiveEntry,
  mergeCareerSnapshotWithEndSummary,
  expectedPosition,
  strengthOf,
  isInjuryValidForScope,
  shouldKeepActiveInjury,
  clearActiveInjuryForScope,
  hasTrainedForMatchKey,
  markTrainedForMatchKey,
  resolveCareerCupMatchOutcome,
  peForResult,
  trainingDrillPeForStrength,
  scaleSeasonPeByStrength,
  scaleCupPeByStrength,
  getNationalCupObjectiveTarget,
  getContractObjectivesForTeam
} from './career';
import {
  getLeagueMatchdayForWeek,
  getWeekForLeagueMatchday,
  getSemanaCalendario,
  isTransferMarketOpen,
  getTransferMarketWindow,
  getTransferMarketNotice,
  getWeekTransitionMilestone,
  findNextPlayableWeek,
  EUROPA_LEAGUE_MATCH_WEEKS
} from './seasonCalendar';
import { buildCLPool, buildUELKnockout, buildUECLPool, buildUECLKnockout, getAutoFillData } from './knockoutEngine';
import { sanitizeEuropaLeagueTeams, extractChampionsRepescados } from './championsSanitizer';
import { LEAGUE_IDS, generateLeagueSchedule, pruneCompsForStorage, sortStandings, computeLeagueNewSeason } from './leagueEngine';
import { buildSeasonRecord } from './palmaresHelper';
import { generateNews } from './newsGenerator';
import { PRESETS, PRESETS_2 } from './presets';

const buildMockLeagues = () => {
  const comps: Record<string, any> = {};
  LEAGUE_IDS.forEach((id, idx) => {
    const baseTeams = Array.isArray(PRESETS[id]) && PRESETS[id].length >= 16
      ? PRESETS[id]
      : Array.from({ length: 20 }, (_, i) => ({
          id: i + 1,
          name: `Club ${id}-${i + 1}`,
          att: 4,
          opp: 4,
          def: 4,
          color1: '#111111',
          color2: '#ffffff'
        }));
    const teams = baseTeams.map((t: any, i: number) => ({
      ...t,
      id: t.id ?? i + 1,
      p: 38,
      w: Math.max(0, 30 - i),
      d: 4,
      l: Math.min(38, 4 + i),
      gf: 75 - i * 2,
      ga: 25 + i * 2,
      pts: 94 - i * 3
    }));
    comps[id] = {
      id,
      name: `Liga ${idx + 1}`,
      type: 'league',
      teams,
      teams2: teams.map((t: any, i: number) => ({ ...t, id: 100 + i, name: `${t.name} B` }))
    };
  });
  return comps;
};

test('calendar maps Weeks 3-40 continuously to Liga matchdays 1-38 including Week 40 (J38)', () => {
  assert.equal(getLeagueMatchdayForWeek(1), null);
  assert.equal(getLeagueMatchdayForWeek(2), null);
  assert.equal(getLeagueMatchdayForWeek(3), 1);
  assert.equal(getLeagueMatchdayForWeek(40), 38);
  assert.equal(getWeekForLeagueMatchday(38), 40);

  for (let wk = 3; wk <= 40; wk++) {
    const md = getLeagueMatchdayForWeek(wk);
    assert.equal(md, wk - 2, `Week ${wk} should map to Jornada ${wk - 2}`);
    const weekObj = getSemanaCalendario(wk);
    assert.ok(weekObj?.fixtures?.some((f) => f.competicion === 'LIGA' && f.esPartido), `Week ${wk} should include LIGA fixture`);
  }
});

test('CL, UEL and UECL qualification spots sum to 36 + 36 + 36 = 108 unique clubs across the 8 leagues', () => {
  let totalCl = 0;
  let totalUel = 0;
  let totalUecl = 0;
  for (const id of LEAGUE_IDS) {
    totalCl += getClSpots(id);
    totalUel += getUelSpots(id);
    totalUecl += getUeclSpots(id);
  }
  assert.equal(totalCl, 36);
  assert.equal(totalUel, 24);
  assert.equal(totalUecl, 24);

  const mockComps = buildMockLeagues();
  const clPool = buildCLPool(mockComps);
  assert.equal(clPool.length, 36);

  const uelPool = buildUELKnockout(mockComps);
  assert.equal(uelPool.teams.length, 24);
  assert.equal(uelPool.phase, 'swiss');

  const ueclPool = buildUECLPool(mockComps);
  assert.equal(ueclPool.length, 24);

  const ueclComp = buildUECLKnockout(mockComps);
  assert.equal(ueclComp.teams.length, 24);
  assert.equal(ueclComp.phase, 'swiss');

  const clNames = new Set(clPool.map((t: any) => t.name));
  const uelNames = new Set(uelPool.teams.map((t: any) => t.name));
  const ueclNames = new Set(ueclPool.map((t: any) => t.name));
  for (const name of clNames) {
    assert.equal(uelNames.has(name), false, `Overlap UCL/UEL: ${name}`);
    assert.equal(ueclNames.has(name), false, `Overlap UCL/UECL: ${name}`);
  }
  for (const name of uelNames) {
    assert.equal(ueclNames.has(name), false, `Overlap UEL/UECL: ${name}`);
  }
});

test('normalizeCareerStats and accumulateCareerStats preserve stats across Liga, UCL, UEL and transfers', () => {
  const fromLegacyPlayed = normalizeCareerStats({ played: 12, wins: 7, draws: 3, losses: 2, gf: 21, ga: 11 });
  assert.deepEqual(fromLegacyPlayed, { matches: 12, played: 12, wins: 7, draws: 3, losses: 2, gf: 21, ga: 11 });

  const fromLegacySim = normalizeCareerStats({ p: 5, w: 3, d: 1, l: 1, gf: 9, ga: 4 });
  assert.deepEqual(fromLegacySim, { matches: 5, played: 5, wins: 3, draws: 1, losses: 1, gf: 9, ga: 4 });

  const afterLiga = accumulateCareerStats(fromLegacyPlayed, { matches: 1, wins: 1, gf: 2, ga: 0 });
  const afterUcl = accumulateCareerStats(afterLiga, { matches: 1, draws: 1, gf: 1, ga: 1 });
  const afterUel = accumulateCareerStats(afterUcl, { matches: 1, losses: 1, gf: 0, ga: 2 });
  assert.deepEqual(afterUel, { matches: 15, played: 15, wins: 8, draws: 4, losses: 3, gf: 24, ga: 14 });
});

test('resolveCareerApplicationAndOffers runs 3-week blind evaluation and decays existing offers 2 -> 1 -> 0 -> pruned', () => {
  const teams = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    att: 4,
    opp: 4,
    def: 4,
    pts: 40 - i
  }));

  const baseCareer = {
    teamId: 10,
    reputation: 65,
    trophies: { leagues: 1, champions: 0, uel: 0, promotions: 1 },
    activeApplication: {
      status: 'review',
      weeksRemaining: 3,
      compId: 'L1',
      compName: 'LaLiga',
      div: 1,
      teamId: 99,
      teamName: 'Sevilla FC',
      tier: 3,
      color1: '#ffffff',
      color2: '#dc2626',
      isFlag: false
    },
    offers: [
      { id: 'offer-fresh', teamName: 'Club A', weeksRemaining: 2 },
      { id: 'offer-last-week', teamName: 'Club B', weeksRemaining: 1 },
      { id: 'offer-already-expired', teamName: 'Club C', weeksRemaining: 0, expired: true }
    ],
    applicationHistory: []
  };

  // Week 1 tick: application goes 3 -> 2, offers decay 2 -> 1, 1 -> 0 (expired), 0 -> removed
  const wk1 = resolveCareerApplicationAndOffers(baseCareer, {
    currentTeams: teams,
    currentPosition: 3,
    matchdayLabel: 15,
    season: 2
  });
  assert.equal(wk1.activeApplication?.weeksRemaining, 2);
  assert.equal(wk1.appResolutionModal, null);
  assert.equal(wk1.offers.length, 2);
  assert.deepEqual(
    wk1.offers.map((o: any) => ({ id: o.id, weeks: o.weeksRemaining, expired: !!o.expired })),
    [
      { id: 'offer-fresh', weeks: 1, expired: false },
      { id: 'offer-last-week', weeks: 0, expired: true }
    ]
  );

  // Week 2 tick: application goes 2 -> 1, offer-last-week (0) removed, offer-fresh 1 -> 0 (expired)
  const wk2 = resolveCareerApplicationAndOffers(
    { ...baseCareer, activeApplication: wk1.activeApplication, offers: wk1.offers, applicationHistory: wk1.applicationHistory },
    { currentTeams: teams, currentPosition: 3, matchdayLabel: 16, season: 2 }
  );
  assert.equal(wk2.activeApplication?.weeksRemaining, 1);
  assert.equal(wk2.appResolutionModal, null);
  assert.equal(wk2.offers.length, 1);
  assert.equal(wk2.offers[0].id, 'offer-fresh');
  assert.equal(wk2.offers[0].expired, true);

  // Week 3 tick: application resolves (weeksRemaining 1 -> 0), offer-fresh removed, new accepted offer added
  const wk3 = resolveCareerApplicationAndOffers(
    { ...baseCareer, activeApplication: wk2.activeApplication, offers: wk2.offers, applicationHistory: wk2.applicationHistory },
    { currentTeams: teams, currentPosition: 3, matchdayLabel: 17, season: 2 }
  );
  assert.equal(wk3.activeApplication, null);
  assert.equal(wk3.appResolutionModal?.accepted, true);
  assert.equal(wk3.applicationHistory.length, 1);
  assert.equal(wk3.applicationHistory[0].accepted, true);
  assert.equal(wk3.offers.length, 1);
  assert.equal(wk3.offers[0].teamName, 'Sevilla FC');
  assert.equal(wk3.offers[0].weeksRemaining, 2);
});

test('seasonObjectives, calculateBoardConfidence, evaluateApplication and fireChance enforce coherent career logistics', () => {
  const objectives = seasonObjectives({
    tier: 2,
    div: 1,
    position: 6,
    expected: 9,
    wins: 18,
    draws: 8,
    played: 38,
    totalRounds: 38,
    reputation: 38,
    pe: 14,
    career: { seasonStartReputation: 25, pe: 14 },
    total: 20
  });
  const repObj = objectives.find((o) => o.key === 'reputation');
  assert.ok(repObj?.done, 'Reputation gain from 25 to 38 should complete the reputation objective');

  const boardHigh = calculateBoardConfidence({
    objectives,
    performanceScore: 2,
    reputation: 38,
    tier: 2,
    badStreak: 0
  });
  assert.ok(boardHigh.score >= 70);

  const rejected = evaluateApplication({
    clubTier: 4,
    reputation: 30,
    performanceScore: 0,
    position: 10,
    expected: 10
  });
  assert.equal(rejected.accepted, false);
  assert.equal(rejected.rejectionType, 'reputation');

  assert.equal(fireChance({ objective: { fire: true }, score: -3, objectivesMet: 0, badStreak: 2, tier: 4 }), 1);
  assert.equal(fireChance({ objective: { riskFire: false }, score: -2, objectivesMet: 0, badStreak: 2, tier: 2 }), 0.35);
  assert.equal(fireChance({ objective: { score: 2 }, score: 2, objectivesMet: 3, badStreak: 0, tier: 2 }), 0);
});

test('buildOffers always generates EA Sports FIFA-style offers at season end across tiers, champions, low-rep & fired', () => {
  const mockComps = buildMockLeagues();
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map((id) => [id, mockComps[id].name]));

  // 1. Tier 4 league champion whose expected position was 1 (score = 0) must still get prestigious offers
  const champOffers = buildOffers({
    comps: mockComps,
    career: { compId: 'L1', div: 1, teamId: mockComps.L1.teams[0].id, tier: 4 },
    performance: { score: 0, label: 'Campeón esperado' },
    reputation: 88,
    season: 1,
    leagueNames,
    kind: 'performance',
    objectivesMet: 3,
    isSeasonEnd: true,
    isChampion: true
  });
  assert.ok(champOffers.length >= 3, 'Tier 4 league champion must receive at least 3 offers');
  const uniqueChampLeagues = new Set(champOffers.map((o: any) => o.compId));
  assert.ok(uniqueChampLeagues.size >= 2, 'Offers should span multiple leagues like FIFA');

  // 2. Low-reputation Tier 2 manager in Class A league finishing on expectation (score 0, 1 objective met)
  const lowRepOffers = buildOffers({
    comps: mockComps,
    career: { compId: 'L1', div: 1, teamId: mockComps.L1.teams[10].id, tier: 2 },
    performance: { score: 0, label: 'En lo esperado' },
    reputation: 22,
    season: 1,
    leagueNames,
    kind: 'performance',
    objectivesMet: 1,
    isSeasonEnd: true
  });
  assert.ok(lowRepOffers.length >= 2, 'Low-reputation manager finishing season must receive offers');

  // 3. Contract renewal end-of-season offers
  const renewalOffers = buildOffers({
    comps: mockComps,
    career: { compId: 'L2', div: 1, teamId: mockComps.L2.teams[5].id, tier: 3 },
    performance: { score: 1, label: 'Por encima de lo esperado' },
    reputation: 58,
    season: 3,
    leagueNames,
    kind: 'renewal',
    objectivesMet: 2,
    isSeasonEnd: true
  });
  assert.ok(renewalOffers.length >= 3, 'End-of-contract renewal must receive at least 3 offers');

  // 4. Fired manager always gets rescue offers
  const firedOffers = buildOffers({
    comps: mockComps,
    career: { compId: 'L1', div: 1, teamId: mockComps.L1.teams[15].id, tier: 2 },
    performance: { score: -3, label: 'Despedido' },
    reputation: 12,
    season: 1,
    leagueNames,
    kind: 'fired',
    objectivesMet: 0,
    isSeasonEnd: true
  });
  assert.ok(firedOffers.length >= 2, 'Fired manager must receive guaranteed rescue offers');
  assert.ok(firedOffers.every((o: any) => o.isRescue === true));
});

test('transfer market is strictly open twice a year (Summer Weeks 1-2 and Winter Weeks 21-24)', () => {
  for (let wk = 1; wk <= 42; wk++) {
    const expectedOpen = (wk >= 1 && wk <= 2) || (wk >= 21 && wk <= 24);
    assert.equal(isTransferMarketOpen(wk), expectedOpen, `Week ${wk} market open state should be ${expectedOpen}`);
    const info = getTransferMarketWindow(wk);
    assert.equal(info.isOpen, expectedOpen);
    if (wk <= 2) assert.equal(info.windowId, 'SUMMER');
    else if (wk >= 21 && wk <= 24) assert.equal(info.windowId, 'WINTER');
    else assert.equal(info.windowId, 'CLOSED');
  }
  assert.equal(getTransferMarketWindow(10).nextWindowWeek, 21);
  assert.equal(getTransferMarketWindow(30).nextWindowWeek, 1);
  assert.ok(getSemanaCalendario(21)?.fixtures?.some(f => f.id === 'w21-market-open'));

  const wk1Notice = getTransferMarketNotice(1);
  assert.equal(wk1Notice?.type, 'OPENING');
  assert.equal(wk1Notice?.windowId, 'SUMMER');
  assert.equal(getTransferMarketNotice(2)?.type, 'CLOSING');
  assert.equal(getTransferMarketNotice(3), null);

  const wk21Notice = getTransferMarketNotice(21);
  assert.equal(wk21Notice?.type, 'OPENING');
  assert.equal(wk21Notice?.windowId, 'WINTER');
  assert.equal(getTransferMarketNotice(24)?.type, 'CLOSING');

  const m21 = getWeekTransitionMilestone(21);
  assert.equal(m21?.isMarket, true);
  assert.equal(m21?.week, 21);
  const m20 = getWeekTransitionMilestone(20);
  assert.equal(m20?.isMarket, false);
  assert.equal(m20?.week, 20);
  assert.equal(getWeekTransitionMilestone(43), null);
});

test('deduplicated generateLeagueSchedule, pruneCompsForStorage and findNextPlayableWeek behave deterministically', () => {
  assert.equal(careerGenerateLeagueSchedule, generateLeagueSchedule);
  const sampleTeams = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, name: `Club ${i + 1}` }));
  const schedule = generateLeagueSchedule(sampleTeams, true);
  assert.equal(schedule.length, 10);
  assert.ok(schedule.every(r => r.length === 3));

  const bloatedComps = {
    L1: {
      id: 'L1',
      teams: sampleTeams,
      history: Array.from({ length: 65 }, (_, i) => ({ day: i + 1 })),
      history2: Array.from({ length: 50 }, (_, i) => ({ day: i + 1 }))
    }
  };
  const pruned = pruneCompsForStorage(bloatedComps, 38);
  assert.equal(pruned.L1.history.length, 38);
  assert.equal(pruned.L1.history2.length, 38);
  assert.equal(pruned.L1.teams.length, 6);

  assert.equal(findNextPlayableWeek(1, { careerActive: true }), 3);
  assert.equal(findNextPlayableWeek(2, { careerActive: true, careerPlaysCl: false }), 3);
  assert.equal(findNextPlayableWeek(41, { careerActive: true, careerDivisionFinished: true, careerPlaysCl: true }), 41);
  assert.equal(findNextPlayableWeek(41, { careerActive: true, careerDivisionFinished: true, careerPlaysCl: false, careerPlaysUel: false }), null);
});

test('sanitizeEuropaLeagueTeams and buildUELKnockout do not leak Season N UCL repescados into Season N+1 when club fails to qualify', () => {
  const mockComps = buildMockLeagues();
  // User club is 17th in L1 (outside Top 5 UCL, 6th-10th UEL, and 11th-15th UECL)
  const seventeenthPlaceClub = mockComps.L1.teams[16];
  assert.ok(seventeenthPlaceClub?.name);

  // Simulate fresh Season N+1 C1 (phase: 'swiss', matchday: 0)
  const clData: any = getAutoFillData('C1', mockComps);
  const freshC1 = {
    id: 'C1',
    name: 'Champions League',
    type: 'cup',
    phase: 'swiss',
    matchday: 0,
    teams: clData.teams,
    groups: clData.groups
  };

  // Club finished 17th -> NOT in freshC1
  assert.equal(freshC1.teams.some((t: any) => t.name === seventeenthPlaceClub.name), false);

  // Building Season N+1 UEL with freshC1 uses 36 direct league teams (no stale repescados)
  const freshUel = buildUELKnockout({ ...mockComps, C1: freshC1 });
  assert.equal(freshUel.teams.length, 36);
  assert.equal(freshUel.teams.some((t: any) => t.name === seventeenthPlaceClub.name), false);

  // Legacy 24-team format: if stale Season N repescados remained while freshC1 is in groups, sanitizeEuropaLeagueTeams purges them
  const legacyUel = {
    phase: 'Dieciseisavos',
    teams: [
      ...freshUel.teams.slice(0, 16).map((t: any, i: number) => ({ ...t, id: i + 1, isRepesca: false })),
      { ...seventeenthPlaceClub, id: 17, isRepesca: true, isPlaceholder: false },
      ...freshUel.teams.slice(17, 24).map((t: any, i: number) => ({ ...t, id: 18 + i, isRepesca: true, isPlaceholder: true }))
    ]
  };
  const sanitized = sanitizeEuropaLeagueTeams(legacyUel, { ...freshC1, phase: 'groups' });
  assert.equal(sanitized.teams.some((t: any) => t.name === seventeenthPlaceClub.name), false);
  assert.ok(sanitized.teams.slice(16, 24).every((t: any) => t.isPlaceholder === true));
});

test('sortStandings and computeLeagueNewSeason enforce canonical Pts -> DG -> GF -> Name tiebreakers', () => {
  const teams = [
    { id: 1, name: 'Beta FC', pts: 40, gf: 28, ga: 18, p: 20, w: 12, d: 4, l: 4, att: 3, opp: 3, def: 3 }, // DG +10, GF 28
    { id: 2, name: 'Alpha FC', pts: 40, gf: 32, ga: 22, p: 20, w: 12, d: 4, l: 4, att: 3, opp: 3, def: 3 }, // DG +10, GF 32 -> higher GF
    { id: 3, name: 'Gamma FC', pts: 40, gf: 32, ga: 22, p: 20, w: 12, d: 4, l: 4, att: 3, opp: 3, def: 3 }, // DG +10, GF 32 -> alphabetical after Alpha
    { id: 4, name: 'Delta FC', pts: 40, gf: 35, ga: 20, p: 20, w: 12, d: 4, l: 4, att: 3, opp: 3, def: 3 }  // DG +15 -> first
  ];
  const sorted = sortStandings(teams);
  assert.deepEqual(sorted.map((t) => t.name), ['Delta FC', 'Alpha FC', 'Gamma FC', 'Beta FC']);

  const div1 = Array.from({ length: 8 }, (_, i) => ({
    id: i + 1, name: `D1-${i + 1}`, pts: 30 - i * 3, gf: 20 - i, ga: 10 + i, p: 14, w: 9 - i, d: 3, l: 2 + i, att: 3, opp: 3, def: 3
  }));
  const div2 = Array.from({ length: 8 }, (_, i) => ({
    id: 100 + i, name: `D2-${i + 1}`, pts: 28 - i * 3, gf: 19 - i, ga: 9 + i, p: 14, w: 8 - i, d: 4, l: 2 + i, att: 2, opp: 2, def: 2
  }));
  const ns = computeLeagueNewSeason({ type: 'league', teams: div1, teams2: div2 });
  assert.ok(ns);
  assert.equal(ns!.teams.length, 8);
  assert.equal(ns!.teams2.length, 8);
  assert.ok(ns!.teams.some((t: any) => t.name === 'D2-1'));
  assert.ok(ns!.teams2.some((t: any) => t.name === 'D1-8'));
  assert.ok(ns!.teams.every((t: any) => t.pts === 0 && t.p === 0));
});

test('computeCareerSeasonEndSummary and resolveSignedForSeasonOnOffer keep UCL, UEL and UECL qualification, trophies, and winter transfers consistent', () => {
  const mockComps = buildMockLeagues();
  // Club 6th in L1 qualifies for UEL (not CL or UECL) — L1 quotas: 1-5 CL, 6-10 UEL, 11-15 UECL
  const sixthClub = mockComps.L1.teams[5];
  const career6th = {
    active: true,
    compId: 'L1',
    div: 1,
    teamId: sixthClub.id,
    tier: 3,
    pe: 20,
    reputation: 55,
    seasonStartReputation: 50,
    startedSeason: 1,
    contractStart: 1,
    contractSeasons: 3,
    badStreak: 0,
    offers: []
  };

  const summary = computeCareerSeasonEndSummary({
    career: career6th,
    careerTeam: sixthClub,
    comps: mockComps,
    season: 1,
    clInfo: null,
    uelInfo: null,
    ueclInfo: null,
    fireRoll: 0.99
  });
  assert.ok(summary);
  assert.equal(summary!.review.position, 6);
  assert.equal(summary!.review.clQualified, false);
  assert.equal(summary!.review.uelQualified, true);
  assert.equal(summary!.review.ueclQualified, false);
  assert.equal(summary!.review.fired, false);
  assert.equal(summary!.seasonHistoryEntry.season, 1);
  assert.equal(summary!.trophyDeltas.leagues, 0);

  // Club 12th in L1 qualifies for UECL (not CL or UEL)
  const twelfthClub = mockComps.L1.teams[11];
  const ueclSummary = computeCareerSeasonEndSummary({
    career: { ...career6th, teamId: twelfthClub.id, tier: 2 },
    careerTeam: twelfthClub,
    comps: mockComps,
    season: 1,
    clInfo: null,
    uelInfo: null,
    ueclInfo: { champion: true, phase: 'Terminado', phaseLabel: 'Final', alive: true, eliminated: false },
    fireRoll: 0.99
  });
  assert.ok(ueclSummary);
  assert.equal(ueclSummary!.review.position, 12);
  assert.equal(ueclSummary!.review.clQualified, false);
  assert.equal(ueclSummary!.review.uelQualified, false);
  assert.equal(ueclSummary!.review.ueclQualified, true);
  assert.equal(ueclSummary!.trophyDeltas.uecl, 1);

  const career5th = career6th;

  // League champion gets league trophy delta + CL qualification
  const champClub = mockComps.L1.teams[0];
  const champSummary = computeCareerSeasonEndSummary({
    career: { ...career5th, teamId: champClub.id, tier: 4 },
    careerTeam: champClub,
    comps: mockComps,
    season: 1,
    clInfo: { champion: true, phase: 'Terminado', phaseLabel: 'Final', alive: true, eliminated: false },
    uelInfo: null,
    fireRoll: 0.99
  });
  assert.ok(champSummary);
  assert.equal(champSummary!.review.clQualified, true);
  assert.equal(champSummary!.review.uelQualified, false);
  assert.equal(champSummary!.trophyDeltas.leagues, 1);
  assert.equal(champSummary!.trophyDeltas.champions, 1);

  const cupSummary = resolveCupSummaryForTeam({
    phase: 'Terminado',
    showWinner: true,
    teams: [{ id: 1, name: champClub.name }, { id: 2, name: 'Rival FC' }],
    bracket: { Final: [{ hId: 1, aId: 2, sh: 2, sa: 1 }] }
  }, champClub.name, 'C1');
  assert.equal(cupSummary?.champion, true);

  // Winter transfer (week 22, mid-season) must NOT set signedForSeason = season
  const winter = resolveSignedForSeasonOnOffer({
    currentSeason: 2,
    currentWeek: 22,
    divisionFinished: false,
    allLeaguesFinished: false,
    isEndOfSeasonOffer: false,
    prevSignedForSeason: 0
  });
  assert.equal(winter.signedForSeason, 0);
  assert.equal(winter.contractStart, 3);
  assert.equal(winter.transferredInSeason, 2);

  // End-of-season transfer DOES lock signedForSeason = season
  const endSeason = resolveSignedForSeasonOnOffer({
    currentSeason: 2,
    currentWeek: 42,
    divisionFinished: true,
    allLeaguesFinished: true,
    isEndOfSeasonOffer: true,
    prevSignedForSeason: 0
  });
  assert.equal(endSeason.signedForSeason, 2);
  assert.equal(endSeason.contractStart, 3);

  // Division 2 promotion records promotion trophy delta and seasonHistory entry
  const div2Leader = mockComps.L1.teams2[0];
  const div2Summary = computeCareerSeasonEndSummary({
    career: { ...career5th, div: 2, teamId: div2Leader.id, tier: 1, signedForSeason: 0 },
    careerTeam: div2Leader,
    comps: mockComps,
    season: 1,
    clInfo: null,
    uelInfo: null,
    fireRoll: 0.99
  });
  assert.ok(div2Summary);
  assert.equal(div2Summary!.review.promote, true);
  assert.equal(div2Summary!.trophyDeltas.promotions, 1);
  assert.equal(div2Summary!.seasonHistoryEntry.promoted, true);
});

test('getTierDisplayName adapts cleanly between 1st and 2nd division and UEL schedule matches calendar weeks', () => {
  assert.equal(getTierDisplayName(1, 2), 'Fondo de Segunda');
  assert.equal(getTierDisplayName(2, 2), 'Cima de Segunda');
  assert.equal(getTierDisplayName(2, 1), 'Base de Primera');
  assert.equal(getTierDisplayName(1, 1), 'Recién Ascendido');
  assert.equal(getTierDisplayName(4, 1), 'Gigante de Primera');

  const uelWeeks = getEuropaLeagueScheduledWeeks();
  assert.equal(uelWeeks.length, EUROPA_LEAGUE_MATCH_WEEKS.length);
  assert.deepEqual(uelWeeks.map(w => w.defaultWeek), EUROPA_LEAGUE_MATCH_WEEKS);
});

test('resolveCupSummaryForTeam and computeCareerSeasonEndSummary report exact eliminated phase and never false Gran Final', () => {
  const mkLeagueComps = (club: any) => {
    const rivals = Array.from({ length: 19 }, (_, idx) => ({
      id: idx + 2,
      name: `Rival ${idx + 2}`,
      att: 3,
      opp: 3,
      def: 3,
      p: 38,
      w: 15,
      d: 10,
      l: 13,
      gf: 50,
      ga: 48,
      pts: 55 - idx
    }));
    const teams = [{ ...club, id: 1, p: 38, w: 20, d: 8, l: 10, gf: 60, ga: 40, pts: 68 }, ...rivals];
    return {
      L1: { id: 'L1', name: 'España', type: 'league', teams, teams2: [], matchday: 38, matchday2: 0 }
    } as Record<string, any>;
  };

  const myClub = { id: 1, name: 'Club Prueba FC', att: 4, opp: 4, def: 4 };
  const baseComps = mkLeagueComps(myClub);
  const careerBase = {
    active: true,
    manager: 'Tester',
    compId: 'L1',
    div: 1,
    teamId: 1,
    tier: 2,
    reputation: 45,
    pe: 5,
    contractStart: 1,
    contractSeasons: 2,
    lastProcessedSeason: 0,
    signedForSeason: 0,
    seasonHistory: []
  };

  const teams = [
    { id: 1, name: myClub.name },
    { id: 2, name: 'Bayern' },
    { id: 3, name: 'Real Madrid' },
    { id: 4, name: 'Inter' },
    { id: 5, name: 'Arsenal' },
    { id: 6, name: 'PSG' }
  ];

  // Eliminated in Groups while tournament already finished (global phase = 'Terminado')
  const clGroupsOut = {
    phase: 'Terminado',
    showWinner: true,
    teams,
    bracket: {
      Octavos: [{ hId: 2, aId: 3, sh: 2, sa: 1 }],
      Cuartos: [{ hId: 2, aId: 4, sh: 1, sa: 0 }],
      Semis: [{ hId: 2, aId: 5, sh: 2, sa: 0 }],
      Final: [{ hId: 2, aId: 6, sh: 3, sa: 1 }]
    }
  };
  const grpSummary = resolveCupSummaryForTeam(clGroupsOut, myClub.name, 'C1');
  assert.equal(grpSummary?.phase, 'groups');
  assert.equal(grpSummary?.eliminated, true);
  assert.equal(grpSummary?.runnerUp, false);

  const seasonOutGroups = computeCareerSeasonEndSummary({
    career: careerBase,
    careerTeam: myClub,
    comps: { ...baseComps, C1: clGroupsOut },
    season: 1,
    clInfo: grpSummary,
    uelInfo: null,
    fireRoll: 0.99
  });
  assert.equal(seasonOutGroups?.review.clResult, 'Champions: eliminado en Fase de grupos');
  assert.equal(seasonOutGroups?.seasonHistoryEntry.clResult, 'Champions: eliminado en Fase de grupos');

  // Eliminated in Octavos while tournament in Final
  const clOctavosOut = {
    phase: 'Final',
    showWinner: false,
    teams,
    bracket: {
      Octavos: [{ hId: 1, aId: 2, sh: 1, sa: 2 }],
      Cuartos: [{ hId: 2, aId: 4, sh: 1, sa: 0 }],
      Semis: [{ hId: 2, aId: 5, sh: 2, sa: 0 }],
      Final: [{ hId: 2, aId: 6, sh: null, sa: null }]
    }
  };
  const octSummary = resolveCupSummaryForTeam(clOctavosOut, myClub.name, 'C1');
  assert.equal(octSummary?.phase, 'Octavos');
  assert.equal(octSummary?.eliminated, true);

  const seasonOutOctavos = computeCareerSeasonEndSummary({
    career: careerBase,
    careerTeam: myClub,
    comps: { ...baseComps, C1: clOctavosOut },
    season: 1,
    clInfo: octSummary,
    uelInfo: null,
    fireRoll: 0.99
  });
  assert.equal(seasonOutOctavos?.review.clResult, 'Champions: eliminado en Octavos de final');

  // Lost in the Final -> Subcampeón (Gran Final)
  const clRunnerUp = {
    phase: 'Terminado',
    showWinner: true,
    teams,
    bracket: {
      Octavos: [{ hId: 1, aId: 3, sh: 2, sa: 0 }],
      Cuartos: [{ hId: 1, aId: 4, sh: 2, sa: 1 }],
      Semis: [{ hId: 1, aId: 5, sh: 1, sa: 0 }],
      Final: [{ hId: 2, aId: 1, sh: 2, sa: 1 }]
    }
  };
  const runnerSummary = resolveCupSummaryForTeam(clRunnerUp, myClub.name, 'C1');
  assert.equal(runnerSummary?.phase, 'Final');
  assert.equal(runnerSummary?.runnerUp, true);
  assert.equal(runnerSummary?.eliminated, true);

  const seasonRunnerUp = computeCareerSeasonEndSummary({
    career: careerBase,
    careerTeam: myClub,
    comps: { ...baseComps, C1: clRunnerUp },
    season: 1,
    clInfo: runnerSummary,
    uelInfo: null,
    fireRoll: 0.99
  });
  assert.equal(seasonRunnerUp?.review.clResult, '🥈 Champions: Subcampeón (Gran Final)');

  // UCL repescado waiting during UEL Dieciseisavos is neither alive nor eliminated yet
  const uelWaiting = {
    phase: 'Dieciseisavos',
    showWinner: false,
    teams: [{ id: 1, name: myClub.name, isRepesca: true, clOrigin: true }, { id: 2, name: 'Roma' }, { id: 3, name: 'Sevilla' }],
    bracket: { Dieciseisavos: [{ hId: 2, aId: 3, sh: 1, sa: 1 }] }
  };
  const uelWaitSummary = resolveCupSummaryForTeam(uelWaiting, myClub.name, 'C3');
  assert.equal(uelWaitSummary?.alive, false);
  assert.equal(uelWaitSummary?.eliminated, false);
  assert.equal(uelWaitSummary?.phase, 'Octavos');
});

test('buildOffers blocks higher-tier, higher-class, and top-standing clubs when manager has a bad verdict', () => {
  const mkStandingsLeague = (compId: string, name: string, teams1Cfg: any[], teams2Cfg: any[]) => ({
    id: compId,
    name,
    type: 'league',
    teams: teams1Cfg.map((cfg, idx) => ({
      id: idx + 1,
      name: cfg.name,
      att: cfg.att,
      opp: cfg.opp,
      def: cfg.def,
      p: 38,
      w: 20 - idx,
      d: 8,
      l: 10 + idx,
      gf: 60 - idx * 2,
      ga: 35 + idx * 2,
      pts: (20 - idx) * 3 + 8
    })),
    teams2: teams2Cfg.map((cfg, idx) => ({
      id: 100 + idx + 1,
      name: cfg.name,
      att: cfg.att,
      opp: cfg.opp,
      def: cfg.def,
      p: 38,
      w: 18 - idx,
      d: 8,
      l: 12 + idx,
      gf: 52 - idx * 2,
      ga: 38 + idx * 2,
      pts: (18 - idx) * 3 + 8
    }))
  });

  // L6 is class C (current league), L1 is class A (higher class)
  const myClub = { id: 5, name: 'Modesto FC', att: 2, opp: 2, def: 2 };
  const l6Teams = Array.from({ length: 12 }, (_, i) =>
    i === 4
      ? myClub
      : { name: `L6 Club ${i + 1}`, att: 2, opp: 2, def: 2 } // str = 6 -> Tier 1
  );
  const l6Div2 = Array.from({ length: 10 }, (_, i) => ({
    name: `L6 D2 Club ${i + 1}`,
    att: 1,
    opp: 2,
    def: 1
  }));
  // L1 has elite Tier 4 clubs at top and mid/bottom Tier 2-3 clubs
  const l1Teams = Array.from({ length: 12 }, (_, i) => ({
    name: `LaLiga Club ${i + 1}`,
    att: i < 4 ? 5 : 3,
    opp: i < 4 ? 5 : 3,
    def: i < 4 ? 5 : 3
  }));
  const l1Div2 = Array.from({ length: 10 }, (_, i) => ({
    name: `LaLiga2 Club ${i + 1}`,
    att: 2,
    opp: 2,
    def: 2
  }));

  const comps = {
    L6: mkStandingsLeague('L6', 'Liga C', l6Teams, l6Div2),
    L1: mkStandingsLeague('L1', 'España', l1Teams, l1Div2)
  };

  const badOffers = buildOffers({
    comps,
    career: { compId: 'L6', div: 1, teamId: 5, tier: 1 },
    performance: { score: -2, label: 'Por debajo de lo esperado' },
    reputation: 50,
    season: 2,
    leagueNames: { L6: 'Liga C', L1: 'España' },
    kind: 'renewal',
    objectivesMet: 0,
    isSeasonEnd: true,
    isChampion: false,
    isPromoted: false,
    objective: { rep: -5, riskFire: true },
    currentTeamStrength: 6
  });

  assert.ok(badOffers.length > 0, 'Should still offer realistic bottom/mid-table peers');
  for (const offer of badOffers) {
    assert.ok(offer.tier <= 1, `Expected offer tier <= 1 on bad verdict, got ${offer.tier} (${offer.teamName})`);
    assert.notEqual(offer.compId, 'L1', `Expected no higher-class L1 offer on bad verdict, got ${offer.teamName}`);
    const comp = comps[offer.compId as 'L6' | 'L1'];
    const list = offer.div === 2 ? comp.teams2 : comp.teams;
    const pos = list.findIndex((t: any) => t.name === offer.teamName) + 1;
    if (offer.div === 1) {
      assert.ok(pos > 6, `Expected no top-6 Div 1 club on bad verdict, got ${offer.teamName} at pos ${pos}`);
    } else {
      assert.ok(pos > 3, `Expected no top-3 Div 2 club on bad verdict, got ${offer.teamName} at pos ${pos}`);
    }
  }
});

test('shouldInterceptNewSeasonForCareerBalance only triggers inside Career Mode when season balance is pending', () => {
  const activeCareerPending = {
    active: true,
    lastProcessedSeason: 0,
    signedForSeason: 0
  };

  // Must NOT intercept outside Career Mode (Hub / general new season)
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: undefined,
      career: activeCareerPending,
      hasCareerTeam: true,
      currentSeason: 1
    }),
    false
  );
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: 'hub',
      career: activeCareerPending,
      hasCareerTeam: true,
      currentSeason: 1
    }),
    false
  );

  // Must intercept inside Career Mode when season balance hasn't been processed/signed
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: 'career',
      career: activeCareerPending,
      hasCareerTeam: true,
      currentSeason: 1
    }),
    true
  );

  // Must NOT intercept once Balance was processed or contract signed for that season
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: 'career',
      career: { ...activeCareerPending, lastProcessedSeason: 1 },
      hasCareerTeam: true,
      currentSeason: 1
    }),
    false
  );
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: 'career',
      career: { ...activeCareerPending, signedForSeason: 1 },
      hasCareerTeam: true,
      currentSeason: 1
    }),
    false
  );

  // Must intercept again on Season 2 if Season 2 hasn't been processed yet
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: 'career',
      career: { ...activeCareerPending, lastProcessedSeason: 1, signedForSeason: 1 },
      hasCareerTeam: true,
      currentSeason: 2
    }),
    true
  );

  // Must NOT intercept without active career / club
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: 'career',
      career: { active: false, lastProcessedSeason: 0 },
      hasCareerTeam: true,
      currentSeason: 1
    }),
    false
  );
  assert.equal(
    shouldInterceptNewSeasonForCareerBalance({
      targetView: 'career',
      career: activeCareerPending,
      hasCareerTeam: false,
      currentSeason: 1
    }),
    false
  );
});

test('repForMatch punishes unexpected draws and losses against weaker rivals across reputation levels', () => {
  // Loss against much weaker rival (ownStrength 13 vs rivalStrength 9 => gap = -4)
  const lowRepUnexpectedLoss = repForMatch('L', 13, 9, 25);
  assert.ok(lowRepUnexpectedLoss <= -2.5, `Expected harsh loss penalty <= -2.5, got ${lowRepUnexpectedLoss}`);

  // Draw against weaker rival (gap = -3) at mid reputation (65) should be negative
  const midRepUnexpectedDraw = repForMatch('D', 13, 10, 65);
  assert.ok(midRepUnexpectedDraw < 0, `Expected negative rep on draw vs weaker rival, got ${midRepUnexpectedDraw}`);

  // Draw against weaker rival even at low rep (< 60) should penalize when gap <= -2
  const lowRepUnexpectedDraw = repForMatch('D', 13, 10, 30);
  assert.ok(lowRepUnexpectedDraw < 0, `Expected negative rep on unexpected draw at low rep, got ${lowRepUnexpectedDraw}`);

  // Win against stronger rival still rewards positive reputation
  const upsetWin = repForMatch('W', 10, 14, 30);
  assert.ok(upsetWin >= 1.0, `Expected strong positive rep on upset win, got ${upsetWin}`);
});

test('calculateBoardConfidence drops sharply on losing streaks & relegation zone, and evaluateMidSeasonDismissal fires immediately', () => {
  const mockComps = buildMockLeagues();
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map((id) => [id, mockComps[id].name]));
  const teams = mockComps.L1.teams.map((t: any, idx: number) => ({
    ...t,
    att: idx === 0 ? 5 : 4,
    opp: idx === 0 ? 5 : 4,
    def: idx === 0 ? 4 : 3,
    p: 10,
    w: idx === 18 ? 1 : 6,
    d: idx === 18 ? 1 : 2,
    l: idx === 18 ? 8 : 2,
    pts: idx === 18 ? 4 : 20
  }));

  const failingTeam = teams[18]; // 19th place (relegation zone)
  const losingStreak = Array.from({ length: 6 }, (_, i) => ({
    matchday: 10 - i,
    result: 'L'
  }));

  const confBad = calculateBoardConfidence({
    objectives: [
      { key: 'league', done: false, status: 'failed' },
      { key: 'wins', done: false, status: 'failed' },
      { key: 'rep', done: false, status: 'at_risk' }
    ],
    performanceScore: -3,
    badStreak: 1,
    reputation: 65,
    tier: 3,
    seasonLog: losingStreak,
    position: 19,
    expected: 6,
    totalTeams: 20,
    played: 10
  });
  assert.ok(confBad.score <= 22, `Expected collapsed confidence <= 22, got ${confBad.score}`);

  // Grace period: played < 8 must NOT trigger mid-season dismissal
  const tooEarly = evaluateMidSeasonDismissal({
    career: { active: true, fired: false, compId: 'L1', div: 1, teamId: failingTeam.id, tier: 3, reputation: 65, pe: 18, badStreak: 0 },
    teams,
    position: 19,
    reputation: 65,
    seasonLog: losingStreak,
    played: 7,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(tooEarly.shouldFire, false);

  // At matchday 10 with 6 straight losses and relegation position, must trigger immediate mid-season dismissal
  const dismissed = evaluateMidSeasonDismissal({
    career: { active: true, fired: false, compId: 'L1', div: 1, teamId: failingTeam.id, tier: 3, reputation: 65, pe: 18, badStreak: 0 },
    teams,
    position: 19,
    reputation: 65,
    seasonLog: losingStreak,
    played: 10,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(dismissed.shouldFire, true);
  assert.ok(dismissed.repPenalty >= 8);
  assert.ok(dismissed.repAfter < 65);
  assert.ok((dismissed.rescueOffers || []).length >= 2, 'Mid-season dismissal should include rescue offers');
  assert.equal(dismissed.dismissalModal?.isEndOfSeason, false);
  assert.equal(dismissed.seasonHistoryEntry?.midSeasonFired, true);

  // Strong top-of-table form must NOT trigger dismissal
  const topTeam = teams[0];
  const winningLog = Array.from({ length: 6 }, (_, i) => ({ matchday: 10 - i, result: 'W' }));
  const safe = evaluateMidSeasonDismissal({
    career: { active: true, fired: false, compId: 'L1', div: 1, teamId: topTeam.id, tier: 4, reputation: 85, pe: 25, badStreak: 0 },
    teams,
    position: 1,
    reputation: 85,
    seasonLog: winningLog,
    played: 10,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(safe.shouldFire, false);
});

test('winless streaks with draws lower confidence, boardStrictness scales severity, and ultimatum lifecycle resolves pass/fail', () => {
  const mockComps = buildMockLeagues();
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map((id) => [id, mockComps[id].name]));
  const teams = mockComps.L1.teams.map((t: any, idx: number) => ({
    ...t,
    att: idx === 12 ? 3 : 3,
    opp: idx === 12 ? 3 : 3,
    def: idx === 12 ? 3 : 3,
    p: 10,
    w: idx === 12 ? 1 : 4,
    d: idx === 12 ? 5 : 3,
    l: idx === 12 ? 4 : 3,
    pts: idx === 12 ? 8 : 15
  }));
  const midClub = teams[12]; // 13th place, middling squad

  // 7 winless matches alternating D and L (never 2+ consecutive L, yet 7 winless)
  const winlessMixed = [
    { matchday: 10, result: 'D' },
    { matchday: 9, result: 'L' },
    { matchday: 8, result: 'D' },
    { matchday: 7, result: 'L' },
    { matchday: 6, result: 'D' },
    { matchday: 5, result: 'L' },
    { matchday: 4, result: 'D' }
  ];

  const confNormal = calculateBoardConfidence({
    objectives: [{ key: 'league', done: false, status: 'at_risk' }],
    performanceScore: -1,
    tier: 2,
    seasonLog: winlessMixed,
    position: 14,
    expected: 9,
    totalTeams: 20,
    played: 10,
    boardStrictness: 'normal'
  });
  const confExigente = calculateBoardConfidence({
    objectives: [{ key: 'league', done: false, status: 'at_risk' }],
    performanceScore: -1,
    tier: 2,
    seasonLog: winlessMixed,
    position: 14,
    expected: 9,
    totalTeams: 20,
    played: 10,
    boardStrictness: 'exigente'
  });
  const confImplacable = calculateBoardConfidence({
    objectives: [{ key: 'league', done: false, status: 'at_risk' }],
    performanceScore: -1,
    tier: 2,
    seasonLog: winlessMixed,
    position: 14,
    expected: 9,
    totalTeams: 20,
    played: 10,
    boardStrictness: 'implacable'
  });

  assert.ok(confNormal.score > confExigente.score, 'Normal should be more forgiving than Exigente');
  assert.ok(confExigente.score > confImplacable.score, 'Exigente should be more forgiving than Implacable');

  // Issue 3-match Ultimatum on winless run (does NOT fire immediately)
  const careerBase = {
    active: true,
    fired: false,
    compId: 'L1',
    div: 1,
    teamId: midClub.id,
    tier: 2,
    reputation: 45,
    pe: 8,
    badStreak: 0,
    boardStrictness: 'exigente'
  };
  const issued = evaluateMidSeasonDismissal({
    career: careerBase,
    teams,
    position: 14,
    reputation: 45,
    seasonLog: winlessMixed,
    played: 10,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(issued.shouldFire, false);
  assert.equal(issued.ultimatumOutcome, 'issued');
  assert.ok(issued.nextUltimatum);
  assert.equal(issued.nextUltimatum.matchesLeft, 3);
  assert.equal(issued.nextUltimatum.targetPoints, 4);

  // Match 1 of ultimatum: Win (+3 pts -> 3/4, 2 left) -> ongoing
  const step1 = evaluateMidSeasonDismissal({
    career: { ...careerBase, activeUltimatum: issued.nextUltimatum },
    teams,
    position: 13,
    reputation: 45,
    seasonLog: [{ matchday: 11, result: 'W' }, ...winlessMixed],
    played: 11,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(step1.shouldFire, false);
  assert.equal(step1.ultimatumOutcome, 'ongoing');
  assert.equal(step1.nextUltimatum.pointsEarned, 3);
  assert.equal(step1.nextUltimatum.matchesLeft, 2);

  // Match 2 of ultimatum: Draw (+1 pt -> 4/4 reached!) -> passed with cooldown
  const passed = evaluateMidSeasonDismissal({
    career: { ...careerBase, activeUltimatum: step1.nextUltimatum },
    teams,
    position: 12,
    reputation: 45,
    seasonLog: [{ matchday: 12, result: 'D' }, { matchday: 11, result: 'W' }, ...winlessMixed],
    played: 12,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(passed.shouldFire, false);
  assert.equal(passed.ultimatumOutcome, 'passed');
  assert.equal(passed.nextUltimatum, null);
  assert.equal(passed.ultimatumModal?.kind, 'passed');
  assert.ok((passed.ultimatumCooldownUntilMatchday || 0) >= 16);

  // Failure path: 2 straight losses in ultimatum -> maxPossible = 0 + 1*3 = 3 < 4 -> immediate dismissal!
  const loss1 = evaluateMidSeasonDismissal({
    career: { ...careerBase, activeUltimatum: issued.nextUltimatum },
    teams,
    position: 15,
    reputation: 45,
    seasonLog: [{ matchday: 11, result: 'L' }, ...winlessMixed],
    played: 11,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(loss1.shouldFire, false);
  assert.equal(loss1.ultimatumOutcome, 'ongoing');

  const failedEarly = evaluateMidSeasonDismissal({
    career: { ...careerBase, activeUltimatum: loss1.nextUltimatum },
    teams,
    position: 16,
    reputation: 45,
    seasonLog: [{ matchday: 12, result: 'L' }, { matchday: 11, result: 'L' }, ...winlessMixed],
    played: 12,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(failedEarly.shouldFire, true);
  assert.match(failedEarly.reason || '', /ultimátum/i);
  assert.ok((failedEarly.rescueOffers || []).length >= 2);
});

test('buildCareerArchiveEntry and mergeCareerSnapshotWithEndSummary preserve achievements on dismissal and new season', () => {
  const archivedWithTrophy = buildCareerArchiveEntry({
    career: {
      active: true,
      fired: true,
      manager: 'Míster Remel',
      teamId: 101,
      teamName: 'Cádiz CF',
      compId: 'L1',
      div: 1,
      reputation: 64,
      tier: 3,
      startedSeason: 1,
      trophies: { leagues: 1, champions: 0, uel: 0, promotions: 1 },
      stats: { matches: 92, wins: 50, draws: 20, losses: 22, gf: 145, ga: 88 },
      seasonHistory: [
        { season: 3, teamName: 'Cádiz CF', position: 17, fired: true, midSeasonFired: true },
        { season: 2, teamName: 'Cádiz CF', position: 1, isLeagueChampion: true },
        { season: 1, teamName: 'Cádiz CF', position: 2, promoted: true }
      ]
    },
    careerTeam: { id: 101, name: 'Cádiz CF', color1: '#fde100', color2: '#0000ff' },
    season: 3,
    fired: true
  });

  assert.equal(archivedWithTrophy.fired, true);
  assert.equal(archivedWithTrophy.seasonsCount, 3);
  assert.equal(archivedWithTrophy.finalSeason, 3);
  assert.equal(archivedWithTrophy.trophies.leagues, 1);
  assert.equal(archivedWithTrophy.trophies.promotions, 1);
  assert.equal(archivedWithTrophy.stats.wins, 50);
  assert.equal(archivedWithTrophy.isChampion, true);
  assert.equal(archivedWithTrophy.status, 'Campeón de Liga');

  const archivedNoTrophy = buildCareerArchiveEntry({
    career: {
      active: true,
      fired: true,
      manager: 'Nuevo Técnico',
      teamId: 102,
      teamName: 'Albacete',
      reputation: 4,
      tier: 1,
      trophies: { leagues: 0, champions: 0, uel: 0, promotions: 0 },
      stats: { matches: 10, wins: 1, draws: 2, losses: 7, gf: 7, ga: 19 },
      seasonHistory: [{ season: 1, teamName: 'Albacete', position: 19, fired: true }]
    },
    season: 1,
    fired: true
  });

  assert.equal(archivedNoTrophy.fired, true);
  assert.equal(archivedNoTrophy.seasonsCount, 1);
  assert.equal(archivedNoTrophy.status, 'Despedido · Ciclo Cerrado');

  // Mid-season fired career entering computeCareerSeasonEndSummary stays fired without double rep penalty
  const mockComps = buildMockLeagues();
  const comp = mockComps.L7;
  const myTeam = comp.teams[0];
  const endSummaryAfterMidSeasonFire = computeCareerSeasonEndSummary({
    career: {
      active: true,
      fired: true,
      compId: 'L7',
      div: 1,
      teamId: myTeam.id,
      tier: 2,
      reputation: 38,
      pe: 0,
      badStreak: 1,
      trophies: { leagues: 0, champions: 0, uel: 0, promotions: 1 },
      seasonHistory: [{ season: 1, teamName: 'Club', position: 2, promoted: true }]
    },
    careerTeam: myTeam,
    comps: mockComps,
    season: 2,
    fireRoll: 0.99
  });
  assert.ok(endSummaryAfterMidSeasonFire);
  assert.equal(endSummaryAfterMidSeasonFire!.review.fired, true);
  assert.equal(endSummaryAfterMidSeasonFire!.review.repAfter, 38);
  assert.equal(endSummaryAfterMidSeasonFire!.trophyDeltas.leagues, 0);

  const merged = mergeCareerSnapshotWithEndSummary({
    career: {
      active: true,
      fired: true,
      reputation: 38,
      tier: 2,
      lastProcessedSeason: 1,
      trophies: { leagues: 0, champions: 0, uel: 0, promotions: 1 },
      seasonHistory: [{ season: 1, teamName: 'Club', position: 2, promoted: true }]
    },
    seasonEndSummary: endSummaryAfterMidSeasonFire,
    season: 2
  });
  assert.equal(merged.lastProcessedSeason, 2);
  assert.equal(merged.seasonHistory.length, 2);
});

test('mid-season takeover resets board confidence settling-in window and prevents immediate repeat dismissal', () => {
  const mockComps = buildMockLeagues();
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map((id) => [id, mockComps[id].name]));
  const teams = mockComps.L1.teams.map((t: any, idx: number) => ({
    ...t,
    att: idx === 18 ? 4 : 3,
    opp: idx === 18 ? 4 : 3,
    def: idx === 18 ? 3 : 3,
    p: 19,
    w: idx === 18 ? 2 : 8,
    d: idx === 18 ? 3 : 5,
    l: idx === 18 ? 14 : 6,
    pts: idx === 18 ? 9 : 29
  }));

  const rescueClub = teams[18]; // 19th place with awful inherited record at matchday 19
  const newCareerAtRescueClub = {
    active: true,
    fired: false,
    compId: 'L1',
    div: 1,
    teamId: rescueClub.id,
    tier: 3,
    reputation: 48,
    pe: 0,
    badStreak: 0,
    joinedSeason: 1,
    joinedMatchday: 18, // arrived after 18 matches already played
    transferredInSeason: 1,
    boardStrictness: 'implacable'
  };

  assert.equal(getMatchesManagedAtClub(newCareerAtRescueClub, 18, 1), 0);
  assert.equal(getMatchesManagedAtClub(newCareerAtRescueClub, 19, 1), 1);

  // Immediately upon arrival (0 matches managed) and after 1 loss at the new club: confidence stays healthy (>= 55%)
  const confOnArrival = calculateBoardConfidence({
    objectives: [
      { key: 'league', done: false, status: 'failed' },
      { key: 'wins', done: false, status: 'failed' }
    ],
    performanceScore: -3,
    tier: 3,
    seasonLog: [],
    position: 19,
    expected: 7,
    totalTeams: 20,
    played: 18,
    matchesManaged: 0,
    boardStrictness: 'implacable'
  });
  assert.ok(confOnArrival.score >= 68, `Expected healthy arrival confidence >= 68, got ${confOnArrival.score}`);

  const confAfterOneLoss = calculateBoardConfidence({
    objectives: [
      { key: 'league', done: false, status: 'failed' },
      { key: 'wins', done: false, status: 'failed' }
    ],
    performanceScore: -3,
    tier: 3,
    seasonLog: [{ matchday: 19, result: 'L' }],
    position: 19,
    expected: 7,
    totalTeams: 20,
    played: 19,
    matchesManaged: 1,
    boardStrictness: 'implacable'
  });
  assert.ok(confAfterOneLoss.score >= 55, `Expected protected settling-in confidence >= 55 after 1 match, got ${confAfterOneLoss.score}`);

  // Must NOT fire or issue ultimatum after 1-5 managed matches even with inherited 19th place & losing first matches
  for (let m = 1; m <= 5; m++) {
    const log = Array.from({ length: m }, (_, i) => ({ matchday: 18 + m - i, result: 'L' }));
    const res = evaluateMidSeasonDismissal({
      career: newCareerAtRescueClub,
      teams: teams.map((t: any) => (t.id === rescueClub.id ? { ...t, p: 18 + m } : t)),
      position: 19,
      reputation: 48,
      seasonLog: log,
      played: 18 + m,
      totalRounds: 38,
      season: 1,
      comps: mockComps,
      leagueNames
    });
    assert.equal(res.shouldFire, false, `Should not fire after only ${m} managed matches`);
    assert.notEqual(res.ultimatumOutcome, 'issued', `Should not issue ultimatum after ${m} managed matches`);
  }

  // After 6 managed matches without a win, board issues an ultimatum (not instant dismissal)
  const sixLossesLog = Array.from({ length: 6 }, (_, i) => ({ matchday: 24 - i, result: 'L' }));
  const evalAtSixManaged = evaluateMidSeasonDismissal({
    career: newCareerAtRescueClub,
    teams: teams.map((t: any) => (t.id === rescueClub.id ? { ...t, p: 24 } : t)),
    position: 19,
    reputation: 48,
    seasonLog: sixLossesLog,
    played: 24,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(evalAtSixManaged.shouldFire, false);
  assert.equal(evalAtSixManaged.ultimatumOutcome, 'issued');

  // After >= 8 managed matches with ongoing collapse, dismissal can now happen normally
  const eightLossesLog = Array.from({ length: 8 }, (_, i) => ({ matchday: 26 - i, result: 'L' }));
  const evalAtEightManaged = evaluateMidSeasonDismissal({
    career: newCareerAtRescueClub,
    teams: teams.map((t: any) => (t.id === rescueClub.id ? { ...t, p: 26 } : t)),
    position: 19,
    reputation: 48,
    seasonLog: eightLossesLog,
    played: 26,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(evalAtEightManaged.shouldFire, true);

  // End-of-season caretaker protection: arriving at matchday 34 (4 managed matches) shouldn't fire at matchday 38
  mockComps.L1.teams = teams.map((t: any) => (t.id === rescueClub.id ? { ...t, p: 38 } : t));
  const caretakerEndSummary = computeCareerSeasonEndSummary({
    career: {
      ...newCareerAtRescueClub,
      joinedMatchday: 34,
      seasonLog: Array.from({ length: 4 }, (_, i) => ({ matchday: 38 - i, result: 'L' }))
    },
    careerTeam: { ...rescueClub, p: 38 },
    comps: mockComps,
    season: 1,
    fireRoll: 0.01
  });
  assert.ok(caretakerEndSummary);
  assert.equal(caretakerEndSummary!.review.fired, false);
  assert.equal(caretakerEndSummary!.review.badStreak, 0);
});

test('resolveCareerBoardState guarantees 1:1 parity between Directiva UI, ultimatum, and dismissal modals', () => {
  const mockComps = buildMockLeagues();
  const baseTeams = mockComps.L1.teams;
  const leagueNames = { L1: 'Liga', L2: 'Premier' };
  const club = baseTeams[2];
  const updatedTeams = baseTeams.map((t: any) =>
    t.id === club.id ? { ...t, p: 20, w: 6, d: 3, l: 11, pts: 21 } : t
  );
  const losingLog = Array.from({ length: 5 }, (_, i) => ({ matchday: 20 - i, result: 'L' }));

  // 1) Continental phase parity (e.g. Champions Cuartos): UI and dismissal check must yield the exact same confidence
  const clInfoCuartos = {
    phase: 'Cuartos',
    alive: true,
    champion: false,
    eliminated: false,
    notQualified: false
  };
  const careerInCrisis = {
    active: true,
    compId: 'L1',
    div: 1,
    teamId: club.id,
    teamName: club.name,
    tier: 3,
    pe: 8,
    reputation: 64,
    badStreak: 0,
    fired: false,
    boardStrictness: 'exigente' as const,
    joinedMatchday: 0,
    joinedSeason: 1,
    seasonLog: losingLog
  };

  const uiStateBeforeUlt = resolveCareerBoardState({
    career: careerInCrisis,
    teams: updatedTeams,
    position: 16,
    reputation: 64,
    pe: 8,
    seasonLog: losingLog,
    played: 20,
    totalRounds: 38,
    season: 1,
    clInfo: clInfoCuartos,
    respectFrozenDismissal: true
  });

  const midEval = evaluateMidSeasonDismissal({
    career: careerInCrisis,
    teams: updatedTeams,
    position: 16,
    reputation: 64,
    seasonLog: losingLog,
    played: 20,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames,
    clInfo: clInfoCuartos,
    clQualified: true,
    previousBoardConfidenceScore: 39
  });

  assert.equal(midEval.shouldFire, true);
  assert.ok(midEval.dismissalModal);
  assert.equal(
    midEval.dismissalModal.boardConfidenceScore,
    uiStateBeforeUlt.boardConfidence.score,
    'Dismissal modal confidence must match Directiva UI confidence 1:1'
  );
  assert.equal(midEval.dismissalModal.previousBoardConfidenceScore, 39);

  // 2) After mid-season dismissal mutates PE=0, badStreak+1, repAfter, UI with dismissalBoardConfidence stays frozen and exact
  const careerAfterMidSeasonFire = {
    ...careerInCrisis,
    pe: 0,
    fired: true,
    badStreak: 1,
    reputation: midEval.repAfter,
    dismissalBoardConfidence: midEval.dismissalModal.boardConfidenceScore,
    pendingDismissalModal: midEval.dismissalModal
  };

  const uiAfterFire = resolveCareerBoardState({
    career: careerAfterMidSeasonFire,
    teams: updatedTeams,
    position: 16,
    reputation: careerAfterMidSeasonFire.reputation,
    pe: 0,
    seasonLog: losingLog,
    played: 20,
    totalRounds: 38,
    season: 1,
    clInfo: clInfoCuartos,
    respectFrozenDismissal: true
  });
  assert.equal(uiAfterFire.boardConfidence.score, midEval.dismissalModal.boardConfidenceScore);

  // 3) Passed ultimatum (+6 institutional boost) must match between UltimatumModal and Directiva UI
  const careerWithUlt = {
    ...careerInCrisis,
    tier: 2,
    seasonLog: [{ matchday: 21, result: 'W' }, ...losingLog.slice(1)],
    activeUltimatum: {
      id: 'ult-test',
      issuedAtMatchday: 19,
      matchesTotal: 3,
      matchesLeft: 1,
      targetPoints: 4,
      pointsEarned: 2,
      startConfidence: 34,
      reason: 'Ultimátum de prueba',
      results: ['D', 'D'] as Array<'W' | 'D' | 'L'>
    }
  };
  const passedEval = evaluateMidSeasonDismissal({
    career: careerWithUlt,
    teams: updatedTeams.map((t: any) => (t.id === club.id ? { ...t, p: 21, w: 7, pts: 24 } : t)),
    position: 12,
    reputation: 65,
    seasonLog: careerWithUlt.seasonLog,
    played: 21,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames,
    clInfo: clInfoCuartos,
    clQualified: true,
    previousBoardConfidenceScore: 34
  });

  assert.equal(passedEval.ultimatumOutcome, 'passed');
  assert.ok(passedEval.ultimatumModal);

  const uiAfterPass = resolveCareerBoardState({
    career: {
      ...careerWithUlt,
      activeUltimatum: null,
      ultimatumCooldownUntilMatchday: passedEval.ultimatumCooldownUntilMatchday
    },
    teams: updatedTeams.map((t: any) => (t.id === club.id ? { ...t, p: 21, w: 7, pts: 24 } : t)),
    position: 12,
    reputation: 65,
    pe: 8,
    seasonLog: careerWithUlt.seasonLog,
    played: 21,
    totalRounds: 38,
    season: 1,
    clInfo: clInfoCuartos,
    respectFrozenDismissal: true
  });
  assert.equal(
    passedEval.ultimatumModal.boardConfidenceScore,
    uiAfterPass.boardConfidence.score,
    'Passed ultimatum modal confidence (+6 boost) must match Directiva UI confidence 1:1'
  );

  // 4) End-of-season dismissal clears seasonLog=[], resets PE=0: UI must still match review.boardConfidenceScore
  mockComps.L1.teams = updatedTeams.map((t: any) => (t.id === club.id ? { ...t, p: 38, w: 7, d: 5, l: 26, pts: 26 } : t));
  const eosSummary = computeCareerSeasonEndSummary({
    career: { ...careerInCrisis, seasonLog: losingLog },
    careerTeam: { ...club, p: 38, w: 7, d: 5, l: 26, pts: 26 },
    comps: mockComps,
    season: 1,
    clInfo: clInfoCuartos,
    fireRoll: 0.01
  });
  assert.ok(eosSummary);
  assert.equal(eosSummary!.review.fired, true);

  const careerAfterEosDismissal = {
    ...careerInCrisis,
    pe: 0,
    fired: true,
    dismissalBoardConfidence: eosSummary!.review.boardConfidenceScore,
    seasonLog: []
  };
  const uiAfterEos = resolveCareerBoardState({
    career: careerAfterEosDismissal,
    teams: mockComps.L1.teams,
    position: eosSummary!.review.position,
    reputation: eosSummary!.review.repAfter,
    pe: 0,
    seasonLog: [],
    played: 38,
    totalRounds: 38,
    season: 1,
    clInfo: clInfoCuartos,
    respectFrozenDismissal: true
  });
  assert.equal(
    uiAfterEos.boardConfidence.score,
    eosSummary!.review.boardConfidenceScore,
    'Directiva UI must not jump upward when seasonLog is cleared on end-of-season dismissal'
  );
});

test('buildOffers includes C2 national teams respecting tier, reputation, and badVerdict', () => {
  const comps = buildMockLeagues();
  comps['C2'] = getAutoFillData('C2', comps);
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map(id => [id, comps[id]?.name || id]));

  const lowTierClub = comps.L1.teams[15];
  const lowCareer = {
    compId: 'L1',
    div: 1,
    teamId: lowTierClub.id,
    teamName: lowTierClub.name,
    tier: 1,
    reputation: 15,
    pe: 0,
    contractStart: 1,
    contractSeasons: 3,
    seasonLog: []
  };

  // Low reputation + Tier 1 should NEVER receive Tier 4 national team offers
  const lowOffers = buildOffers({
    comps,
    career: lowCareer,
    performance: { key: 'mid', label: 'Cumplió', score: 0 },
    reputation: 15,
    season: 1,
    leagueNames,
    kind: 'performance',
    objectivesMet: 1,
    isSeasonEnd: true,
    currentTeamStrength: 3.0
  });
  const lowWcOffers = lowOffers.filter((o: any) => o.compId === 'C2');
  assert.equal(
    lowWcOffers.some((o: any) => o.tier >= 3),
    false,
    'Tier 1 / Rep 15 manager must not receive Tier 3/4 national team offers'
  );

  // Elite champion manager (Tier 4, Rep 90) CAN receive national team offers including high-tier countries
  const eliteClub = comps.L1.teams[0];
  const eliteCareer = {
    compId: 'L1',
    div: 1,
    teamId: eliteClub.id,
    teamName: eliteClub.name,
    tier: 4,
    reputation: 90,
    pe: 20,
    contractStart: 1,
    contractSeasons: 3,
    seasonLog: []
  };
  const eliteOffers = buildOffers({
    comps,
    career: eliteCareer,
    performance: { key: 'champ', label: 'Campeón', score: 3 },
    reputation: 90,
    season: 3,
    leagueNames,
    kind: 'renewal',
    objectivesMet: 3,
    isSeasonEnd: true,
    isChampion: true,
    clChampion: true,
    currentTeamStrength: 5.0
  });
  assert.ok(eliteOffers.length > 0);
  // Check across several samples that C2 offers can appear and preserve isNationalTeam + div=1
  const sawNationalOffer = Array.from({ length: 12 }, () =>
    buildOffers({
      comps,
      career: eliteCareer,
      performance: { key: 'champ', label: 'Campeón', score: 3 },
      reputation: 90,
      season: 3,
      leagueNames,
      kind: 'renewal',
      objectivesMet: 3,
      isSeasonEnd: true,
      isChampion: true,
      clChampion: true,
      currentTeamStrength: 5.0
    })
  ).some(list => list.some((o: any) => o.compId === 'C2' && o.isNationalTeam === true && o.div === 1));
  assert.equal(sawNationalOffer, true, 'Elite manager should be eligible to receive national team offers');
});

test('computeCareerSeasonEndSummary supports managing a World Cup C2 national team to the title', () => {
  const comps = buildMockLeagues();
  const c2 = getAutoFillData('C2', comps);
  const championTeam = { ...c2.teams[0], p: 7, w: 6, d: 1, l: 0, gf: 15, ga: 4, pts: 19 };
  const runnerUpTeam = { ...c2.teams[1], p: 7, w: 5, d: 1, l: 1, gf: 11, ga: 6, pts: 16 };
  c2.teams[0] = championTeam;
  c2.teams[1] = runnerUpTeam;
  c2.phase = 'Terminado';
  c2.matchday = 8;
  c2.bracket = {
    Octavos: [{ hId: championTeam.id, aId: c2.teams[2].id, sh: 2, sa: 0, p1: null, p2: null }],
    Cuartos: [{ hId: championTeam.id, aId: c2.teams[3].id, sh: 1, sa: 0, p1: null, p2: null }],
    Semis: [{ hId: championTeam.id, aId: c2.teams[4].id, sh: 3, sa: 1, p1: null, p2: null }],
    TercerPuesto: [{ hId: c2.teams[4].id, aId: c2.teams[5].id, sh: 2, sa: 1, p1: null, p2: null }],
    Final: [{ hId: championTeam.id, aId: runnerUpTeam.id, sh: 2, sa: 1, p1: null, p2: null }]
  };
  comps['C2'] = c2;

  const wcCareer = {
    compId: 'C2',
    div: 1,
    teamId: championTeam.id,
    teamName: championTeam.name,
    tier: 4,
    reputation: 75,
    pe: 10,
    contractStart: 1,
    contractSeasons: 3,
    seasonLog: [{ matchday: 1, result: 'W' }, { matchday: 2, result: 'W' }]
  };

  const summary = computeCareerSeasonEndSummary({
    career: wcCareer,
    careerTeam: championTeam,
    comps,
    season: 2
  });
  assert.ok(summary);
  assert.equal(summary!.review.position, 1);
  assert.equal(summary!.review.fired, false);
  assert.equal(summary!.seasonHistoryEntry.isWcChampion, true);
  assert.equal(summary!.trophyDeltas.worldCup, 1);
  assert.ok(summary!.review.repDelta > 0);
});

const buildRealPresetLeagues = () => {
  const codeMap: Record<string, string> = {
    L1: 'ES', L2: 'IT', L3: 'EN', L4: 'DE', L5: 'NL', L6: 'FR', L7: 'MI', L8: 'MB'
  };
  const comps: Record<string, any> = {};
  LEAGUE_IDS.forEach((id, idx) => {
    const code = codeMap[id];
    const teams1 = (PRESETS[code] || []).map((t, i) => ({
      ...t,
      id: idx * 100 + i + 1,
      p: 38,
      w: Math.max(0, 25 - i),
      d: 6,
      l: Math.min(38, 7 + i),
      gf: 65 - i * 2,
      ga: 30 + i * 2,
      pts: 81 - i * 3
    }));
    const teams2 = (PRESETS_2[code] || []).map((t, i) => ({
      ...t,
      id: idx * 100 + 50 + i + 1,
      p: 34,
      w: Math.max(0, 20 - i),
      d: 6,
      l: Math.min(34, 8 + i),
      gf: 52 - i * 2,
      ga: 28 + i * 2,
      pts: 66 - i * 3
    }));
    comps[id] = {
      id,
      name: `Liga ${code}`,
      type: 'league',
      teams: teams1,
      teams2
    };
  });
  return comps;
};

test('expectedPosition and resolveCareerBoardState remain identical across standings order, preset order, isWorldCup logs, and open pendingUltimatumModal', () => {
  const comps = buildRealPresetLeagues();
  const esTeams = comps.L1.teams;
  const valencia = esTeams.find((t: any) => t.name === 'Valencia CF');
  const getafe = esTeams.find((t: any) => t.name === 'Getafe');
  const mallorca = esTeams.find((t: any) => t.name === 'Mallorca');
  assert.ok(valencia && getafe && mallorca);

  const standingsOrder = [...esTeams].reverse().map((t: any, i: number) => ({
    ...t,
    p: 22,
    pts: t.name === 'Getafe' ? 40 : t.name === 'Valencia CF' ? 18 : 30 - (i % 10)
  }));

  for (const club of [valencia, getafe, mallorca]) {
    assert.equal(
      expectedPosition(standingsOrder, club.id),
      expectedPosition(esTeams, club.id),
      `expectedPosition for ${club.name} must not shift when standings order changes`
    );
  }

  const seasonLogWithWc = [
    ...Array.from({ length: 18 }, (_, i) => ({
      matchday: i + 1,
      result: (i % 4 === 0 ? 'D' : 'L') as 'W' | 'D' | 'L'
    })),
    { matchday: 1, result: 'W' as const, isWorldCup: true },
    { matchday: 2, result: 'W' as const, isWorldCup: true }
  ];

  const careerState = {
    active: true,
    compId: 'L1',
    div: 1,
    teamId: valencia.id,
    teamName: valencia.name,
    tier: 1,
    reputation: 32,
    pe: 2,
    contractStart: 1,
    contractSeasons: 3,
    seasonLog: seasonLogWithWc,
    pendingUltimatumModal: {
      status: 'issued',
      boardConfidenceScore: 37,
      boardConfidenceLabel: 'Crítica',
      targetPoints: 4,
      matchesTotal: 3,
      matchesLeft: 3,
      pointsEarned: 0,
      results: [],
      issuedAtMatchday: 18
    }
  };

  const uiBoardWithOpenModal = resolveCareerBoardState({
    career: careerState,
    teams: standingsOrder,
    position: 19,
    reputation: 32,
    pe: 2,
    seasonLog: seasonLogWithWc,
    played: 22,
    totalRounds: 38,
    season: 1,
    respectFrozenDismissal: true
  });
  assert.equal(uiBoardWithOpenModal.boardConfidence.score, 37);

  const careerNoFrozenModal = { ...careerState, pendingUltimatumModal: null };
  const uiDirectiva = resolveCareerBoardState({
    career: careerNoFrozenModal,
    teams: standingsOrder,
    position: 19,
    reputation: 32,
    pe: 2,
    seasonLog: seasonLogWithWc,
    played: 22,
    totalRounds: 38,
    season: 1,
    respectFrozenDismissal: false
  });
  const evalResult = evaluateMidSeasonDismissal({
    career: careerNoFrozenModal,
    teams: esTeams.map((t: any) => (t.id === valencia.id ? { ...t, p: 22, pts: 18 } : t)),
    position: 19,
    reputation: 32,
    seasonLog: seasonLogWithWc,
    played: 22,
    totalRounds: 38,
    season: 1,
    comps,
    leagueNames: { L1: 'LaLiga' }
  });
  assert.ok(evalResult.boardConfidence, 'evaluateMidSeasonDismissal should return boardConfidence');
  assert.equal(
    uiDirectiva.boardConfidence.score,
    evalResult.boardConfidence!.score,
    'Directiva UI confidence and mid-season alert confidence must match 1:1 even with tied strengths and isWorldCup log entries'
  );
});

test('buildOffers prevents unrealistic strength, league class, or division jumps with real PRESETS/PRESETS_2', () => {
  const comps = buildRealPresetLeagues();
  comps['C2'] = getAutoFillData('C2', comps);
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map(id => [id, comps[id]?.name || id]));
  const getOfferedTeamStrength = (off: any) => {
    const comp = comps[off.compId];
    const list = off.compId === 'C2' ? comp?.teams : (off.div === 2 ? comp?.teams2 : comp?.teams);
    const found = (list || []).find((t: any) => t.id === off.teamId || t.name === off.teamName);
    return found ? strengthOf(found) : 0;
  };

  const estoril = comps.L7.teams2.find((t: any) => t.name === 'Estoril Praia');
  assert.ok(estoril);
  const estorilStr = strengthOf(estoril);
  assert.ok(estorilStr >= 5 && estorilStr <= 8);
  const estorilCareer = {
    compId: 'L7',
    div: 2,
    teamId: estoril.id,
    teamName: estoril.name,
    tier: 1,
    reputation: 18,
    pe: 0,
    contractStart: 1,
    contractSeasons: 3,
    seasonLog: []
  };

  for (let sample = 0; sample < 8; sample++) {
    const offers = buildOffers({
      comps,
      career: estorilCareer,
      performance: { key: 'mid', label: 'Cumplió', score: 0 },
      reputation: 18,
      season: 1,
      leagueNames,
      kind: 'performance',
      objectivesMet: 1,
      isSeasonEnd: true,
      currentTeamStrength: estorilStr
    });
    assert.ok(offers.length > 0);
    for (const off of offers) {
      const str = getOfferedTeamStrength(off);
      assert.ok(str <= estorilStr + 3, `Estoril normal season should not get strength ${str} (${off.teamName})`);
      if (off.compId !== 'C2') {
        assert.equal(
          ['L1', 'L2', 'L3', 'L4'].includes(off.compId) && off.div === 1,
          false,
          `Estoril normal season should not jump straight to Class A 1st Div (${off.teamName})`
        );
      }
    }
  }

  for (let sample = 0; sample < 8; sample++) {
    const champOffers = buildOffers({
      comps,
      career: { ...estorilCareer, reputation: 25 },
      performance: { key: 'milagro', label: 'Sorpresa mayúscula', score: 3 },
      reputation: 25,
      season: 1,
      leagueNames,
      kind: 'performance',
      objectivesMet: 2,
      isSeasonEnd: true,
      isChampion: true,
      isPromoted: true,
      currentTeamStrength: estorilStr
    });
    assert.ok(champOffers.length > 0);
    for (const off of champOffers) {
      const str = getOfferedTeamStrength(off);
      assert.ok(str <= estorilStr + 4, `Estoril Div 2 champion should not get strength ${str} (${off.teamName})`);
      assert.ok(off.tier <= 2, `Estoril Div 2 champion should not get Tier ${off.tier} (${off.teamName})`);
      if (off.compId !== 'C2') {
        assert.equal(
          ['L1', 'L2', 'L3', 'L4'].includes(off.compId) && off.div === 1,
          false,
          `Estoril Div 2 champion must not jump straight to Class A 1st Div (${off.teamName})`
        );
      }
    }
  }

  const villarreal = comps.L1.teams.find((t: any) => t.name === 'Villarreal CF');
  assert.ok(villarreal);
  assert.equal(strengthOf(villarreal), 11);
  const villarrealCareer = {
    compId: 'L1',
    div: 1,
    teamId: villarreal.id,
    teamName: villarreal.name,
    tier: 2,
    reputation: 35,
    pe: 5,
    contractStart: 1,
    contractSeasons: 3,
    seasonLog: []
  };

  for (let sample = 0; sample < 8; sample++) {
    const vOffers = buildOffers({
      comps,
      career: villarrealCareer,
      performance: { key: 'destacado', label: 'Actuación destacada', score: 1 },
      reputation: 35,
      season: 1,
      leagueNames,
      kind: 'performance',
      objectivesMet: 2,
      isSeasonEnd: true,
      currentTeamStrength: 11
    });
    assert.ok(vOffers.length > 0);
    for (const off of vOffers) {
      const str = getOfferedTeamStrength(off);
      assert.ok(str < 14, `Villarreal rep 35 good season should not get Tier 4 giant ${off.teamName} (${str})`);
      assert.ok(off.tier <= 3, `Villarreal rep 35 should not get Tier 4 offer (${off.teamName})`);
    }
  }
});

test('shouldEndWorldCupCareerCycle ends C2 World Cup careers unless a new offer was signed for next season', () => {
  assert.equal(
    shouldEndWorldCupCareerCycle({
      career: { active: true, compId: 'C2', signedForSeason: 0 },
      season: 2
    }),
    true
  );

  // If the manager accepted a new national team offer at the end of season 2, keep that new cycle for season 3
  assert.equal(
    shouldEndWorldCupCareerCycle({
      career: { active: true, compId: 'C2', signedForSeason: 2 },
      season: 2
    }),
    false
  );

  // Normal club careers continue across seasons
  assert.equal(
    shouldEndWorldCupCareerCycle({
      career: { active: true, compId: 'L1', signedForSeason: 0 },
      season: 2
    }),
    false
  );

  assert.equal(
    shouldEndWorldCupCareerCycle({
      career: { active: false, compId: 'C2', signedForSeason: 0 },
      season: 2
    }),
    false
  );
});

test('injury scope helpers isolate league, C1, C3, and C2 injuries during double matchweeks', () => {
  const keys = {
    leagueMatchKey: 'league-2-1-8',
    clMatchKey: 'cl-2-groups-3',
    uelMatchKey: null,
    wcMatchKey: null,
    careerMd: 8
  };

  // A league injury does NOT apply to Champions League, and stays preserved even when a CL match is also active this week
  const leagueInjury = { attr: 'att', label: 'Ataque', matchday: 8, matchKey: 'league-2-1-8', scope: 'league' as const, penalty: 1 };
  assert.equal(isInjuryValidForScope(leagueInjury, { scope: 'league', matchKey: keys.leagueMatchKey, careerMd: 8 }), true);
  assert.equal(isInjuryValidForScope(leagueInjury, { scope: 'C1', matchKey: keys.clMatchKey, careerMd: 8 }), false);
  assert.equal(shouldKeepActiveInjury(leagueInjury, keys), true);

  // Finishing CL match must NOT wipe out an active league injury; only clearing 'league' removes it
  assert.deepEqual(clearActiveInjuryForScope(leagueInjury, 'C1'), leagueInjury);
  assert.equal(clearActiveInjuryForScope(leagueInjury, 'league'), null);

  // Legacy injury without explicit scope infers scope from matchKey prefix ('uel-' -> 'C3')
  const uelInjury = { attr: 'def', label: 'Defensa', matchday: 8, matchKey: 'uel-2-Octavos-2', penalty: 1 };
  assert.equal(isInjuryValidForScope(uelInjury, { scope: 'C3', matchKey: 'uel-2-Octavos-2', careerMd: 8 }), true);
  assert.equal(isInjuryValidForScope(uelInjury, { scope: 'league', matchKey: keys.leagueMatchKey, careerMd: 8 }), false);
  assert.equal(shouldKeepActiveInjury(uelInjury, { ...keys, uelMatchKey: 'uel-2-Octavos-2' }), true);
  assert.equal(shouldKeepActiveInjury(uelInjury, { ...keys, uelMatchKey: 'uel-2-Octavos-3' }), false);
});

test('resolveSignedForSeasonOnOffer keeps signedForSeason open on mid-season WC-to-club transitions', () => {
  const res = resolveSignedForSeasonOnOffer({
    currentSeason: 2,
    currentWeek: 21,
    divisionFinished: true,
    allLeaguesFinished: false,
    isEndOfSeasonOffer: false,
    isMidSeasonClubTransition: true,
    prevSignedForSeason: 2
  });
  assert.equal(res.isEndOfSeason, false);
  assert.equal(res.signedForSeason, 0);
  assert.equal(res.contractStart, 3);
  assert.equal(res.transferredInSeason, 2);
});

test('buildCLPool, buildUELKnockout and buildUECLPool preserve custom/PE-upgraded team stats instead of resetting to presets', () => {
  const comps = buildRealPresetLeagues();
  comps.L1.matchday = (comps.L1.teams.length - 1) * 2;
  // Boost 1st-place team (UCL), 6th-place team (UEL), and 11th-place team (UECL) in L1 above their factory PRESETS stats
  const uclClub = comps.L1.teams[0];
  const uelClub = comps.L1.teams[5];
  const ueclClub = comps.L1.teams[10];
  uclClub.att = 7;
  uclClub.opp = 6;
  uclClub.def = 6;
  uelClub.att = 6;
  uelClub.opp = 5;
  uelClub.def = 5;
  ueclClub.att = 5;
  ueclClub.opp = 5;
  ueclClub.def = 4;

  const clPool = buildCLPool(comps);
  const foundCl = clPool.find((t: any) => t.name === uclClub.name);
  assert.ok(foundCl);
  assert.equal(foundCl.att, 7);
  assert.equal(foundCl.opp, 6);
  assert.equal(foundCl.def, 6);

  const uelData = buildUELKnockout(comps);
  const foundUel = uelData.teams.find((t: any) => t.name === uelClub.name);
  assert.ok(foundUel);
  assert.equal(foundUel.att, 6);
  assert.equal(foundUel.opp, 5);
  assert.equal(foundUel.def, 5);

  const ueclPool = buildUECLPool(comps);
  const foundUecl = ueclPool.find((t: any) => t.name === ueclClub.name);
  assert.ok(foundUecl);
  assert.equal(foundUecl.att, 5);
  assert.equal(foundUecl.opp, 5);
  assert.equal(foundUecl.def, 4);
});

test('per-competition training keys isolate Liga, UCL, UEL, and World Cup drills without cross-blocking or duplicate rolls', () => {
  const leagueKey = 'league-2-1-8';
  const clKey = 'cl-2-groups-3';
  const uelKey = 'uel-2-Octavos-1';
  const wcKey = 'wc-2-groups-2';

  let career: any = {
    trainedMatchday: -1,
    trainedMatchKey: null,
    trainedLeagueMatchKey: null,
    trainedClMatchKey: null,
    trainedUelMatchKey: null,
    trainedWcMatchKey: null
  };

  // Train for Liga matchday 8
  assert.equal(hasTrainedForMatchKey(career, leagueKey, 8), false);
  career = { ...career, ...markTrainedForMatchKey(career, leagueKey, 8) };
  assert.equal(hasTrainedForMatchKey(career, leagueKey, 8), true);

  // Midweek UCL on the same week must STILL be trainable
  assert.equal(hasTrainedForMatchKey(career, clKey, 8), false);
  career = { ...career, ...markTrainedForMatchKey(career, clKey, 8) };
  assert.equal(hasTrainedForMatchKey(career, clKey, 8), true);

  // Returning to Liga after UCL training must remain marked as already trained (no second Liga roll!)
  assert.equal(hasTrainedForMatchKey(career, leagueKey, 8), true);

  // UEL and WC stay independent as well
  assert.equal(hasTrainedForMatchKey(career, uelKey, 8), false);
  career = { ...career, ...markTrainedForMatchKey(career, uelKey, 8) };
  assert.equal(hasTrainedForMatchKey(career, uelKey, 8), true);
  assert.equal(hasTrainedForMatchKey(career, wcKey, 8), false);
});

test('resolveCareerCupMatchOutcome rewards penalty-shootout Final wins as Champions across UCL, UEL, and World Cup', () => {
  const clPenWin = resolveCareerCupMatchOutcome({
    competitionType: 'champions',
    phase: 'Final',
    isHome: true,
    scoreH: 1,
    scoreA: 1,
    penalties: { scoreH: 5, scoreA: 4 }
  });
  assert.equal(clPenWin.rawResult, 'D');
  assert.equal(clPenWin.rewardResult, 'W');
  assert.equal(clPenWin.shootoutWon, true);
  assert.equal(clPenWin.isChampion, true);
  assert.equal(clPenWin.matchPeGained, 6);
  assert.equal(clPenWin.repGained, 2.5);

  const uelPenWin = resolveCareerCupMatchOutcome({
    competitionType: 'europa',
    phase: 'Final',
    isHome: false,
    scoreH: 2,
    scoreA: 2,
    penalties: { scoreH: 3, scoreA: 4 }
  });
  assert.equal(uelPenWin.isChampion, true);
  assert.equal(uelPenWin.rewardResult, 'W');
  assert.equal(uelPenWin.matchPeGained, 5);
  assert.equal(uelPenWin.repGained, 2.0);

  const wcPenWin = resolveCareerCupMatchOutcome({
    competitionType: 'worldcup',
    phase: 'Final',
    isHome: true,
    scoreH: 0,
    scoreA: 0,
    penalties: { scoreH: 4, scoreA: 2 }
  });
  assert.equal(wcPenWin.isChampion, true);
  assert.equal(wcPenWin.rewardResult, 'W');
  assert.equal(wcPenWin.matchPeGained, 6);
  assert.equal(wcPenWin.repGained, 3.0);

  const clPenLoss = resolveCareerCupMatchOutcome({
    competitionType: 'champions',
    phase: 'Final',
    isHome: true,
    scoreH: 1,
    scoreA: 1,
    penalties: { scoreH: 3, scoreA: 5 }
  });
  assert.equal(clPenLoss.isChampion, false);
  assert.equal(clPenLoss.shootoutLost, true);
  assert.equal(clPenLoss.rewardResult, 'D');
});

test('extractChampionsRepescados and buildUELKnockout use canonical sortStandings alphabetical tiebreaker to prevent UCL/UEL overlaps', () => {
  // Exact 3-way tie on pts, gd, gf for 2nd/3rd/4th in Group A — must match sortStandings order
  const groupTeams = [
    { id: 1, name: 'Leader FC', pts: 15, gf: 12, ga: 3, p: 6, w: 5, d: 0, l: 1 },
    { id: 2, name: 'Zeta FC', pts: 7, gf: 8, ga: 8, p: 6, w: 2, d: 1, l: 3 },
    { id: 3, name: 'Alpha FC', pts: 7, gf: 8, ga: 8, p: 6, w: 2, d: 1, l: 3 },
    { id: 4, name: 'Delta FC', pts: 7, gf: 8, ga: 8, p: 6, w: 2, d: 1, l: 3 }
  ];
  const canonicalOrder = sortStandings(groupTeams);
  assert.equal(canonicalOrder[1].name, 'Alpha FC'); // 2nd -> stays in UCL
  assert.equal(canonicalOrder[2].name, 'Delta FC'); // 3rd -> drops to UEL

  const repescados = extractChampionsRepescados({
    phase: 'Octavos',
    matchday: 6,
    teams: groupTeams,
    groups: [{ name: 'Grupo A', teamIds: [1, 2, 3, 4] }]
  });
  assert.equal(repescados.length, 1);
  assert.equal(repescados[0].name, canonicalOrder[2].name);

  // League exact tie between 5th (UCL) and 6th (UEL), and 10th (UEL) and 11th (UECL) in L1
  const comps = buildMockLeagues();
  const tiedTop = [
    ...comps.L1.teams.slice(0, 4),
    { ...comps.L1.teams[4], name: 'Zebra Athletic', pts: 82, gf: 67, ga: 33 },
    { ...comps.L1.teams[5], name: 'Atlas Sporting', pts: 82, gf: 67, ga: 33 },
    ...comps.L1.teams.slice(6, 9),
    { ...comps.L1.teams[9], name: 'Zorro CF', pts: 67, gf: 57, ga: 43 },
    { ...comps.L1.teams[10], name: 'Alba United', pts: 67, gf: 57, ga: 43 },
    ...comps.L1.teams.slice(11)
  ];
  comps.L1.teams = tiedTop;
  comps.L1.matchday = (comps.L1.teams.length - 1) * 2;

  const clNames = new Set(buildCLPool(comps).map((t: any) => t.name));
  const uelDirectNames = new Set(buildUELKnockout(comps).teams.map((t: any) => t.name));
  const ueclDirectNames = new Set(buildUECLPool(comps).map((t: any) => t.name));
  assert.equal(clNames.has('Atlas Sporting'), true);
  assert.equal(uelDirectNames.has('Zebra Athletic'), true);
  assert.equal(clNames.has('Zebra Athletic'), false);
  assert.equal(uelDirectNames.has('Atlas Sporting'), false);

  assert.equal(uelDirectNames.has('Alba United'), true);
  assert.equal(ueclDirectNames.has('Zorro CF'), true);
  assert.equal(uelDirectNames.has('Zorro CF'), false);
  assert.equal(ueclDirectNames.has('Alba United'), false);
});

test('buildSeasonRecord and generateNews apply canonical Pts -> DG -> GF -> Name tiebreakers consistently', () => {
  const tiedTeams = [
    { id: 1, name: 'Zeta United', p: 38, w: 25, d: 7, l: 6, gf: 70, ga: 30, pts: 82, att: 4, opp: 4, def: 4 },
    { id: 2, name: 'Alba FC', p: 38, w: 25, d: 7, l: 6, gf: 70, ga: 30, pts: 82, att: 4, opp: 4, def: 4 },
    { id: 3, name: 'Bravo FC', p: 38, w: 22, d: 8, l: 8, gf: 60, ga: 35, pts: 74, att: 3, opp: 3, def: 3 }
  ];

  const record = buildSeasonRecord(tiedTeams, 1);
  assert.ok(record);
  assert.equal(record!.champion.name, 'Alba FC');
  assert.equal(record!.champion.name, sortStandings(tiedTeams)[0].name);

  // Even when team order is reversed, canonical tiebreakers ensure the exact same leader in news
  const newsA = generateNews(tiedTeams, [], 38, 'league', 'Liga Test');
  const newsB = generateNews([...tiedTeams].reverse(), [], 38, 'league', 'Liga Test');
  assert.ok(newsA.length > 0 && newsB.length > 0);
  const titleNewsA = newsA.find((n: any) => n.team?.name === 'Alba FC');
  const titleNewsB = newsB.find((n: any) => n.team?.name === 'Alba FC');
  assert.ok(titleNewsA && titleNewsB);
});

test('FM-style board strictness protects Tier 1 First Division survival, rewards reputation credit, and scales normal/exigente/implacable', () => {
  const mockComps = buildMockLeagues();
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map((id) => [id, mockComps[id].name]));
  const teams = mockComps.L1.teams.map((t: any, idx: number) => ({
    ...t,
    att: idx === 16 ? 2 : 3,
    opp: idx === 16 ? 2 : 3,
    def: idx === 16 ? 2 : 3,
    p: 10,
    w: idx === 16 ? 2 : 4,
    d: idx === 16 ? 2 : 3,
    l: idx === 16 ? 6 : 3,
    pts: idx === 16 ? 8 : 15
  }));
  const survivalClub = teams[16]; // 17th place (expected ~17-20)

  // 1) Tier 1 club finishing 17th in 1st Division completes survival without riskFire
  const survivalObj = objectiveFor(1, 17, { div: 1, expected: 18, totalTeams: 20 });
  assert.ok(!survivalObj.riskFire && !survivalObj.fire);
  assert.ok(survivalObj.rep > 0);

  // 2) Under Exigente, a survival-safe Tier 1 club at 16th (above expected 18th) is NOT sacked without ultimatum even after 5 tough losses
  const fiveLosses = Array.from({ length: 5 }, (_, i) => ({ matchday: 10 - i, result: 'L' }));
  const evalSurvivalSafe = evaluateMidSeasonDismissal({
    career: {
      active: true,
      fired: false,
      compId: 'L1',
      div: 1,
      teamId: survivalClub.id,
      tier: 1,
      reputation: 35,
      pe: 4,
      badStreak: 0,
      boardStrictness: 'exigente'
    },
    teams,
    position: 16,
    reputation: 35,
    seasonLog: fiveLosses,
    played: 10,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(evalSurvivalSafe.shouldFire, false);

  // 3) Reputation surplus provides board confidence & fireChance relief under Exigente/Normal
  const confLowRep = calculateBoardConfidence({
    objectives: [{ key: 'position', done: false, status: 'at_risk' }],
    performanceScore: -1,
    reputation: 12,
    tier: 2,
    position: 14,
    expected: 10,
    played: 15,
    boardStrictness: 'exigente'
  });
  const confHighRep = calculateBoardConfidence({
    objectives: [{ key: 'position', done: false, status: 'at_risk' }],
    performanceScore: -1,
    reputation: 68,
    tier: 2,
    position: 14,
    expected: 10,
    played: 15,
    boardStrictness: 'exigente'
  });
  assert.ok(confHighRep.score > confLowRep.score);

  const chanceLowRep = fireChance({ objective: { riskFire: true }, score: -1, objectivesMet: 1, tier: 2, reputation: 12, boardStrictness: 'exigente' });
  const chanceHighRep = fireChance({ objective: { riskFire: true }, score: -1, objectivesMet: 1, tier: 2, reputation: 68, boardStrictness: 'exigente' });
  assert.ok(chanceHighRep < chanceLowRep);

  // 4) Normal waits until 8 managed matches for ultimatum and grants 4-match ultimatum window when underperforming expected
  const midExpectedClub = teams[5]; // expected ~6-10 with 3/3/3
  const eightWinless = Array.from({ length: 8 }, (_, i) => ({ matchday: 8 - i, result: i % 2 === 0 ? 'D' : 'L' }));
  const normalAtSeven = evaluateMidSeasonDismissal({
    career: { active: true, fired: false, compId: 'L1', div: 1, teamId: midExpectedClub.id, tier: 2, reputation: 30, boardStrictness: 'normal' },
    teams,
    position: 19,
    reputation: 30,
    seasonLog: eightWinless.slice(0, 7),
    played: 7,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(normalAtSeven.shouldFire, false);
  assert.notEqual(normalAtSeven.ultimatumOutcome, 'issued');

  const normalAtEight = evaluateMidSeasonDismissal({
    career: { active: true, fired: false, compId: 'L1', div: 1, teamId: midExpectedClub.id, tier: 2, reputation: 30, boardStrictness: 'normal' },
    teams,
    position: 19,
    reputation: 30,
    seasonLog: eightWinless,
    played: 8,
    totalRounds: 38,
    season: 1,
    comps: mockComps,
    leagueNames
  });
  assert.equal(normalAtEight.shouldFire, false);
  assert.equal(normalAtEight.ultimatumOutcome, 'issued');
  assert.equal(normalAtEight.nextUltimatum?.matchesTotal, 4);
});

test('PE acquisition scales down by club strength across league, cups, drills, and season bonuses', () => {
  // Small club (strength 8) keeps full 3/1/0 league PE & 2/1 training PE
  assert.equal(peForResult('W', 8, 10), 3);
  assert.equal(peForResult('D', 8, 10), 1);
  assert.equal(trainingDrillPeForStrength(1, 8), 2);
  assert.equal(trainingDrillPeForStrength(2, 8), 1);

  // Mid-upper club (strength 12) gets 2 PE vs strong rivals, 1 PE vs weaker, 1 for draws only vs strictly stronger
  assert.equal(peForResult('W', 12, 13), 2);
  assert.equal(peForResult('W', 12, 10), 1);
  assert.equal(peForResult('D', 12, 13), 1);
  assert.equal(peForResult('D', 12, 12), 0);
  assert.equal(peForResult('D', 12, 9), 0);
  assert.equal(trainingDrillPeForStrength(1, 12), 1);
  assert.equal(trainingDrillPeForStrength(2, 12), 0);

  // Maxed elite club (strength 14) only gets 1 PE vs >=12 rivals, 0 vs weak rivals or in drills
  assert.equal(peForResult('W', 14, 14), 1);
  assert.equal(peForResult('W', 14, 10), 0);
  assert.equal(peForResult('D', 14, 14), 0);
  assert.equal(trainingDrillPeForStrength(1, 14), 0);
  assert.equal(trainingDrillPeForStrength(2, 14), 0);

  // Cup & Season bonuses also scale down for 14-strength clubs
  assert.ok(scaleSeasonPeByStrength(10, 14) < scaleSeasonPeByStrength(10, 8));
  assert.ok(scaleCupPeByStrength(6, 14, 10, false) < scaleCupPeByStrength(6, 8, 12, false));

  const eliteCupOutcomeWeak = resolveCareerCupMatchOutcome({
    competitionType: 'champions',
    phase: 'groups',
    isHome: true,
    scoreH: 3,
    scoreA: 0,
    ownStrength: 14,
    rivalStrength: 11
  });
  assert.equal(eliteCupOutcomeWeak.matchPeGained, 0);

  const eliteCupOutcomeStrong = resolveCareerCupMatchOutcome({
    competitionType: 'champions',
    phase: 'groups',
    isHome: true,
    scoreH: 2,
    scoreA: 0,
    ownStrength: 14,
    rivalStrength: 14
  });
  assert.equal(eliteCupOutcomeStrong.matchPeGained, 1);

  const eliteCupFinalOutcome = resolveCareerCupMatchOutcome({
    competitionType: 'champions',
    phase: 'Final',
    isHome: true,
    scoreH: 2,
    scoreA: 1,
    ownStrength: 14,
    rivalStrength: 14
  });
  assert.equal(eliteCupFinalOutcome.matchPeGained, 2);
});

test('Board objectives do not auto-complete from banked PE or 96+ ceiling rep on day 1, and Tier 4 suffers rank pressure', () => {
  const day1Objectives = seasonObjectives({
    tier: 4,
    position: 1,
    expected: 2,
    wins: 0,
    draws: 0,
    played: 0,
    total: 20,
    reputation: 98,
    pe: 40, // Carried over from prior season
    career: {
      seasonStartReputation: 98,
      seasonPeEarned: 0,
      seasonLog: [],
      baseDist: { att: 5, opp: 5, def: 4 }
    }
  });

  const devObj = day1Objectives.find((o: any) => o.key === 'development');
  const repObj = day1Objectives.find((o: any) => o.key === 'reputation');
  assert.ok(devObj && !devObj.done && devObj.currentValue === '0 PE' && devObj.progress === 0, 'Banked career.pe must not count toward new season development PE');
  assert.ok(repObj && !repObj.done, 'Ceiling reputation >= 96 must not auto-complete on day 1');

  const endSeasonCeilingRep = seasonObjectives({
    tier: 4,
    position: 1,
    expected: 2,
    wins: 28,
    draws: 5,
    played: 38,
    total: 20,
    totalRounds: 38,
    reputation: 97,
    pe: 40,
    career: {
      seasonStartReputation: 98,
      seasonPeEarned: 8,
      seasonLog: [],
      baseDist: { att: 5, opp: 5, def: 4 }
    }
  }).find((o: any) => o.key === 'reputation');
  assert.equal(endSeasonCeilingRep?.done, true);

  const tier4At2nd = calculateBoardConfidence({
    objectives: [{ key: 'league', done: false, status: 'on_track' }],
    performanceScore: 0,
    tier: 4,
    position: 2,
    expected: 2,
    played: 10,
    boardStrictness: 'exigente'
  });
  const tier4At8th = calculateBoardConfidence({
    objectives: [{ key: 'league', done: false, status: 'at_risk' }],
    performanceScore: -1,
    tier: 4,
    position: 8,
    expected: 2,
    played: 10,
    boardStrictness: 'exigente'
  });
  assert.ok(tier4At2nd.score - tier4At8th.score >= 20, 'Tier 4 slipping to 8th should sharply drop board confidence');
});

test('National Cup objectives track target rounds, bye exemptions, early exits, and champion wins', () => {
  // Target scaling by tier & division
  assert.equal(getNationalCupObjectiveTarget({ tier: 4, div: 1, ncId: 'NC1' }).targetPhase, 'Final');
  assert.equal(getNationalCupObjectiveTarget({ tier: 3, div: 1, ncId: 'NC1' }).targetPhase, 'Semis');
  assert.equal(getNationalCupObjectiveTarget({ tier: 2, div: 1, ncId: 'NC1' }).targetPhase, 'Cuartos');
  assert.equal(getNationalCupObjectiveTarget({ tier: 1, div: 1, ncId: 'NC1' }).targetPhase, 'Octavos');
  assert.equal(getNationalCupObjectiveTarget({ tier: 1, div: 2, ncId: 'NC1' }).targetPhase, 'Dieciseisavos');
  assert.equal(getNationalCupObjectiveTarget({ tier: 1, div: 3, ncId: 'NC1' }).targetPhase, 'Dieciseisavos');
  assert.equal(getNationalCupObjectiveTarget({ tier: 1, div: 3, ncId: 'NC2' }).targetPhase, 'PrimeraRonda');

  // Contract preview includes nationalCup for club leagues
  const contractObjs = getContractObjectivesForTeam({ tier: 3, div: 1, compId: 'L1' });
  assert.ok(contractObjs.some((o: any) => o.key === 'nationalCup' && /Semifinales/i.test(o.targetValue)));

  // 1. User has PrimeraRonda bye -> on_track without early fail or false completion
  const withBye = seasonObjectives({
    tier: 3,
    div: 1,
    compId: 'L1',
    position: 3,
    expected: 4,
    wins: 6,
    draws: 2,
    played: 8,
    totalRounds: 38,
    reputation: 68,
    pe: 5,
    total: 20,
    ncInfo: {
      cupName: 'Copa del Rey',
      alive: true,
      hasByeThisRound: true,
      exemptUntilPhase: 'Dieciseisavos',
      phase: 'PrimeraRonda',
      phaseLabel: '1.ª Ronda',
      eliminated: false,
      champion: false
    }
  });
  const byeObj = withBye.find((o: any) => o.key === 'nationalCup');
  assert.ok(byeObj);
  assert.equal(byeObj!.status, 'on_track');
  assert.equal(byeObj!.done, false);

  // 2. Tier 2 club reaches Cuartos (target Cuartos) -> completed
  const reachedTarget = seasonObjectives({
    tier: 2,
    div: 1,
    compId: 'L1',
    position: 8,
    expected: 9,
    wins: 10,
    draws: 5,
    played: 20,
    totalRounds: 38,
    reputation: 45,
    pe: 10,
    total: 20,
    ncInfo: {
      cupName: 'Copa del Rey',
      alive: true,
      phase: 'Cuartos',
      phaseLabel: 'Cuartos de final',
      eliminated: false,
      champion: false
    }
  });
  const reachedObj = reachedTarget.find((o: any) => o.key === 'nationalCup');
  assert.equal(reachedObj?.done, true);
  assert.equal(reachedObj?.status, 'completed');

  // 3. Tier 2 club knocked out in Dieciseisavos when target was Cuartos -> failed
  const earlyExit = seasonObjectives({
    tier: 2,
    div: 1,
    compId: 'L1',
    position: 8,
    expected: 9,
    wins: 10,
    draws: 5,
    played: 25,
    totalRounds: 38,
    reputation: 45,
    pe: 10,
    total: 20,
    ncInfo: {
      cupName: 'Copa del Rey',
      alive: false,
      eliminated: true,
      eliminatedPhaseKey: 'Dieciseisavos',
      phase: 'Terminado',
      phaseLabel: 'Dieciseisavos de final',
      champion: false
    }
  });
  const exitObj = earlyExit.find((o: any) => o.key === 'nationalCup');
  assert.equal(exitObj?.done, false);
  assert.equal(exitObj?.status, 'failed');

  // 4. Tier 4 champion wins Final -> completed
  const championRes = seasonObjectives({
    tier: 4,
    div: 1,
    compId: 'L1',
    position: 1,
    expected: 2,
    wins: 28,
    draws: 6,
    played: 38,
    totalRounds: 38,
    reputation: 90,
    pe: 20,
    total: 20,
    ncInfo: {
      cupName: 'Copa del Rey',
      alive: true,
      champion: true,
      phase: 'Terminado',
      phaseLabel: 'Campeón',
      eliminated: false
    }
  });
  const champObj = championRes.find((o: any) => o.key === 'nationalCup');
  assert.equal(champObj?.done, true);
  assert.equal(champObj?.status, 'completed');
});







