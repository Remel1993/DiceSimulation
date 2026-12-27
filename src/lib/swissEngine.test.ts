import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCustomClubCatalog,
  buildCustomCompetitionState,
  resetCustomCompetitionPreservingTeams
} from './customTournament';
import {
  generateSwissPots,
  generateSwissSchedule,
  getSwissStandingsMeta,
  resolveSwissSeededClubs,
  type SwissMatchdays,
  type SwissSize
} from './swissEngine';
import { simulateEntireCupToFinish, simulateSingleCupStage } from './cupProgression';
import { computeCupPodium, computeCupTournamentStandings } from './finalizationStandings';

function validateScheduleInvariants(comp: any, expectedSize: number, expectedRounds: number) {
  const schedule = comp.swissSchedule;
  assert.ok(Array.isArray(schedule), 'swissSchedule must be an array');
  assert.equal(schedule.length, expectedRounds, `Expected ${expectedRounds} matchdays`);

  const opponents = new Map<number, Set<number>>();
  const homeCounts = new Map<number, number>();
  const awayCounts = new Map<number, number>();
  for (const t of comp.teams) {
    opponents.set(t.id, new Set());
    homeCounts.set(t.id, 0);
    awayCounts.set(t.id, 0);
  }

  for (let r = 0; r < schedule.length; r++) {
    const round = schedule[r];
    assert.equal(round.length, expectedSize / 2, `Round ${r + 1} must have ${expectedSize / 2} matches`);
    const seen = new Set<number>();
    for (const m of round) {
      assert.notEqual(m.homeId, m.awayId, 'Team cannot play itself');
      assert.ok(!seen.has(m.homeId), `Duplicate homeId ${m.homeId} in round ${r + 1}`);
      assert.ok(!seen.has(m.awayId), `Duplicate awayId ${m.awayId} in round ${r + 1}`);
      seen.add(m.homeId);
      seen.add(m.awayId);

      assert.ok(!opponents.get(m.homeId)!.has(m.awayId), `Duplicate fixture ${m.homeId}-${m.awayId}`);
      opponents.get(m.homeId)!.add(m.awayId);
      opponents.get(m.awayId)!.add(m.homeId);
      homeCounts.set(m.homeId, (homeCounts.get(m.homeId) || 0) + 1);
      awayCounts.set(m.awayId, (awayCounts.get(m.awayId) || 0) + 1);
    }
    assert.equal(seen.size, expectedSize, `All ${expectedSize} teams must play in round ${r + 1}`);
  }

  for (const t of comp.teams) {
    assert.equal(homeCounts.get(t.id), expectedRounds / 2, `Team ${t.name} must play exactly ${expectedRounds / 2} home games`);
    assert.equal(awayCounts.get(t.id), expectedRounds / 2, `Team ${t.name} must play exactly ${expectedRounds / 2} away games`);
    assert.equal(opponents.get(t.id)!.size, expectedRounds, `Team ${t.name} must face ${expectedRounds} distinct rivals`);
  }
}

test('Swiss schedule invariants hold for 36/8, 36/6, 24/6, 24/4, 16/4, 16/6', () => {
  const catalog = buildCustomClubCatalog();
  const configs: Array<{ size: SwissSize; matchdays: SwissMatchdays }> = [
    { size: 36, matchdays: 8 },
    { size: 36, matchdays: 6 },
    { size: 24, matchdays: 6 },
    { size: 24, matchdays: 4 },
    { size: 16, matchdays: 4 },
    { size: 16, matchdays: 6 }
  ];

  for (const cfg of configs) {
    const clubs = resolveSwissSeededClubs({ catalog, targetCount: cfg.size, randomize: false });
    assert.equal(clubs.length, cfg.size);
    const comp = buildCustomCompetitionState({
      name: `Test Swiss ${cfg.size}/${cfg.matchdays}`,
      format: 'swiss',
      swissSize: cfg.size,
      swissMatchdays: cfg.matchdays,
      swissTwoLegged: true,
      swissAvoidSameCountry: true,
      selectionMode: 'autofill',
      selectedClubs: clubs
    }, { randomize: true });

    assert.equal(comp.phase, 'swiss');
    assert.equal(comp.swissPots.length, 4);
    assert.equal(comp.swissPots.reduce((sum: number, p: any) => sum + p.teamIds.length, 0), cfg.size);
    validateScheduleInvariants(comp, cfg.size, cfg.matchdays);
  }
});

