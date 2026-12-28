import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CONFEDERATION_CONFIGS,
  CONFEDERATION_ORDER,
  ROW_TOTAL_CLUBS,
  ROW_TOTAL_LEAGUES,
  ROW_STATS_VERSION,
  buildConfedCupPool,
  createDefaultRestOfWorldState,
  getEuropeComparisonMeta,
  getRoWWeekEvents,
  isRoWStateAheadOfCalendar,
  isRoWStateSyncedToCalendar,
  resetAllRoWToCalendar,
  resetConfedSeason,
  simulateAllConfedLeaguesRound,
  simulateConfedCupToEnd,
  simulateRoWLeagueSeason,
  syncRestOfWorldToWeek,
  type ConfederationId
} from './restOfWorld';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

test('Rest of the World defines all 5 non-UEFA confederations, 32 unmixed leagues, 310 unique clubs with valid local PNG crests', () => {
  assert.deepEqual(CONFEDERATION_ORDER, ['CONMEBOL', 'CONCACAF', 'AFC', 'CAF', 'OFC']);
  assert.equal(CONFEDERATION_CONFIGS.length, 5);
  assert.equal(ROW_TOTAL_LEAGUES, 32);
  assert.equal(ROW_TOTAL_CLUBS, 310);

  const seenNames = new Set<string>();
  const crestsDir = path.resolve(process.cwd(), 'public/crests');

  for (const cfg of CONFEDERATION_CONFIGS) {
    const quotaSum = cfg.leagues.reduce((s, l) => s + l.cupQuota, 0);
    assert.equal(
      quotaSum,
      cfg.cupTargetSize,
      `${cfg.id} cup quotas (${quotaSum}) must equal target size (${cfg.cupTargetSize})`
    );
    for (const lg of cfg.leagues) {
      for (const club of lg.teams) {
        assert.ok(!seenNames.has(club.name), `Duplicate club across Rest of the World: ${club.name}`);
        seenNames.add(club.name);

        const crestPath = path.join(crestsDir, `${toSlug(club.name)}.png`);
        assert.ok(fs.existsSync(crestPath), `Missing PNG crest for ${club.name} (${cfg.id}/${lg.code}) at ${crestPath}`);
        const stat = fs.statSync(crestPath);
        assert.ok(stat.size > 1500, `Corrupt/empty crest for ${club.name}: ${stat.size} bytes`);
      }
    }
  }
  assert.equal(seenNames.size, 310);
});

test('Each confederation cup draws exact per-country quotas with zero cross-country mixing', () => {
  const state = createDefaultRestOfWorldState({ randomize: false });

  const expectedSizes: Record<ConfederationId, number> = {
    CONMEBOL: 24,
    CONCACAF: 24,
    AFC: 16,
    CAF: 16,
    OFC: 8
  };

  for (const id of CONFEDERATION_ORDER) {
    const confed = state.confederations[id];
    const { teams, quotasUsed } = buildConfedCupPool(id, confed.leagues);
    assert.equal(teams.length, expectedSizes[id]);
    assert.equal(confed.cup.teams.length, expectedSizes[id]);
    assert.equal(new Set(teams.map((t) => t.id)).size, expectedSizes[id]);
    assert.equal(new Set(teams.map((t) => t.name)).size, expectedSizes[id]);
    for (const code of confed.leagueOrder) {
      assert.equal(quotasUsed[code], confed.leagues[code].cupQuota);
    }
  }

  // Verify Nicaragua is inside CONCACAF with its own guaranteed quota
  assert.ok(state.confederations.CONCACAF.leagues.NI);
  assert.equal(state.confederations.CONCACAF.leagues.NI.cupQuota, 1);
  // Verify all 10 CONMEBOL countries are present
  assert.equal(state.confederations.CONMEBOL.leagueOrder.length, 10);
});

