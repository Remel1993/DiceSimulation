import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeH2HName,
  makeH2HKey,
  recordH2HMatch,
  getH2HSummary,
  computeH2HStreakLabel
} from './h2h';

test('normalizeH2HName and makeH2HKey normalize accents, casing and spacing', () => {
  assert.equal(normalizeH2HName('  Atlético   Madrid '), 'atletico madrid');
  assert.equal(
    makeH2HKey('Alavés', 'FC Barcelona'),
    makeH2HKey('alaves', 'fc   barcelona')
  );
});

test('recordH2HMatch accumulates totals, highlights and caps recent matches at 5', () => {
  let map: Record<string, any> = {};

  const samples = [
    { myGf: 1, myGa: 2, isHome: true, season: 1, competition: 'Liga' },
    { myGf: 2, myGa: 2, isHome: false, season: 1, competition: 'Liga' },
    { myGf: 3, myGa: 0, isHome: true, season: 2, competition: 'Liga' },
    { myGf: 1, myGa: 0, isHome: false, season: 2, competition: 'Champions League', phase: 'Cuartos' },
    { myGf: 0, myGa: 3, isHome: false, season: 3, competition: 'Liga' },
    { myGf: 2, myGa: 1, isHome: true, season: 3, competition: 'Europa League', phase: 'Final', myPen: 4, rivalPen: 3 }
  ];

  for (const s of samples) {
    map = recordH2HMatch(map, {
      teamName: 'Real Betis',
      rivalName: 'Sevilla FC',
      ...s
    });
  }

  const rec = getH2HSummary(map, 'Real Betis', 'Sevilla FC');
  assert.equal(rec.played, 6);
  assert.equal(rec.wins, 3);
  assert.equal(rec.draws, 1);
  assert.equal(rec.losses, 2);
  assert.equal(rec.gf, 9);
  assert.equal(rec.ga, 8);
  assert.equal(rec.bestWin?.score, '3-0');
  assert.equal(rec.worstLoss?.score, '0-3');
  assert.equal(rec.recent.length, 5);
  assert.equal(rec.recent[0].competition, 'Europa League');
  assert.equal(rec.recent[0].myPen, 4);
  assert.equal(rec.recent[0].rivalPen, 3);
});

test('getH2HSummary falls back to current season comps history for legacy saves', () => {
  const fallbackComps = {
    L1: {
      name: 'España',
      teams: [
        { id: 10, name: 'Valencia CF' },
        { id: 20, name: 'Villarreal CF' }
      ],
      history: [
        {
          day: 'Jornada 15',
          results: [{ hId: 20, aId: 10, sh: 1, sa: 3 }]
        },
        {
          day: 'Jornada 2',
          results: [{ hId: 10, aId: 20, sh: 2, sa: 2 }]
        }
      ]
    }
  };

  const summary = getH2HSummary({}, 'Valencia CF', 'Villarreal CF', fallbackComps, 4);
  assert.equal(summary.played, 2);
  assert.equal(summary.wins, 1);
  assert.equal(summary.draws, 1);
  assert.equal(summary.losses, 0);
  assert.equal(summary.gf, 5);
  assert.equal(summary.ga, 3);
  assert.equal(summary.recent[0].myGf, 3);
  assert.equal(summary.recent[0].myGa, 1);
});

test('computeH2HStreakLabel detects win streaks and unbeaten runs', () => {
  assert.equal(
    computeH2HStreakLabel([
      { season: 2, competition: 'Liga', isHome: true, myGf: 2, myGa: 0, result: 'W' },
      { season: 1, competition: 'Liga', isHome: false, myGf: 1, myGa: 0, result: 'W' }
    ]),
    '2 victorias seguidas'
  );
  assert.equal(
    computeH2HStreakLabel([
      { season: 2, competition: 'Liga', isHome: true, myGf: 1, myGa: 1, result: 'D' },
      { season: 1, competition: 'Liga', isHome: false, myGf: 2, myGa: 0, result: 'W' }
    ]),
    '2 partidos invicto'
  );
});
