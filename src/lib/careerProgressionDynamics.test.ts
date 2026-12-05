import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREER_DILEMMA_CATALOG,
  applyCareerDilemmaChoice,
  attachWeeklyDilemmaIfEligible,
  maybeGenerateCareerDilemma
} from './careerDilemmas';
import {
  evaluateCareerPromiseStep,
  getAvailablePromiseTemplates,
  startCareerPromise
} from './careerPromises';
import {
  applyPostMatchTraitBonuses,
  getEquippedTraitIds,
  getMaxEquippedTraits,
  toggleManagerTrait
} from './careerTraits';

test('chained DT dilemmas queue follow-up on linked choice and trigger when due', () => {
  const youth = CAREER_DILEMMA_CATALOG.find(d => d.id === 'locker_youth_minutes')!;
  const initial = {
    active: true,
    fired: false,
    compId: 'L1',
    season: 1,
    morale: 60,
    fatigue: 30,
    pe: 2,
    reputation: 15,
    boardMoraleMomentum: 0,
    seasonLog: [{ result: 'W' }, { result: 'D' }],
    activeDilemma: {
      id: youth.id,
      category: youth.category,
      tag: youth.tag,
      title: youth.title,
      prompt: youth.prompt,
      week: 8,
      teamName: 'Real Betis',
      optionA: youth.optionA,
      optionB: youth.optionB,
      resolvedChoice: null
    }
  };

  const afterChoice = applyCareerDilemmaChoice(initial, 'A');
  assert.equal(afterChoice.pendingDilemmaFollowups.length, 1);
  assert.equal(afterChoice.pendingDilemmaFollowups[0].followupId, 'followup_youth_breakout');
  assert.equal(afterChoice.pendingDilemmaFollowups[0].dueWeek, 13);
  assert.ok(afterChoice.activeDilemma.followupScheduledHint);

  // Dismiss resolved dilemma and advance to week 12 (not due yet)
  const dismissed = { ...afterChoice, activeDilemma: null, lastDilemmaCheckedWeek: 11, nextDilemmaWeek: 16 };
  const week12 = maybeGenerateCareerDilemma({
    career: dismissed,
    currentWeek: 12,
    teamName: 'Real Betis',
    rng: () => 0.9
  });
  assert.equal(week12.dilemma, null);
  assert.equal(week12.remainingFollowups?.length, 1);

  // Week 13: due follow-up triggers immediately with originLabel and isFollowup=true
  const week13 = attachWeeklyDilemmaIfEligible(dismissed, 13, 'Real Betis');
  assert.equal(week13.activeDilemma?.id, 'followup_youth_breakout');
  assert.equal(week13.activeDilemma?.isFollowup, true);
  assert.ok(week13.activeDilemma?.originLabel?.includes('Sem. 8'));
  assert.equal(week13.pendingDilemmaFollowups.length, 0);
});

test('short-term promises track progress, complete early with trait bonuses, and fail on loss for unbeaten run', () => {
  const baseCareer = {
    active: true,
    fired: false,
    compId: 'L1',
    season: 1,
    pe: 3,
    seasonPeEarned: 3,
    reputation: 45,
    morale: 60,
    boardMoraleMomentum: 0,
    medicalImmunityWeeks: 0,
    equippedTraits: ['board_whisperer', 'iron_manager'],
    seasonLog: [{ result: 'W', gf: 2, ga: 0 }]
  };

  const withPromise = startCareerPromise(baseCareer, 'win_streak_target', 5);
  assert.ok(withPromise.activePromise);
  assert.equal(withPromise.activePromise.startLogCount, 1);

  // 2 wins added -> still active (2/3)
  const mid = evaluateCareerPromiseStep(
    {
      ...withPromise,
      seasonLog: [
        { result: 'W', gf: 1, ga: 0 },
        { result: 'W', gf: 2, ga: 1 },
        ...withPromise.seasonLog
      ]
    },
    7
  );
  assert.equal(mid.activePromise?.currentValue, 2);
  assert.equal(mid.activePromise?.matchesPlayed, 2);

  // 3rd win added -> completes early on match 3/4 (+6 PE +2 iron_manager = +8 PE; +2 +1 diplomat = +3 board)
  const done = evaluateCareerPromiseStep(
    {
      ...mid,
      seasonLog: [{ result: 'W', gf: 3, ga: 1 }, ...mid.seasonLog]
    },
    8
  );
  assert.equal(done.activePromise, null);
  assert.equal(done.lastResolvedPromise?.status, 'completed');
  assert.equal(done.promisesCompleted, 1);
  assert.equal(done.pe, 11);
  assert.equal(done.boardMoraleMomentum, 3);

  // Unbeaten run fails immediately upon first loss
  const unbeaten = startCareerPromise({ ...baseCareer, equippedTraits: [] }, 'unbeaten_run', 9);
  const failed = evaluateCareerPromiseStep(
    {
      ...unbeaten,
      seasonLog: [{ result: 'L', gf: 0, ga: 2 }, ...unbeaten.seasonLog]
    },
    10
  );
  assert.equal(failed.activePromise, null);
  assert.equal(failed.lastResolvedPromise?.status, 'failed');
  assert.equal(failed.promisesFailed, 1);
  assert.equal(failed.morale, 55);

  // World cup career offers world_cup_push
  const wcOffers = getAvailablePromiseTemplates({ compId: 'C2' });
  assert.ok(wcOffers.some(o => o.kind === 'world_cup_push'));
});

test('manager traits enforce unlock/slot limits and apply idempotent post-match bonuses', () => {
  const rookie = {
    active: true,
    fired: false,
    season: 1,
    reputation: 10,
    morale: 60,
    fatigue: 40,
    pe: 2,
    seasonPeEarned: 2,
    seasonLog: []
  };

  assert.equal(getMaxEquippedTraits(rookie), 1);
  // Locked trait cannot be equipped
  const tryLocked = toggleManagerTrait(rookie, 'iron_manager');
  assert.deepEqual(getEquippedTraitIds(tryLocked), []);

  // Equipping a second unlocked trait replaces the first when maxSlots=1
  const eq1 = toggleManagerTrait(rookie, 'motivator');
  assert.deepEqual(getEquippedTraitIds(eq1), ['motivator']);
  const eq2 = toggleManagerTrait(eq1, 'fitness_guru');
  assert.deepEqual(getEquippedTraitIds(eq2), ['fitness_guru']);

  // Veteran with Rep >= 30 gets 2 slots and can unlock tactician + cup_hunter
  const veteran = {
    ...rookie,
    reputation: 32,
    equippedTraits: ['tactician', 'cup_hunter'],
    lastTraitProcessedSeason: 1,
    lastTraitProcessedLogCount: 0,
    seasonLog: [{ result: 'W', isChampions: true, gf: 2, ga: 1 }]
  };
  assert.equal(getMaxEquippedTraits(veteran), 2);
  const afterMatch = applyPostMatchTraitBonuses(veteran);
  assert.equal(afterMatch.pe, 3); // +1 from tactician
  assert.equal(afterMatch.morale, 64); // +4 from cup_hunter
  assert.equal(afterMatch.reputation, 32.4); // +0.4 from cup_hunter
  assert.equal(afterMatch.lastTraitProcessedLogCount, 1);

  // Calling again without new matches must be a no-op
  const idempotent = applyPostMatchTraitBonuses(afterMatch);
  assert.equal(idempotent.pe, 3);
  assert.equal(idempotent.morale, 64);
  assert.equal(idempotent.reputation, 32.4);
});
