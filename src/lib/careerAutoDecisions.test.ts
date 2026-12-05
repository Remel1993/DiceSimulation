import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREER_DILEMMA_CATALOG
} from './careerDilemmas';
import {
  autoResolveGeneralSimDecisions,
  pickBestBoardEventChoice,
  pickBestDilemmaChoice,
  pickBestPromiseKind
} from './careerAutoDecisions';

test('pickBestDilemmaChoice protects exhausted squad with recovery and pushes growth when fresh', () => {
  const physio = CAREER_DILEMMA_CATALOG.find(d => d.id === 'training_physio_alert')!;
  const dilemma = {
    id: physio.id,
    category: physio.category,
    tag: physio.tag,
    title: physio.title,
    prompt: physio.prompt,
    week: 12,
    teamName: 'Sevilla FC',
    optionA: physio.optionA, // -16% fatiga, +2 sem. inmunidad, -2 PE
    optionB: physio.optionB, // +4 PE, +6% moral, +12% fatiga
    resolvedChoice: null
  };

  // Exhausted squad (78% fatigue, 0 immunity) -> MUST choose Option A (medical recovery)
  const exhaustedChoice = pickBestDilemmaChoice(dilemma, {
    morale: 65,
    fatigue: 78,
    pe: 4,
    medicalImmunityWeeks: 0
  });
  assert.equal(exhaustedChoice, 'A');

  // Fresh squad (12% fatigue, 0 PE) -> MUST choose Option B (+4 PE, +6% moral)
  const freshChoice = pickBestDilemmaChoice(dilemma, {
    morale: 55,
    fatigue: 12,
    pe: 0,
    medicalImmunityWeeks: 1
  });
  assert.equal(freshChoice, 'B');
});

test('pickBestDilemmaChoice prioritizes board survival under ultimatum', () => {
  const crisis = CAREER_DILEMMA_CATALOG.find(d => d.id === 'locker_crisis_tension')!;
  const dilemma = {
    id: crisis.id,
    category: crisis.category,
    tag: crisis.tag,
    title: crisis.title,
    prompt: crisis.prompt,
    week: 18,
    teamName: 'Valencia CF',
    optionA: crisis.optionA, // +10% moral, -2 directiva, -1.0 rep
    optionB: crisis.optionB, // +2 directiva, +3 PE, -9% moral, +8% fatiga
    resolvedChoice: null
  };

  const choiceUnderUltimatum = pickBestDilemmaChoice(dilemma, {
    morale: 58,
    fatigue: 25,
    pe: 1,
    reputation: 20,
    boardMoraleMomentum: -2,
    activeUltimatum: { matchesLeft: 2 }
  });
  assert.equal(choiceUnderUltimatum, 'B');
});

test('pickBestBoardEventChoice adapts to form and fatigue for board challenges', () => {
  const boardEvent: any = {
    id: 'be_1',
    kind: 'board_challenge',
    title: 'Reto del Palco',
    optionA: {
      id: 'A',
      label: 'Aceptar el reto',
      effects: { moraleDelta: 4, boardMomentumDelta: 1 },
      startsChallenge: {
        targetPoints: 4,
        matchesTotal: 2,
        rewardPe: 5,
        rewardRep: 1.5,
        failBoardDelta: -2,
        failMoraleDelta: -6
      }
    },
    optionB: {
      id: 'B',
      label: 'Rechazar apuestas',
      effects: { boardMomentumDelta: -1, moraleDelta: 5, fatigueDelta: -5 }
    }
  };

  // Hot streak + fresh -> accept challenge (A)
  assert.equal(
    pickBestBoardEventChoice(boardEvent, {
      morale: 80,
      fatigue: 20,
      boardMoraleMomentum: 1,
      seasonLog: [{ result: 'W' }, { result: 'W' }, { result: 'W' }, { result: 'W' }]
    }),
    'A'
  );

  // Slump + exhausted -> protect squad (B)
  assert.equal(
    pickBestBoardEventChoice(boardEvent, {
      morale: 30,
      fatigue: 78,
      boardMoraleMomentum: 0,
      seasonLog: [{ result: 'L' }, { result: 'L' }, { result: 'L' }, { result: 'D' }]
    }),
    'B'
  );
});

test('autoResolveGeneralSimDecisions resolves dilemma, board event, fills empty trait slots, and logs choices without leaving blocking modals', () => {
  const rain = CAREER_DILEMMA_CATALOG.find(d => d.id === 'training_rain_finishing')!;
  const state = {
    active: true,
    fired: false,
    compId: 'L1',
    season: 1,
    morale: 68,
    fatigue: 76,
    pe: 4,
    reputation: 22,
    boardMoraleMomentum: 0,
    medicalImmunityWeeks: 0,
    equippedTraits: [],
    seasonLog: [
      { result: 'W', gf: 2, ga: 0 },
      { result: 'W', gf: 3, ga: 1 },
      { result: 'W', gf: 1, ga: 0 }
    ],
    activeDilemma: {
      id: rain.id,
      category: rain.category,
      tag: rain.tag,
      title: rain.title,
      prompt: rain.prompt,
      week: 10,
      teamName: 'Real Sociedad',
      optionA: rain.optionA, // +5 PE, +14% fatiga
      optionB: rain.optionB, // -12% fatiga, +1 sem. prevención, -1 PE
      resolvedChoice: null
    },
    pendingBoardEvent: {
      id: 'res_1',
      kind: 'challenge_passed',
      isResolution: true,
      title: 'Reto superado'
    }
  };

  const resolved = autoResolveGeneralSimDecisions(state, 10);
  assert.equal(resolved.activeDilemma, null);
  assert.equal(resolved.pendingBoardEvent, null);
  // Exhausted squad chose option B (recovery)
  assert.equal(resolved.fatigue, 64);
  assert.equal(resolved.medicalImmunityWeeks, 1);
  // Filled 1 unlocked trait slot with highest priority unlocked trait ('tactician' since rep >= 20)
  assert.deepEqual(resolved.equippedTraits, ['tactician']);
  // Picked a positive-EV promise
  assert.ok(resolved.activePromise);
  assert.ok(Array.isArray(resolved.aiDecisionLog) && resolved.aiDecisionLog.length >= 2);
  assert.ok(pickBestPromiseKind(state) !== null);
});
