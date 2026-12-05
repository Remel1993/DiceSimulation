import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_EVENT_COOLDOWN_WEEKS,
  BOARD_EVENT_MAX_PER_SEASON,
  applyCareerBoardEventChoice,
  dismissCareerBoardEvent,
  evaluateCareerBoardEventStep
} from './careerBoardEvents';

test('evaluateCareerBoardEventStep guards early weeks, season cap, and dilemma collisions', () => {
  const tooEarly = evaluateCareerBoardEventStep({
    career: {
      active: true,
      season: 1,
      seasonLog: [{ result: 'W' }, { result: 'W' }],
      nextBoardEventWeek: 10
    },
    currentWeek: 12,
    teamName: 'Real Betis',
    rng: () => 0.0
  });
  assert.equal(tooEarly.pendingBoardEvent, undefined);

  const blockedByDilemma = evaluateCareerBoardEventStep({
    career: {
      active: true,
      season: 1,
      seasonLog: [{ result: 'W' }, { result: 'W' }, { result: 'W' }, { result: 'W' }],
      nextBoardEventWeek: 10,
      morale: 70,
      boardMoraleMomentum: 1
    },
    currentWeek: 14,
    teamName: 'Real Betis',
    hasBlockingModal: true,
    rng: () => 0.0
  });
  assert.equal(blockedByDilemma.pendingBoardEvent, undefined);

  const capped = evaluateCareerBoardEventStep({
    career: {
      active: true,
      season: 1,
      boardEventsThisSeason: BOARD_EVENT_MAX_PER_SEASON,
      seasonLog: [{ result: 'W' }, { result: 'W' }, { result: 'W' }, { result: 'W' }],
      nextBoardEventWeek: 10
    },
    currentWeek: 24,
    teamName: 'Real Betis',
    rng: () => 0.0
  });
  assert.equal(capped.pendingBoardEvent, undefined);
});

test('midseason_praise and midseason_warning trigger in midseason window according to board confidence', () => {
  const praise = evaluateCareerBoardEventStep({
    career: {
      active: true,
      season: 1,
      contractStart: 1,
      contractSeasons: 3,
      morale: 84,
      boardMoraleMomentum: 2,
      seasonLog: [{ result: 'W' }, { result: 'W' }, { result: 'W' }, { result: 'D' }],
      nextBoardEventWeek: 18
    },
    currentWeek: 20,
    teamName: 'Athletic Club',
    rng: () => 0.1
  });
  assert.equal(praise.pendingBoardEvent?.kind, 'midseason_praise');
  assert.equal(praise.nextBoardEventWeek, 20 + BOARD_EVENT_COOLDOWN_WEEKS);

  const warning = evaluateCareerBoardEventStep({
    career: {
      active: true,
      season: 1,
      contractStart: 1,
      contractSeasons: 3,
      morale: 55,
      boardMoraleMomentum: -1,
      seasonLog: [{ result: 'L' }, { result: 'L' }, { result: 'D' }, { result: 'W' }],
      nextBoardEventWeek: 18
    },
    currentWeek: 20,
    teamName: 'Celta de Vigo',
    rng: () => 0.1
  });
  assert.equal(warning.pendingBoardEvent?.kind, 'midseason_warning');
});

test('early_renewal offers 2-year extension on final contract year and updates contractSeasons cleanly', () => {
  const offered = evaluateCareerBoardEventStep({
    career: {
      active: true,
      compId: 'L1',
      season: 3,
      contractStart: 1,
      contractSeasons: 3,
      morale: 78,
      reputation: 45,
      boardMoraleMomentum: 2,
      seasonLog: [{ result: 'W' }, { result: 'W' }, { result: 'W' }, { result: 'D' }],
      nextBoardEventWeek: 10
    },
    currentWeek: 16,
    teamName: 'Villarreal',
    rng: () => 0.1
  });
  assert.equal(offered.pendingBoardEvent?.kind, 'early_renewal');

  const accepted = applyCareerBoardEventChoice(offered, 'A');
  assert.equal(accepted.contractSeasons, 5);
  assert.equal(accepted.earlyRenewalRespondedSeason, 3);
  assert.equal(accepted.morale, 84);
  assert.equal(accepted.reputation, 46);
  assert.equal(accepted.boardMoraleMomentum, 4);
  assert.equal(accepted.boardEventsThisSeason, 1);

  const dismissed = dismissCareerBoardEvent(accepted, 16, false);
  assert.equal(dismissed.pendingBoardEvent, null);
});

