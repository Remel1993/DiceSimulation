import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeArchive, extractRecoverableTitlesFromState } from './palmaresHelper';

test('Paso 7.1: extractRecoverableTitlesFromState detects sh.isWcChampion as cup C2 and never misclassifies it as league or C1', () => {
  const comps = {
    L1: { name: 'Liga Española', championsHistory: [], championsHistory2: [] },
    C1: { name: 'Champions League', championsHistory: [] },
    C2: { name: 'Copa del Mundo', championsHistory: [] },
    C3: { name: 'UEFA Europa League', championsHistory: [] }
  };
  const career = {
    compId: 'C2',
    seasonHistory: [
      {
        season: 1,
        teamName: 'Argentina',
        compName: 'Copa del Mundo',
        div: 1,
        position: 1,
        clResult: '🏆 Campeón de la Copa del Mundo',
        isLeagueChampion: false,
        isClChampion: false,
        isUelChampion: false,
        isWcChampion: true
      },
      {
        season: 2,
        teamName: 'Real Madrid',
        compName: 'Liga Española',
        div: 1,
        position: 1,
        clResult: 'Campeón Champions League',
        isLeagueChampion: true,
        isClChampion: true,
        isUelChampion: false,
        isWcChampion: false
      }
    ]
  };

  const titles = extractRecoverableTitlesFromState(comps, career, ['L1']);

  const wcTitles = titles.filter(t => t.compId === 'C2');
  const leagueTitles = titles.filter(t => t.type === 'league');
  const clTitles = titles.filter(t => t.compId === 'C1');

  assert.equal(wcTitles.length, 1);
  assert.equal(wcTitles[0].type, 'cup');
  assert.equal(wcTitles[0].div, 1);
  assert.equal(wcTitles[0].winner.name, 'Argentina');
  assert.equal(wcTitles[0].season, 1);

  assert.equal(leagueTitles.length, 1);
  assert.equal(leagueTitles[0].compId, 'L1');
  assert.equal(leagueTitles[0].winner.name, 'Real Madrid');

  assert.equal(clTitles.length, 1);
  assert.equal(clTitles[0].winner.name, 'Real Madrid');
});

test('Paso 7.3: sanitizeArchive preserves multiple editions of World Cup and cups while keeping latest league edition per division', () => {
  const entries = [
    { id: 'wc-s1', compId: 'C2', name: 'Copa del Mundo', type: 'cup', div: 1, season: 1, winner: { name: 'Argentina' } },
    { id: 'wc-s2', compId: 'C2', name: 'Copa del Mundo', type: 'cup', div: 1, season: 2, winner: { name: 'Francia' } },
    { id: 'cl-s1', compId: 'C1', name: 'Champions League', type: 'cup', div: 1, season: 1, winner: { name: 'Real Madrid' } },
    { id: 'cl-s2', compId: 'C1', name: 'Champions League', type: 'cup', div: 1, season: 2, winner: { name: 'Liverpool' } },
    { id: 'l1-s1', compId: 'L1', name: 'Liga Española', type: 'league', div: 1, season: 1, winner: { name: 'Barcelona' } },
    { id: 'l1-s2', compId: 'L1', name: 'Liga Española', type: 'league', div: 1, season: 2, winner: { name: 'Real Madrid' } }
  ];

  const sanitized = sanitizeArchive(entries);
  const wcArchive = sanitized.filter(e => e.compId === 'C2');
  const clArchive = sanitized.filter(e => e.compId === 'C1');
  const l1Archive = sanitized.filter(e => e.compId === 'L1');

  assert.equal(wcArchive.length, 2);
  assert.deepEqual(wcArchive.map(e => e.season), [2, 1]);
  assert.deepEqual(wcArchive.map(e => e.winner.name), ['Francia', 'Argentina']);

  assert.equal(clArchive.length, 2);
  assert.deepEqual(clArchive.map(e => e.season), [2, 1]);

  assert.equal(l1Archive.length, 1);
  assert.equal(l1Archive[0].season, 2);
  assert.equal(l1Archive[0].winner.name, 'Real Madrid');
});
