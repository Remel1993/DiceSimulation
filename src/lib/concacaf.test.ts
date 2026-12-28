import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CONCACAF_LEAGUE_CONFIGS,
  CONCACAF_LEAGUE_ORDER,
  CONCACAF_TOTAL_CLUBS,
  CONCACHAMPIONS_TARGET_SIZE,
  buildConcachampionsPool,
  createDefaultConcacafState,
  resetConcacafSeason,
  simulateAllConcacafLeaguesRound,
  simulateConcachampionsRound,
  simulateConcachampionsToEnd,
  simulateConcacafLeagueSeason,
  type ConcacafLeagueCode
} from './concacaf';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

test('CONCACAF defines 9 unmixed leagues including Nicaragua with 106 unique clubs and valid local PNG crests', () => {
  assert.equal(CONCACAF_LEAGUE_CONFIGS.length, 9);
  assert.equal(CONCACAF_TOTAL_CLUBS, 106);
  assert.ok(CONCACAF_LEAGUE_ORDER.includes('NI'), 'Nicaragua league must be included');

  const niLeague = CONCACAF_LEAGUE_CONFIGS.find((l) => l.code === 'NI');
  assert.ok(niLeague);
  assert.equal(niLeague.country, 'Nicaragua');
  assert.equal(niLeague.teams.length, 10);
  assert.equal(niLeague.concachampionsQuota, 1);

  const seenNames = new Set<string>();
  const crestsDir = path.resolve(process.cwd(), 'public/crests');

  for (const lg of CONCACAF_LEAGUE_CONFIGS) {
    for (const club of lg.teams) {
      assert.ok(!seenNames.has(club.name), `Duplicate club name: ${club.name}`);
      seenNames.add(club.name);

      const crestPath = path.join(crestsDir, `${toSlug(club.name)}.png`);
      assert.ok(fs.existsSync(crestPath), `Missing official PNG crest for ${club.name} at ${crestPath}`);
      const stat = fs.statSync(crestPath);
      assert.ok(stat.size > 1500, `Crest file too small/corrupt for ${club.name}: ${stat.size} bytes`);
    }
  }
  assert.equal(seenNames.size, 106);
});

test('Concachampions draws exactly 24 clubs honoring strict per-country quotas', () => {
  const state = createDefaultConcacafState({ randomize: false });
  const { teams, quotasUsed } = buildConcachampionsPool(state.leagues);

  assert.equal(teams.length, CONCACHAMPIONS_TARGET_SIZE);
  assert.equal(state.concachampions.teams.length, 24);
  assert.equal(new Set(teams.map((t) => t.id)).size, 24);
  assert.equal(new Set(teams.map((t) => t.name)).size, 24);

  const expected: Record<ConcacafLeagueCode, number> = {
    MX: 6,
    US: 6,
    CR: 2,
    HN: 2,
    GT: 2,
    PA: 2,
    SV: 1,
    NI: 1,
    CB: 2
  };
  assert.deepEqual(quotasUsed, expected);
  assert.deepEqual(state.concachampions.quotasUsed, expected);
});

test('All 9 CONCACAF leagues (incl. Nicaragua) simulate cleanly and Concachampions completes full 24-club Swiss -> Final lifecycle', () => {
  let state = createDefaultConcacafState({ randomize: false });

  // Simulate one round across all 9 leagues
  state = simulateAllConcacafLeaguesRound(state);
  for (const code of CONCACAF_LEAGUE_ORDER) {
    assert.equal(state.leagues[code].matchday, 1);
    assert.equal(state.leagues[code].history.length, 1);
    assert.ok(state.leagues[code].teams.every((t) => t.p === 1));
  }

  // Finish Nicaragua league completely
  state = simulateConcacafLeagueSeason(state, 'NI');
  assert.equal(state.leagues.NI.matchday, 18); // 10 teams -> 18 rounds ida y vuelta
  assert.ok(state.leagues.NI.champion);

  // Step through Concachampions Swiss J1-J6
  assert.equal(state.concachampions.phase, 'swiss');
  assert.equal(state.concachampions.swissSchedule.length, 6);
  for (let i = 0; i < 6; i++) {
    state = simulateConcachampionsRound(state, { randomize: false });
  }
  assert.equal(state.concachampions.phase, 'Dieciseisavos');
  assert.ok(state.concachampions.bracket);
  assert.equal(state.concachampions.bracket.Dieciseisavos.length, 4);

  // Finish knockouts to champion
  state = simulateConcachampionsToEnd(state);
  assert.equal(state.concachampions.phase, 'Terminado');
  assert.ok(state.concachampions.champion);
  assert.ok(state.concachampions.runnerUp);
  assert.notEqual(state.concachampions.champion, state.concachampions.runnerUp);

  // Roll season and verify palmares + fresh Nicaragua champion qualification
  const niChampion = state.leagues.NI.champion;
  const nextSeason = resetConcacafSeason(state, { randomize: false });
  assert.equal(nextSeason.season, 2);
  assert.equal(nextSeason.palmares.length, 1);
  assert.equal(nextSeason.palmares[0].leagueChampions.NI, niChampion);
  assert.equal(nextSeason.leagues.NI.matchday, 0);
  assert.equal(nextSeason.concachampions.teams.length, 24);
  assert.ok(
    nextSeason.concachampions.teams.some((t) => t.name === niChampion && t.league === 'NI'),
    'Nicaragua champion must qualify directly to next season Concachampions'
  );
});