test('board_challenge tracks next 2 matches and fires challenge_passed or challenge_failed resolution modals', () => {
  const startCareer = evaluateCareerBoardEventStep({
    career: {
      active: true,
      compId: 'L1',
      season: 1,
      contractStart: 1,
      contractSeasons: 3,
      pe: 10,
      reputation: 30,
      morale: 62,
      boardMoraleMomentum: 0,
      stats: { matches: 6 },
      seasonLog: [{ result: 'W' }, { result: 'D' }, { result: 'L' }, { result: 'W' }],
      nextBoardEventWeek: 10
    },
    currentWeek: 12,
    teamName: 'Osasuna',
    rng: () => 0.1
  });
  assert.equal(startCareer.pendingBoardEvent?.kind, 'board_challenge');

  const accepted = dismissCareerBoardEvent(applyCareerBoardEventChoice(startCareer, 'A'), 12, false);
  assert.ok(accepted.activeBoardChallenge);
  assert.equal(accepted.activeBoardChallenge.matchesLeft, 2);
  assert.equal(accepted.morale, 66);
  assert.equal(accepted.boardMoraleMomentum, 1);

  // Match 1: Win (+3 pts, 1 left)
  const afterMatch1 = evaluateCareerBoardEventStep({
    career: {
      ...accepted,
      stats: { matches: 7 },
      seasonLog: [{ result: 'W' }, ...accepted.seasonLog]
    },
    currentWeek: 13,
    teamName: 'Osasuna',
    rng: () => 0.9
  });
  assert.equal(afterMatch1.activeBoardChallenge?.pointsEarned, 3);
  assert.equal(afterMatch1.activeBoardChallenge?.matchesLeft, 1);
  assert.equal(afterMatch1.pendingBoardEvent, null);

  // Match 2: Draw (+1 pt -> 4/4 pts -> PASSED)
  const afterMatch2 = evaluateCareerBoardEventStep({
    career: {
      ...afterMatch1,
      stats: { matches: 8 },
      seasonLog: [{ result: 'D' }, ...afterMatch1.seasonLog]
    },
    currentWeek: 14,
    teamName: 'Osasuna',
    rng: () => 0.9
  });
  assert.equal(afterMatch2.activeBoardChallenge, null);
  assert.equal(afterMatch2.pendingBoardEvent?.kind, 'challenge_passed');
  assert.equal(afterMatch2.pe, 15);
  assert.equal(afterMatch2.reputation, 31.5);
  assert.equal(afterMatch2.morale, 72);
  assert.equal(afterMatch2.boardMoraleMomentum, 3);

  // Failure path: 2 consecutive losses
  const afterFail1 = evaluateCareerBoardEventStep({
    career: {
      ...accepted,
      stats: { matches: 7 },
      seasonLog: [{ result: 'L' }, ...accepted.seasonLog]
    },
    currentWeek: 13,
    teamName: 'Osasuna',
    rng: () => 0.9
  });
  const afterFail2 = evaluateCareerBoardEventStep({
    career: {
      ...afterFail1,
      stats: { matches: 8 },
      seasonLog: [{ result: 'L' }, ...afterFail1.seasonLog]
    },
    currentWeek: 14,
    teamName: 'Osasuna',
    rng: () => 0.9
  });
  assert.equal(afterFail2.activeBoardChallenge, null);
  assert.equal(afterFail2.pendingBoardEvent?.kind, 'challenge_failed');
  assert.equal(afterFail2.morale, 60); // 66 - 6
  assert.equal(afterFail2.boardMoraleMomentum, -1); // 1 - 2
});

test('skipping a spontaneous board event postpones nextBoardEventWeek cleanly', () => {
  const skipped = dismissCareerBoardEvent(
    {
      active: true,
      boardEventsThisSeason: 0,
      boardEventTypesUsed: [],
      nextBoardEventWeek: 14,
      pendingBoardEvent: {
        id: 'board-challenge-1-12',
        kind: 'board_challenge',
        badge: 'Directiva',
        title: 'Reto',
        subtitle: 'Sub',
        prompt: 'Prompt',
        week: 12,
        season: 1,
        teamName: 'Getafe',
        boardConfidenceScore: 65
      }
    },
    12,
    true
  );
  assert.equal(skipped.pendingBoardEvent, null);
  assert.equal(skipped.nextBoardEventWeek, 17);
  assert.equal(skipped.boardEventsThisSeason, 1);
});

