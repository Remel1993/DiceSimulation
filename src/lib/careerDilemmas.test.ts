import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREER_DILEMMA_CATALOG,
  DILEMMA_COOLDOWN_WEEKS,
  applyCareerDilemmaChoice,
  attachWeeklyDilemmaIfEligible,
  buildCurrentDecisionStats,
  extractLastMatchSummary,
  maybeGenerateCareerDilemma
} from './careerDilemmas';

test('maybeGenerateCareerDilemma respects early match guard, cooldown, and avoids repeating recent dilemmas', () => {
  const early = maybeGenerateCareerDilemma({
    career: { active: true, seasonLog: [{ matchday: 1 }], morale: 60, fatigue: 50 },
    currentWeek: 6,
    teamName: 'Algeciras CF',
    rng: () => 0.1
  });
  assert.equal(early.dilemma, null);

  const triggered = maybeGenerateCareerDilemma({
    career: {
      active: true,
      seasonLog: [{ matchday: 1 }, { matchday: 2 }],
      morale: 60,
      fatigue: 50,
      nextDilemmaWeek: 5,
      recentDilemmaIds: CAREER_DILEMMA_CATALOG.slice(0, 12).map(d => d.id)
    },
    currentWeek: 6,
    teamName: 'Algeciras CF',
    rng: () => 0.2
  });

  assert.ok(triggered.dilemma);
  assert.equal(triggered.nextDilemmaWeek, 6 + DILEMMA_COOLDOWN_WEEKS);
  assert.equal(triggered.lastDilemmaCheckedWeek, 6);
  assert.ok(triggered.dilemma.prompt.includes('Algeciras CF'));
  assert.ok(!CAREER_DILEMMA_CATALOG.slice(0, 12).some(d => d.id === triggered.dilemma?.id));

  // Same week should never double-trigger
  const sameWeek = maybeGenerateCareerDilemma({
    career: {
      active: true,
      seasonLog: [{ matchday: 1 }, { matchday: 2 }],
      morale: 60,
      fatigue: 50,
      nextDilemmaWeek: 5,
      lastDilemmaCheckedWeek: 6
    },
    currentWeek: 6,
    teamName: 'Algeciras CF',
    rng: () => 0.0
  });
  assert.equal(sameWeek.dilemma, null);
});

test('applyCareerDilemmaChoice updates morale, fatigue, pe, reputation, immunity, and prevents double application', () => {
  const template = CAREER_DILEMMA_CATALOG.find(d => d.id === 'training_physio_alert')!;
  const initialCareer = {
    active: true,
    morale: 60,
    fatigue: 75,
    pe: 5,
    seasonPeEarned: 10,
    reputation: 12,
    boardMoraleMomentum: 0,
    medicalImmunityWeeks: 0,
    recentDilemmaIds: [],
    activeDilemma: {
      id: template.id,
      category: template.category,
      tag: template.tag,
      title: template.title,
      prompt: template.prompt,
      week: 8,
      teamName: 'Algeciras CF',
      optionA: template.optionA,
      optionB: template.optionB,
      resolvedChoice: null
    }
  };

  const afterA = applyCareerDilemmaChoice(initialCareer, 'A');
  assert.equal(afterA.fatigue, 59);
  assert.equal(afterA.medicalImmunityWeeks, 2);
  assert.equal(afterA.pe, 3);
  assert.equal(afterA.activeDilemma?.resolvedChoice, 'A');
  assert.ok(afterA.activeDilemma?.resolvedDeltas?.length >= 2);
  assert.deepEqual(afterA.recentDilemmaIds, ['training_physio_alert']);

  // Calling again while already resolved must be a no-op
  const idempotent = applyCareerDilemmaChoice(afterA, 'B');
  assert.equal(idempotent.fatigue, 59);
  assert.equal(idempotent.pe, 3);
});