test('All 5 confederation cups simulate cleanly to Final (swiss24, swiss16, ko8) and rollover champions to next season', () => {
  let state = createDefaultRestOfWorldState({ randomize: false });

  // Play 1 round in every CONMEBOL league & finish New Zealand (OFC)
  state = simulateAllConfedLeaguesRound(state, 'CONMEBOL');
  for (const code of state.confederations.CONMEBOL.leagueOrder) {
    assert.equal(state.confederations.CONMEBOL.leagues[code].matchday, 1);
  }
  state = simulateRoWLeagueSeason(state, 'OFC', 'NZ');
  const nzChamp = state.confederations.OFC.leagues.NZ.champion;
  assert.ok(nzChamp);

  // Finish ALL 5 continental cups (2x swiss24, 2x swiss16, 1x ko8)
  for (const id of CONFEDERATION_ORDER) {
    state = simulateConfedCupToEnd(state, id);
    const cup = state.confederations[id].cup;
    assert.equal(cup.phase, 'Terminado', `${id} cup should finish cleanly`);
    assert.ok(cup.champion, `${id} cup must have a champion`);
    assert.ok(cup.runnerUp, `${id} cup must have a runner-up`);
    assert.notEqual(cup.champion, cup.runnerUp);
  }

  // Roll OFC season and check palmares + live champion qualification
  const next = resetConfedSeason(state, 'OFC', { randomize: false });
  assert.equal(next.confederations.OFC.season, 2);
  assert.equal(next.confederations.OFC.palmares.length, 1);
  assert.equal(next.confederations.OFC.palmares[0].leagueChampions.NZ, nzChamp);
  assert.ok(
    next.confederations.OFC.cup.teams.some((t) => t.name === nzChamp && t.league === 'NZ'),
    'NZ champion must qualify to next OFC Champions League'
  );
});

test('All 310 Rest of the World clubs are calibrated to the European Dice Football scale (opp <= 5, total <= 12)', () => {
  const state = createDefaultRestOfWorldState({ randomize: false });
  assert.equal(state.statsVersion, ROW_STATS_VERSION);

  let maxTotal = 0;
  let maxOpp = 0;

  for (const cfg of CONFEDERATION_CONFIGS) {
    for (const lg of cfg.leagues) {
      for (const club of lg.teams) {
        const total = club.att + club.opp + club.def;
        assert.ok(club.opp <= 5, `${club.name} opp=${club.opp} exceeds European cap (5)`);
        assert.ok(total <= 12, `${club.name} total=${total} exceeds calibrated Rest of World cap (12)`);
        assert.ok(total >= 4, `${club.name} total=${total} is unexpectedly low`);
        if (total > maxTotal) maxTotal = total;
        if (club.opp > maxOpp) maxOpp = club.opp;
      }
    }
  }

  assert.equal(maxTotal, 12); // Top CONMEBOL (Flamengo/Palmeiras) below Real Madrid (14) & Benfica (13)
  assert.ok(maxOpp <= 4);

  assert.equal(getEuropeComparisonMeta(4, 4, 4).shortLabel, 'Top EU');
  assert.equal(getEuropeComparisonMeta(3, 4, 3).shortLabel, 'Big 5');
  assert.equal(getEuropeComparisonMeta(3, 3, 2).shortLabel, 'Div. 2');
  assert.equal(getEuropeComparisonMeta(1, 2, 1).shortLabel, 'Div. 3');
});