test('Full Swiss 36/8 two-legged lifecycle: league phase -> playoffs -> seeded Octavos (#1/#2 opposite halves) -> Final -> Season 2 reset', () => {
  const catalog = buildCustomClubCatalog();
  const clubs = resolveSwissSeededClubs({ catalog, targetCount: 36, randomize: true });
  let comp = buildCustomCompetitionState({
    name: 'Champions Suizo 36',
    format: 'swiss',
    swissSize: 36,
    swissMatchdays: 8,
    swissTwoLegged: true,
    swissAvoidSameCountry: true,
    selectionMode: 'mixed',
    selectedClubs: clubs,
    userTeamKey: clubs[0].key
  }, { randomize: true });

  // Play first 8 matchdays (league phase)
  for (let i = 0; i < 8; i++) {
    comp = simulateSingleCupStage(comp, 'CUSTOM');
  }
  assert.equal(comp.phase, 'Dieciseisavos', 'Must transition to Play-offs (Dieciseisavos) after 8 matchdays');
  assert.equal(comp.bracket.Dieciseisavos.length, 8, '36-team Swiss must have 8 Play-off ties (9th-24th)');
  assert.equal(comp.bracket.Octavos.length, 8, '36-team Swiss must reserve 8 Octavos ties');
  assert.equal(comp.bracket.swissDirectPhase, 'Octavos');

  // Verify top seeds #1 and #2 are placed in opposite halves (O1..O4 vs O5..O8)
  const sorted = [...comp.teams].sort((a, b) => (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf));
  const seed1 = sorted[0].id;
  const seed2 = sorted[1].id;
  const topHalf = comp.bracket.Octavos.slice(0, 4).map((m: any) => m.aId);
  const botHalf = comp.bracket.Octavos.slice(4, 8).map((m: any) => m.aId);
  assert.ok(
    (topHalf.includes(seed1) && botHalf.includes(seed2)) || (topHalf.includes(seed2) && botHalf.includes(seed1)),
    '#1 and #2 must sit in opposite halves of the bracket'
  );

  // Finish tournament to champion
  const finished = simulateEntireCupToFinish(comp, 'CUSTOM');
  assert.equal(finished.phase, 'Terminado');
  assert.equal(finished.showWinner, true);

  const podium = computeCupPodium(finished, 'CUSTOM');
  assert.ok(podium.champion, 'Champion must be crowned');
  assert.ok(podium.runnerUp, 'Runner-up must be resolved');
  assert.notEqual(podium.champion.id, podium.runnerUp.id);

  const standings = computeCupTournamentStandings(finished, 'CUSTOM');
  assert.equal(standings.length, 36);
  assert.equal(standings[0].stageLabel, 'Campeón');
  assert.equal(standings[1].stageLabel, 'Subcampeón');

  // Verify Season 2 reset preserves teams and regenerates fresh schedule
  const season2 = resetCustomCompetitionPreservingTeams(finished, 2, { randomize: true });
  assert.equal(season2.season, 2);
  assert.equal(season2.phase, 'swiss');
  assert.equal(season2.matchday, 0);
  assert.equal(season2.bracket, null);
  assert.equal(season2.teams.length, 36);
  assert.ok(season2.teams.every((t: any) => t.p === 0 && t.pts === 0));
  validateScheduleInvariants(season2, 36, 8);
});

test('Compact Swiss 24/6 and 16/4 single-leg lifecycles reach Final via Play-offs -> Cuartos', () => {
  const catalog = buildCustomClubCatalog();
  for (const cfg of [{ size: 24 as SwissSize, md: 6 as SwissMatchdays }, { size: 16 as SwissSize, md: 4 as SwissMatchdays }]) {
    const clubs = resolveSwissSeededClubs({ catalog, targetCount: cfg.size, randomize: false });
    let comp = buildCustomCompetitionState({
      name: `Swiss ${cfg.size}`,
      format: 'swiss',
      swissSize: cfg.size,
      swissMatchdays: cfg.md,
      swissTwoLegged: false,
      swissAvoidSameCountry: true,
      selectionMode: 'autofill',
      selectedClubs: clubs
    }, { randomize: true });

    const meta = getSwissStandingsMeta(cfg.size);
    assert.equal(meta.directTargetPhase, 'Cuartos');
    assert.equal(meta.directSlots, 4);
    assert.equal(meta.playoffEnd, 12);

    // Run league phase
    for (let i = 0; i < cfg.md; i++) {
      comp = simulateSingleCupStage(comp, 'CUSTOM');
    }
    assert.equal(comp.phase, 'Dieciseisavos');
    assert.equal(comp.bracket.Dieciseisavos.length, 4);
    assert.equal(comp.bracket.Cuartos.length, 4);

    // Single-leg Play-offs advances directly to Cuartos in 1 step
    comp = simulateSingleCupStage(comp, 'CUSTOM');
    assert.equal(comp.phase, 'Cuartos');
    assert.ok(comp.bracket.Cuartos.every((m: any) => m.hId != null && m.aId != null));

    const finished = simulateEntireCupToFinish(comp, 'CUSTOM');
    assert.equal(finished.phase, 'Terminado');
    const podium = computeCupPodium(finished, 'CUSTOM');
    assert.ok(podium.champion && podium.runnerUp);
  }
});

test('generateSwissPots divides clubs by strength into 4 balanced pots', () => {
  const catalog = buildCustomClubCatalog();
  const clubs = resolveSwissSeededClubs({ catalog, targetCount: 36, randomize: false }).map((c, i) => ({ ...c, id: i + 1 }));
  const pots = generateSwissPots(clubs);
  assert.equal(pots.length, 4);
  pots.forEach((p, idx) => {
    assert.equal(p.potIndex, idx);
    assert.equal(p.teamIds.length, 9);
  });
  const byId = new Map(clubs.map((c) => [c.id, c]));
  const avg = (ids: number[]) => ids.reduce((s, id) => {
    const c = byId.get(id)!;
    return s + c.att + c.opp + c.def;
  }, 0) / ids.length;
  assert.ok(avg(pots[0].teamIds) >= avg(pots[1].teamIds));
  assert.ok(avg(pots[1].teamIds) >= avg(pots[2].teamIds));
  assert.ok(avg(pots[2].teamIds) >= avg(pots[3].teamIds));
});

test('generateSwissSchedule avoids same-country clashes when enabled', () => {
  const catalog = buildCustomClubCatalog();
  const clubs = resolveSwissSeededClubs({ catalog, targetCount: 36, randomize: false }).map((c, i) => ({ ...c, id: i + 1 }));
  const res = generateSwissSchedule(clubs, { size: 36, matchdays: 8, twoLegged: true, avoidSameCountry: true }, { randomize: true });
  assert.equal(res.schedule.length, 8);
  assert.ok(res.sameCountryClashes <= 4, `Expected very few or zero same-country clashes, got ${res.sameCountryClashes}`);
});