test('attachWeeklyDilemmaIfEligible triggers reliably when overdue and ignores fired careers', () => {
  const overdueCareer = attachWeeklyDilemmaIfEligible(
    {
      active: true,
      fired: false,
      compId: 'L1',
      seasonLog: [{ matchday: 1 }, { matchday: 2 }, { matchday: 3 }],
      nextDilemmaWeek: 5,
      lastDilemmaCheckedWeek: 4,
      morale: 60,
      fatigue: 50
    },
    7, // 2 weeks overdue -> 100% chance
    'Betis'
  );
  assert.ok(overdueCareer.activeDilemma);
  assert.equal(overdueCareer.activeDilemma.week, 7);
  assert.equal(overdueCareer.nextDilemmaWeek, 7 + DILEMMA_COOLDOWN_WEEKS);

  const firedCareer = attachWeeklyDilemmaIfEligible(
    {
      active: true,
      fired: true,
      seasonLog: [{ matchday: 1 }, { matchday: 2 }],
      nextDilemmaWeek: 5
    },
    7,
    'Betis'
  );
  assert.equal(firedCareer.activeDilemma, undefined);
});

test('catalog includes 19 dilemmas with weather addition and situational blocks prioritize matching contexts', () => {
  assert.equal(CAREER_DILEMMA_CATALOG.length, 19);
  assert.ok(CAREER_DILEMMA_CATALOG.some(d => d.id === 'training_cold_gale'));

  // 1. Crisis situational block triggered by losing streak (>=2 consecutive losses)
  const crisisByStreak = maybeGenerateCareerDilemma({
    career: {
      active: true,
      compId: 'L1',
      seasonLog: [{ result: 'L' }, { result: 'L' }, { result: 'W' }],
      morale: 55,
      fatigue: 40,
      nextDilemmaWeek: 5,
      recentDilemmaIds: []
    },
    currentWeek: 10,
    teamName: 'Valencia CF',
    rng: () => 0.1
  });
  assert.equal(crisisByStreak.dilemma?.id, 'locker_crisis_tension');

  // 2. Final stretch situational block triggered at week >= 28 for clubs when not in crisis
  const finalStretch = maybeGenerateCareerDilemma({
    career: {
      active: true,
      compId: 'L1',
      seasonLog: [{ result: 'W' }, { result: 'W' }],
      morale: 68,
      fatigue: 45,
      nextDilemmaWeek: 28,
      recentDilemmaIds: []
    },
    currentWeek: 30,
    teamName: 'Sevilla FC',
    rng: () => 0.1
  });
  assert.equal(finalStretch.dilemma?.id, 'tunnel_final_stretch');

  // 3. World Cup situational block triggered only for national team careers (C2)
  const worldCupDilemma = attachWeeklyDilemmaIfEligible(
    {
      active: true,
      fired: false,
      compId: 'C2',
      teamName: 'Argentina',
      seasonLog: [{ result: 'W' }, { result: 'D' }],
      morale: 65,
      fatigue: 35,
      nextDilemmaWeek: 13,
      lastDilemmaCheckedWeek: 5,
      recentDilemmaIds: []
    },
    21, // 2+ weeks overdue -> guaranteed trigger
    'Argentina'
  );
  assert.equal(worldCupDilemma.activeDilemma?.id, 'press_worldcup_camp');
  assert.ok(worldCupDilemma.activeDilemma?.prompt.includes('Argentina'));

  // 4. Club career in early week with normal morale/streak never draws nationalOnly, crisisOnly, or final_stretch
  const neutralRecentIds = CAREER_DILEMMA_CATALOG
    .filter(d => !d.situationalBlock && d.id !== 'training_cold_gale')
    .map(d => d.id);
  const weatherPick = maybeGenerateCareerDilemma({
    career: {
      active: true,
      compId: 'L1',
      seasonLog: [{ result: 'W' }, { result: 'D' }],
      morale: 62,
      fatigue: 30,
      nextDilemmaWeek: 5,
      recentDilemmaIds: neutralRecentIds
    },
    currentWeek: 10,
    teamName: 'Real Sociedad',
    rng: () => 0.1
  });
  assert.equal(weatherPick.dilemma?.id, 'training_cold_gale');
});

