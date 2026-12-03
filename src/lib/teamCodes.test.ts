import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, PRESETS_2, PRESETS_3 } from './presets';
import { ALL_WORLD_CUP_TEAMS } from './worldCup';
import { TEAM_CODES, getTeamCode, normalizeTeamCodeKey } from './teamCodes';

test('every club in PRESETS, PRESETS_2 and PRESETS_3 has a mapped 3-letter code with no duplicates per country/league', () => {
  const leagueKeys = Object.keys(PRESETS);
  for (const league of leagueKeys) {
    if (league === 'WC') continue;
    const div1 = PRESETS[league] || [];
    const div2 = PRESETS_2[league] || [];
    const div3 = PRESETS_3[league] || [];
    const seenCodes = new Set<string>();

    for (const club of [...div1, ...div2, ...div3]) {
      const norm = normalizeTeamCodeKey(club.name);
      assert.ok(TEAM_CODES[norm], `Missing explicit code mapping in TEAM_CODES for "${club.name}" (${league})`);
      assert.match(club.code || '', /^[A-Z]{3}$/, `Invalid 3-letter code "${club.code}" on "${club.name}"`);
      assert.equal(getTeamCode(club), club.code);
      assert.equal(getTeamCode({ name: club.name }), club.code, `Legacy save lookup mismatch for "${club.name}"`);
      assert.ok(
        !seenCodes.has(club.code!),
        `Duplicate 3-letter code "${club.code}" in league "${league}" (club "${club.name}")`
      );
      seenCodes.add(club.code!);
    }
  }
});

test('every national team in ALL_WORLD_CUP_TEAMS has a unique valid 3-letter FIFA code', () => {
  const seen = new Set<string>();
  for (const nt of ALL_WORLD_CUP_TEAMS) {
    const norm = normalizeTeamCodeKey(nt.name);
    assert.ok(TEAM_CODES[norm], `Missing explicit FIFA code mapping for "${nt.name}"`);
    assert.match(nt.code || '', /^[A-Z]{3}$/, `Invalid 3-letter code "${nt.code}" on "${nt.name}"`);
    assert.ok(!seen.has(nt.code!), `Duplicate FIFA code "${nt.code}" for "${nt.name}"`);
    seen.add(nt.code!);
  }
});

test('getTeamCode handles explicit codes, accent-insensitive names, English aliases, and custom clubs', () => {
  assert.equal(getTeamCode({ name: 'FC Barcelona' }), 'BAR');
  assert.equal(getTeamCode('Atlético Madrid'), 'ATM');
  assert.equal(getTeamCode('Dep. La Coruña'), 'DEP');
  assert.equal(getTeamCode('Spain'), 'ESP');
  assert.equal(getTeamCode('España'), 'ESP');
  assert.equal(getTeamCode('Países Bajos'), 'NED');
  assert.equal(getTeamCode({ name: 'Mi Club Personalizado', code: 'mcp' }), 'MCP');
  assert.match(getTeamCode('Deportivo Estrella Azul'), /^[A-Z]{3}$/);
  assert.match(getTeamCode('X'), /^[A-Z]{3}$/);
});
