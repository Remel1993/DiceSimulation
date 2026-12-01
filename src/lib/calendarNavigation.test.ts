import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findCareerCalendarAnchor,
  findSeasonModalAnchorWeek,
  getCareerCalendarItemKey
} from './calendarNavigation';

test('findCareerCalendarAnchor positions on latest played match with recentPlayed ordered newest-first', () => {
  const items = [
    { weekNum: 1, type: 'market', isSpecial: true },
    { weekNum: 3, matchday: 1, played: true, result: 'W', scoreText: '2 - 0', rival: { name: 'A' } },
    { weekNum: 4, matchday: 2, played: true, result: 'D', scoreText: '1 - 1', rival: { name: 'B' } },
    { weekNum: 5, matchday: 3, played: true, result: 'L', scoreText: '0 - 1', rival: { name: 'C' } },
    { weekNum: 6, matchday: 4, played: false, rival: { name: 'D' } },
    { weekNum: 7, matchday: 5, played: false, rival: { name: 'E' } }
  ];

  const anchor = findCareerCalendarAnchor(items, 6, 'TODOS');
  assert.equal(anchor.lastPlayedKey, 'match-3');
  assert.equal(anchor.nextPendingKey, 'match-4');
  assert.equal(anchor.anchorKey, 'match-3');
  assert.deepEqual(
    anchor.recentPlayed.map(m => m.matchday),
    [3, 2, 1]
  );
});

test('findCareerCalendarAnchor falls back to nextPending when no matches played yet', () => {
  const items = [
    { weekNum: 1, type: 'market', isSpecial: true },
    { weekNum: 3, matchday: 1, played: false, rival: { name: 'A' } }
  ];
  const anchor = findCareerCalendarAnchor(items, 1, 'TODOS');
  assert.equal(anchor.lastPlayedKey, null);
  assert.equal(anchor.nextPendingKey, 'match-1');
  assert.equal(anchor.anchorKey, 'match-1');
  assert.equal(anchor.recentPlayed.length, 0);
});

test('findCareerCalendarAnchor handles European match keys uniquely and PENDIENTE filter', () => {
  const items = [
    { weekNum: 7, matchday: 5, played: true, result: 'W' },
    { weekNum: 7, isChampions: true, matchday: 'UCL-1', clPhaseLabel: 'Grupos J1', played: false },
    { weekNum: 8, matchday: 6, played: false }
  ];

  const pendingKey = getCareerCalendarItemKey(items[1]);
  assert.equal(pendingKey, 'ucl-7-UCL-1');

  const anchorAll = findCareerCalendarAnchor(items, 7, 'TODOS');
  assert.equal(anchorAll.lastPlayedKey, 'match-5');
  assert.equal(anchorAll.nextPendingKey, 'ucl-7-UCL-1');
  assert.equal(anchorAll.anchorKey, 'match-5');

  const anchorPending = findCareerCalendarAnchor(items, 7, 'PENDIENTE');
  assert.equal(anchorPending.anchorKey, 'ucl-7-UCL-1');
});

test('findSeasonModalAnchorWeek returns preceding week when available so completed + active weeks are in view', () => {
  const weeks = Array.from({ length: 42 }, (_, idx) => ({ weekIndex: idx + 1 }));
  assert.equal(findSeasonModalAnchorWeek(weeks, 1), 1);
  assert.equal(findSeasonModalAnchorWeek(weeks, 2), 1);
  assert.equal(findSeasonModalAnchorWeek(weeks, 24), 23);
  assert.equal(findSeasonModalAnchorWeek(weeks, 42), 41);
  assert.equal(findSeasonModalAnchorWeek(weeks, 43), 42);
});

test('findCareerCalendarAnchor never jumps backwards to earlier unplayed matches when joining mid-season', () => {
  const items = [
    { weekNum: 1, type: 'market', isSpecial: true },
    { weekNum: 2, matchday: 1, played: false },
    { weekNum: 3, matchday: 2, played: false },
    { weekNum: 12, matchday: 11, played: true, result: 'W', scoreText: '2 - 1' },
    { weekNum: 13, matchday: 12, played: true, result: 'D', scoreText: '0 - 0' },
    { weekNum: 14, matchday: 13, played: false }
  ];

  const anchor = findCareerCalendarAnchor(items, 14, 'TODOS');
  assert.equal(anchor.lastPlayedKey, 'match-12');
  assert.equal(anchor.nextPendingKey, 'match-13');
  assert.equal(anchor.anchorKey, 'match-12');
});

test('findCareerCalendarAnchor picks match >= currentWeek before first logged match when joining mid-season', () => {
  const items = [
    { weekNum: 2, matchday: 1, played: false },
    { weekNum: 3, matchday: 2, played: false },
    { weekNum: 11, matchday: 10, played: false },
    { weekNum: 12, matchday: 11, played: false }
  ];

  const anchor = findCareerCalendarAnchor(items, 11, 'TODOS');
  assert.equal(anchor.lastPlayedKey, null);
  assert.equal(anchor.nextPendingKey, 'match-10');
  assert.equal(anchor.anchorKey, 'match-10');
});

test('findCareerCalendarAnchor returns null nextPendingKey at end of season even if early matches were unplayed', () => {
  const items = [
    { weekNum: 2, matchday: 1, played: false },
    { weekNum: 42, matchday: 38, played: true, result: 'W', scoreText: '3 - 0' }
  ];

  const anchor = findCareerCalendarAnchor(items, 42, 'TODOS');
  assert.equal(anchor.lastPlayedKey, 'match-38');
  assert.equal(anchor.nextPendingKey, null);
  assert.equal(anchor.anchorKey, 'match-38');
});

test('getCareerCalendarItemKey builds wc-* keys and findCareerCalendarAnchor ignores eliminated WC future slots', () => {
  const wcItems = [
    { weekNum: 5, isWorldCup: true, matchday: 'WC-1', shortLabel: 'Grupos J1', played: true, result: 'W' },
    { weekNum: 13, isWorldCup: true, matchday: 'WC-2', shortLabel: 'Grupos J2', played: true, result: 'L' },
    { weekNum: 21, isWorldCup: true, matchday: 'WC-3', shortLabel: 'Grupos J3', played: true, result: 'L' },
    { weekNum: 29, isWorldCup: true, matchday: 'WC-4', shortLabel: 'Octavos', played: false, isEliminated: true },
    { weekNum: 35, isWorldCup: true, matchday: 'WC-5', shortLabel: 'Cuartos', played: false, isEliminated: true }
  ];

  assert.equal(getCareerCalendarItemKey(wcItems[0]), 'wc-5-WC-1');
  const anchor = findCareerCalendarAnchor(wcItems, 29, 'TODOS');
  assert.equal(anchor.lastPlayedKey, 'wc-21-WC-3');
  assert.equal(anchor.nextPendingKey, null);
  assert.equal(anchor.anchorKey, 'wc-21-WC-3');
});