test('syncRestOfWorldToWeek aligns all 32 leagues and 5 continental cups strictly to the official 42-week European calendar', () => {
  const initial = createDefaultRestOfWorldState({ randomize: false });

  // W1 (Pretemporada), W2 (Sorteo UEFA), and W3 (Liga J1 pending) => 0 completed matches
  for (const rawWeek of [1, 2, 3]) {
    const synced = syncRestOfWorldToWeek(initial, rawWeek, 1, { randomize: false });
    assert.equal(synced.state.confederations.CONMEBOL.leagues.BR.matchday, 0);
    assert.equal(synced.state.confederations.CONMEBOL.cup.matchday, 0);
    assert.equal(isRoWStateSyncedToCalendar(synced.state, rawWeek, 1), true);
    assert.equal(isRoWStateAheadOfCalendar(synced.state, rawWeek, 1), false);
  }

  // W7 active cups agenda (swiss24 + swiss16 start on W7; OFC starts in W30)
  assert.equal(getRoWWeekEvents(7).activeCups.length, 4);

  // rawCurrentWeek = 8 => completedWeek = 7 (Cup J1 finished for CONMEBOL/CONCACAF/AFC/CAF, OFC still pending)
  const w8 = syncRestOfWorldToWeek(initial, 8, 1, { randomize: false });
  assert.ok(w8.changed);
  assert.equal(w8.state.confederations.CONMEBOL.cup.matchday, 1);
  assert.equal(w8.state.confederations.CONCACAF.cup.matchday, 1);
  assert.equal(w8.state.confederations.AFC.cup.matchday, 1);
  assert.equal(w8.state.confederations.CAF.cup.matchday, 1);
  assert.equal(w8.state.confederations.OFC.cup.phase, 'Cuartos');
  assert.equal(isRoWStateSyncedToCalendar(w8.state, 8, 1), true);

  // rawCurrentWeek = 19 => completedWeek = 18 (End of UEFA-aligned league phase)
  const w19 = syncRestOfWorldToWeek(w8.state, 19, 1, { randomize: false });
  assert.equal(w19.state.confederations.CONMEBOL.cup.phase, 'Dieciseisavos');
  assert.equal(w19.state.confederations.CONCACAF.cup.phase, 'Dieciseisavos');
  assert.equal(w19.state.confederations.AFC.cup.phase, 'Dieciseisavos');
  assert.equal(w19.state.confederations.CAF.cup.phase, 'Dieciseisavos');

  // rawCurrentWeek = 25 => completedWeek = 24 (Play-offs finished => Cuartos)
  const w25 = syncRestOfWorldToWeek(w19.state, 25, 1, { randomize: false });
  assert.equal(w25.state.confederations.CONMEBOL.cup.phase, 'Cuartos');
  assert.equal(w25.state.confederations.CONCACAF.cup.phase, 'Cuartos');
  assert.equal(w25.state.confederations.AFC.cup.phase, 'Cuartos');
  assert.equal(w25.state.confederations.CAF.cup.phase, 'Cuartos');

  // rawCurrentWeek = 39 => completedWeek = 38 (AFC/CAF/OFC finished with UECL; CONMEBOL/CONCACAF in Final)
  const w39 = syncRestOfWorldToWeek(w25.state, 39, 1, { randomize: false });
  assert.equal(w39.state.confederations.AFC.cup.phase, 'Terminado');
  assert.equal(w39.state.confederations.CAF.cup.phase, 'Terminado');
  assert.equal(w39.state.confederations.OFC.cup.phase, 'Terminado');
  assert.equal(w39.state.confederations.CONMEBOL.cup.phase, 'Final');
  assert.equal(w39.state.confederations.CONCACAF.cup.phase, 'Final');

  // rawCurrentWeek = 40 => completedWeek = 39 (ALL 5 continental cups finished with UEL Final)
  const w40 = syncRestOfWorldToWeek(w39.state, 40, 1, { randomize: false });
  for (const id of CONFEDERATION_ORDER) {
    const c = w40.state.confederations[id];
    assert.equal(c.cup.phase, 'Terminado', `${id} cup should finish by completed Week 39`);
    assert.ok(c.cup.champion);
  }

  // rawCurrentWeek = 41 => completedWeek = 40 (ALL 32 leagues finished on Liga J38 Clausura)
  const w41 = syncRestOfWorldToWeek(w40.state, 41, 1, { randomize: false });
  for (const id of CONFEDERATION_ORDER) {
    const c = w41.state.confederations[id];
    for (const code of c.leagueOrder) {
      assert.equal(
        c.leagues[code].matchday,
        c.leagues[code].schedule.length,
        `${id}/${code} should finish by completed Week 40`
      );
      assert.ok(c.leagues[code].champion);
    }
  }
  assert.equal(isRoWStateSyncedToCalendar(w41.state, 41, 1), true);

  // Rolling to Season 2 Week 1 archives champions & resets all leagues/cups for the new campaign
  const s2 = syncRestOfWorldToWeek(w41.state, 1, 2, { randomize: false });
  for (const id of CONFEDERATION_ORDER) {
    const c = s2.state.confederations[id];
    assert.equal(c.season, 2);
    assert.equal(c.palmares.length, 1);
    assert.ok(c.palmares[0].cupWinner);
    assert.equal(c.cup.matchday, 0);
  }
  assert.ok(s2.state.confederations.CONCACAF.palmares[0].leagueChampions.NI);

  // Safeguard: detect state ahead of calendar & realign cleanly
  const ahead = simulateAllConfedLeaguesRound(initial, 'CONMEBOL');
  assert.equal(isRoWStateAheadOfCalendar(ahead, 1, 1), true);
  assert.equal(isRoWStateSyncedToCalendar(ahead, 1, 1), false);
  const realigned = resetAllRoWToCalendar(1, 1, { randomize: false });
  assert.equal(isRoWStateAheadOfCalendar(realigned, 1, 1), false);
  assert.equal(isRoWStateSyncedToCalendar(realigned, 1, 1), true);
});

