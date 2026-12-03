import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultComps } from './knockoutEngine';
import { LEAGUE_IDS } from './leagueEngine';
import { CAREER_DIV } from './career';
import {
  buildStarterDrawPool,
  computeStarterCandidateWeight,
  drawLuckyStarterClub
} from './careerDraw';

test('buildStarterDrawPool includes 5 worst-ranked 3rd division teams from all 8 leagues (and CAREER_DIV === 3)', () => {
  assert.equal(CAREER_DIV, 3);
  const comps = getDefaultComps();
  const pool = buildStarterDrawPool(comps);

  assert.equal(pool.length, LEAGUE_IDS.length * 5);

  for (const compId of LEAGUE_IDS) {
    const fromLeague = pool.filter(c => c.compId === compId);
    assert.equal(fromLeague.length, 5, `Expected 5 teams from ${compId}`);
  }

  const probSum = pool.reduce((sum, item) => sum + item.probability, 0);
  assert.ok(Math.abs(probSum - 1) < 1e-9);
});

test('weaker clubs always receive strictly higher weight and probability than stronger clubs', () => {
  const w5 = computeStarterCandidateWeight(5, 8);
  const w6 = computeStarterCandidateWeight(6, 8);
  const w7 = computeStarterCandidateWeight(7, 8);
  const w8 = computeStarterCandidateWeight(8, 8);

  assert.ok(w5 > w6);
  assert.ok(w6 > w7);
  assert.ok(w7 > w8);
  assert.equal(w8, 1);

  const comps = getDefaultComps();
  const pool = buildStarterDrawPool(comps);
  const strengths = [...new Set(pool.map(c => c.strength))].sort((a, b) => a - b);
  assert.ok(strengths.length >= 2);
  const weakest = pool.find(c => c.strength === strengths[0]);
  const nextStronger = pool.find(c => c.strength === strengths[1]);
  assert.ok(weakest && nextStronger);
  assert.ok(weakest.probability > nextStronger.probability);
});

test('buildStarterDrawPool uses bottom 5 in standings when a third division has already played matches (and falls back to 2nd div if legacy)', () => {
  const comps = getDefaultComps();
  comps.L1.matchday3 = 10;
  // Make the two strongest L1 Div 3 clubs sit at the bottom of the standings with 1-2 pts
  const top1 = comps.L1.teams3[0];
  const top2 = comps.L1.teams3[1];
  comps.L1.teams3.forEach((t: any) => {
    t.p = 10;
    t.pts = t === top1 ? 1 : t === top2 ? 2 : 20;
  });

  const pool = buildStarterDrawPool(comps);
  const l1Names = pool.filter(c => c.compId === 'L1').map(c => c.team.name);

  assert.ok(l1Names.includes(top1.name));
  assert.ok(l1Names.includes(top2.name));

  // Legacy fallback when teams3 is absent
  const legacyComps = getDefaultComps();
  delete legacyComps.L1.teams3;
  legacyComps.L1.matchday2 = 10;
  const racing = legacyComps.L1.teams2.find((t: any) => t.name === 'Racing Santander');
  const depor = legacyComps.L1.teams2.find((t: any) => t.name === 'Dep. La Coruña');
  legacyComps.L1.teams2.forEach((t: any) => {
    t.p = 10;
    t.pts = t === racing ? 1 : t === depor ? 2 : 20;
  });
  const legacyPool = buildStarterDrawPool(legacyComps);
  const legacyL1Names = legacyPool.filter(c => c.compId === 'L1').map(c => c.team.name);
  assert.ok(legacyL1Names.includes('Racing Santander'));
  assert.ok(legacyL1Names.includes('Dep. La Coruña'));
});

test('drawLuckyStarterClub favors lower-strength clubs over higher-strength clubs', () => {
  const pool = [
    {
      team: { id: 1, name: 'Club Débil', att: 1, opp: 2, def: 2 },
      compId: 'L7',
      leagueName: 'Miscelánea',
      totalTeams: 18,
      totalRounds: 34,
      strength: 5,
      weight: computeStarterCandidateWeight(5, 8),
      probability: 0,
      rankLabel: 'Top 1'
    },
    {
      team: { id: 2, name: 'Club Medio', att: 2, opp: 2, def: 2 },
      compId: 'L1',
      leagueName: 'Liga Española',
      totalTeams: 20,
      totalRounds: 38,
      strength: 6,
      weight: computeStarterCandidateWeight(6, 8),
      probability: 0,
      rankLabel: 'Top 1'
    },
    {
      team: { id: 3, name: 'Club Fuerte', att: 3, opp: 3, def: 2 },
      compId: 'L3',
      leagueName: 'Liga Inglesa',
      totalTeams: 20,
      totalRounds: 38,
      strength: 8,
      weight: computeStarterCandidateWeight(8, 8),
      probability: 0,
      rankLabel: 'Top 1'
    }
  ];

  // Low roll picks weakest team; very high roll can still pick strongest team
  assert.equal(drawLuckyStarterClub(pool, () => 0.01)?.team.name, 'Club Débil');
  assert.equal(drawLuckyStarterClub(pool, () => 0.999)?.team.name, 'Club Fuerte');

  let weakHits = 0;
  let strongHits = 0;
  const steps = 1000;
  for (let i = 0; i < steps; i++) {
    const picked = drawLuckyStarterClub(pool, () => (i + 0.5) / steps);
    if (picked?.team.id === 1) weakHits++;
    if (picked?.team.id === 3) strongHits++;
  }
  assert.ok(weakHits > strongHits * 10);
});
