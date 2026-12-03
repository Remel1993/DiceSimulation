import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterAndSortBySearch,
  getSearchMatchScore,
  matchesFuzzySearch,
  normalizeSearchText
} from './textSearch.ts';

test('normalizeSearchText strips accents, punctuation and special Latin chars', () => {
  assert.equal(normalizeSearchText('UD Almería'), 'ud almeria');
  assert.equal(normalizeSearchText('Bodø/Glimt'), 'bodo glimt');
  assert.equal(normalizeSearchText('AS Saint-Étienne'), 'as saint etienne');
  assert.equal(normalizeSearchText('1. FC Köln'), '1 fc koln');
  assert.equal(normalizeSearchText('Fenerbahçe'), 'fenerbahce');
});

test('matchesFuzzySearch ignores accents and matches partial words', () => {
  assert.equal(matchesFuzzySearch('almeria', ['UD Almería']), true);
  assert.equal(matchesFuzzySearch('almer', ['UD Almería']), true);
  assert.equal(matchesFuzzySearch('espana', ['España']), true);
  assert.equal(matchesFuzzySearch('bodo', ['Bodø/Glimt']), true);
  assert.equal(matchesFuzzySearch('st etienne', ['AS Saint-Étienne']), false); // check 'saint etienne'
  assert.equal(matchesFuzzySearch('saint etienne', ['AS Saint-Étienne']), true);
  assert.equal(matchesFuzzySearch('madrid real', ['Real Madrid']), true);
});

test('matchesFuzzySearch tolerates minor typos and missing characters', () => {
  assert.equal(matchesFuzzySearch('atletco', ['Atlético de Madrid']), true);
  assert.equal(matchesFuzzySearch('barcelna', ['FC Barcelona']), true);
  assert.equal(matchesFuzzySearch('almeira', ['UD Almería']), true);
  assert.equal(matchesFuzzySearch('bayrn', ['Bayern Munich']), true);
  assert.equal(matchesFuzzySearch('psg', ['Paris Saint-Germain']), true);
});

test('filterAndSortBySearch ranks exact/prefix matches above fuzzy matches', () => {
  const teams = ['UD Almería', 'Atlético de Madrid', 'Albacete', 'Real Madrid'];
  const res = filterAndSortBySearch(teams, 'madrid', (t) => [t]);
  assert.deepEqual(res, ['Atlético de Madrid', 'Real Madrid']);

  const exactFirst = filterAndSortBySearch(teams, 'almer', (t) => [t]);
  assert.equal(exactFirst[0], 'UD Almería');
  assert.ok(getSearchMatchScore('Real Madrid', ['Real Madrid']) > getSearchMatchScore('madrid', ['Real Madrid']));
});