test('buildCurrentDecisionStats includes only attributes affected by option A or B and reflects post-choice values', () => {
  const physio = CAREER_DILEMMA_CATALOG.find(d => d.id === 'training_physio_alert')!;
  const careerBefore = {
    active: true,
    morale: 62,
    fatigue: 78,
    pe: 4,
    reputation: 35.6,
    boardMoraleMomentum: 1,
    medicalImmunityWeeks: 0,
    activeDilemma: {
      id: physio.id,
      category: physio.category,
      tag: physio.tag,
      title: physio.title,
      prompt: physio.prompt,
      week: 12,
      teamName: 'Algeciras CF',
      optionA: physio.optionA,
      optionB: physio.optionB,
      resolvedChoice: null
    }
  };

  // Option A touches fatigue, immunity, pe; Option B touches pe, morale, fatigue (neither touches rep or board)
  const statsBefore = buildCurrentDecisionStats({
    career: careerBefore,
    effectsList: [physio.optionA.effects, physio.optionB.effects],
    boardConfidenceScore: 72
  });

  assert.deepEqual(
    statsBefore.map(s => s.key),
    ['morale', 'fatigue', 'pe', 'immunity']
  );
  assert.deepEqual(
    statsBefore.map(s => ({ label: s.label, value: s.value, tone: s.tone })),
    [
      { label: 'Moral', value: '62%', tone: 'neutral' },
      { label: 'Fatiga', value: '78%', tone: 'bad' },
      { label: 'PE', value: '4 PE', tone: 'good' },
      { label: 'Inmunidad', value: '0 sem.', tone: 'neutral' }
    ]
  );

  // Applying Option A updates fatigue, PE, immunity immediately
  const careerAfter = applyCareerDilemmaChoice(careerBefore, 'A');
  const statsAfter = buildCurrentDecisionStats({
    career: careerAfter,
    effectsList: [physio.optionA.effects, physio.optionB.effects],
    boardConfidenceScore: 72
  });
  assert.deepEqual(
    statsAfter.map(s => ({ key: s.key, value: s.value })),
    [
      { key: 'morale', value: '62%' },
      { key: 'fatigue', value: '62%' },
      { key: 'pe', value: '2 PE' },
      { key: 'immunity', value: '2 sem.' }
    ]
  );

  // Board / contract / reputation event formats Directiva, Rep., and Contrato accurately
  const boardStats = buildCurrentDecisionStats({
    career: {
      pe: 0,
      reputation: 24.4,
      boardMoraleMomentum: -2,
      contractStart: 1,
      contractSeasons: 2
    },
    effectsList: [
      { peDelta: 3, boardMomentumDelta: 2 },
      { repDelta: 0.8, boardMomentumDelta: -1 }
    ],
    boardConfidenceScore: 46,
    extendsContract: true,
    currentSeason: 2
  });
  assert.deepEqual(
    boardStats.map(s => ({ key: s.key, label: s.label, value: s.value, tone: s.tone })),
    [
      { key: 'pe', label: 'PE', value: '0 PE', tone: 'neutral' },
      { key: 'rep', label: 'Rep.', value: '24.4', tone: 'warn' },
      { key: 'board', label: 'Directiva', value: '46% (-2)', tone: 'warn' },
      { key: 'contract', label: 'Contrato', value: '1 temp.', tone: 'warn' }
    ]
  );
});

test('extractLastMatchSummary reads most recent official match, skips non-match UEFA entries, and formats penalties', () => {
  assert.equal(extractLastMatchSummary({ seasonLog: [] }), null);

  const leagueSummary = extractLastMatchSummary({
    seasonLog: [
      { rival: 'UEFA', result: 'W', pe: 2 },
      { matchday: 14, rival: 'Real Betis', isHome: true, gf: 2, ga: 1, result: 'W' },
      { matchday: 13, rival: 'Sevilla FC', isHome: false, gf: 0, ga: 1, result: 'L' }
    ]
  });
  assert.deepEqual(leagueSummary, {
    result: 'W',
    scoreLabel: '2-1',
    rival: 'Real Betis',
    venueLabel: 'Casa',
    competitionLabel: 'J14'
  });

  const uclPenaltiesSummary = extractLastMatchSummary({
    seasonLog: [
      {
        matchday: 'UCL - Cuartos',
        isChampions: true,
        rival: 'Bayern Munich',
        homeName: 'Bayern Munich',
        awayName: 'Valencia CF',
        isHome: false,
        gf: 1,
        ga: 1,
        penH: 3,
        penA: 4,
        result: 'W'
      }
    ]
  });
  assert.deepEqual(uclPenaltiesSummary, {
    result: 'W',
    scoreLabel: '1-1 (4-3 p.)',
    rival: 'Bayern Munich',
    venueLabel: 'Fuera',
    competitionLabel: 'UCL'
  });
});


