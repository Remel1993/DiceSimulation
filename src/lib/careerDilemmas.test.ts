import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREER_DILEMMA_CATALOG,
  DILEMMA_COOLDOWN_WEEKS,
  applyCareerDilemmaChoice,
  attachWeeklyDilemmaIfEligible,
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
  assert.equal(afterA.fatigue, 63);
  assert.equal(afterA.medicalImmunityWeeks, 2);
  assert.equal(afterA.pe, 4);
  assert.equal(afterA.activeDilemma?.resolvedChoice, 'A');
  assert.ok(afterA.activeDilemma?.resolvedDeltas?.length >= 2);
  assert.deepEqual(afterA.recentDilemmaIds, ['training_physio_alert']);

  // Calling again while already resolved must be a no-op
  const idempotent = applyCareerDilemmaChoice(afterA, 'B');
  assert.equal(idempotent.fatigue, 63);
  assert.equal(idempotent.pe, 4);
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