test('board_challenge strictly ignores prior matches, handles multi-match weeks, legacy stats, and non-match UEFA entries', () => {
  const preChallengeLog = [
    { matchday: 12, rival: 'Rival Anterior', gf: 3, ga: 0, result: 'W' },
    { matchday: 11, rival: 'Rival 11', gf: 1, ga: 1, result: 'D' },
    { matchday: 10, rival: 'Rival 10', gf: 0, ga: 2, result: 'L' },
    { matchday: 9, rival: 'Rival 9', gf: 2, ga: 1, result: 'W' }
  ];

  // Legacy stats without `.matches` (only `.played`)
  const offered = evaluateCareerBoardEventStep({
    career: {
      active: true,
      compId: 'L1',
      season: 2,
      contractStart: 1,
      contractSeasons: 3,
      pe: 10,
      reputation: 30,
      morale: 62,
      boardMoraleMomentum: 0,
      stats: { played: 42, wins: 22, draws: 10, losses: 10 },
      seasonLog: preChallengeLog,
      nextBoardEventWeek: 10
    },
    currentWeek: 12,
    teamName: 'Sevilla',
    rng: () => 0.1
  });
  assert.equal(offered.pendingBoardEvent?.kind, 'board_challenge');

  const accepted = dismissCareerBoardEvent(applyCareerBoardEventChoice(offered, 'A'), 12, false);
  assert.equal(accepted.activeBoardChallenge?.lastMatchCount, 42);

  // Even if stats.matches jumped without adding a new match to seasonLog, prior match MUST NOT count
  const noNewMatchInLog = evaluateCareerBoardEventStep({
    career: {
      ...accepted,
      stats: { matches: 43, played: 43 },
      seasonLog: preChallengeLog
    },
    currentWeek: 13,
    teamName: 'Sevilla',
    rng: () => 0.9
  });
  assert.equal(noNewMatchInLog.activeBoardChallenge?.pointsEarned, 0);
  assert.equal(noNewMatchInLog.activeBoardChallenge?.matchesLeft, 2);
  assert.equal(noNewMatchInLog.pendingBoardEvent, null);

  // Next match with non-match UEFA log entry underneath counts ONLY the 1 new official match (Loss = 0 pts)
  const afterUefaAndMatch1 = evaluateCareerBoardEventStep({
    career: {
      ...noNewMatchInLog,
      stats: { matches: 44, played: 44 },
      seasonLog: [
        { matchday: 13, rival: 'Getafe', gf: 0, ga: 1, result: 'L' },
        { matchday: 6, isChampions: true, phase: 'Fase de Grupos', rival: 'UEFA', gf: 0, ga: 0, result: 'D' },
        ...preChallengeLog
      ]
    },
    currentWeek: 14,
    teamName: 'Sevilla',
    rng: () => 0.9
  });
  assert.equal(afterUefaAndMatch1.activeBoardChallenge?.pointsEarned, 0);
  assert.equal(afterUefaAndMatch1.activeBoardChallenge?.matchesLeft, 1);
  assert.deepEqual(afterUefaAndMatch1.activeBoardChallenge?.results, ['L']);
  assert.deepEqual(afterUefaAndMatch1.activeBoardChallenge?.matchLabels, ['0-1 Getafe']);

  // Multi-match week (2 official matches played in 1 week: W + D = 4 pts -> resolves immediately without prior W)
  const multiMatchPass = evaluateCareerBoardEventStep({
    career: {
      ...accepted,
      stats: { matches: 44, played: 44 },
      seasonLog: [
        { matchday: 13, rival: 'Valencia', gf: 2, ga: 0, result: 'W' },
        { matchday: 'Copa - Octavos', isNationalCup: true, rival: 'Mallorca', gf: 1, ga: 1, result: 'D' },
        ...preChallengeLog
      ]
    },
    currentWeek: 13,
    teamName: 'Sevilla',
    rng: () => 0.9
  });
  assert.equal(multiMatchPass.activeBoardChallenge, null);
  assert.equal(multiMatchPass.pendingBoardEvent?.kind, 'challenge_passed');
  assert.deepEqual(multiMatchPass.pendingBoardEvent?.challengeMeta?.results, ['W', 'D']);
  assert.deepEqual(multiMatchPass.pendingBoardEvent?.challengeMeta?.matchLabels, ['2-0 Valencia', '1-1 Mallorca']);

  // 60-entry capped seasonLog isolates only the 1 new match after acceptance
  const full60Log = Array.from({ length: 60 }, (_, idx) => ({
    matchday: 60 - idx,
    rival: `Rival ${60 - idx}`,
    gf: idx === 0 ? 3 : 1,
    ga: idx === 0 ? 0 : 1,
    result: (idx === 0 ? 'W' : 'D') as 'W' | 'D'
  }));
  const fullOffered = evaluateCareerBoardEventStep({
    career: {
      active: true,
      compId: 'L1',
      season: 1,
      boardMoraleMomentum: 0,
      stats: { matches: 60 },
      seasonLog: full60Log,
      nextBoardEventWeek: 10
    },
    currentWeek: 15,
    teamName: 'Betis',
    rng: () => 0.1
  });
  assert.equal(fullOffered.pendingBoardEvent?.kind, 'board_challenge');
  const fullAccepted = dismissCareerBoardEvent(applyCareerBoardEventChoice(fullOffered, 'A'), 15, false);
  const fullAfter1 = evaluateCareerBoardEventStep({
    career: {
      ...fullAccepted,
      stats: { matches: 61 },
      seasonLog: [
        { matchday: 61, rival: 'Nuevo Rival', gf: 0, ga: 2, result: 'L' },
        ...full60Log
      ].slice(0, 60)
    },
    currentWeek: 16,
    teamName: 'Betis',
    rng: () => 0.9
  });
  assert.equal(fullAfter1.activeBoardChallenge?.pointsEarned, 0);
  assert.equal(fullAfter1.activeBoardChallenge?.matchesLeft, 1);
  assert.deepEqual(fullAfter1.activeBoardChallenge?.results, ['L']);
});
