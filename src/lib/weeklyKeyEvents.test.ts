import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractWeeklyKeyEvents,
  matchesWeeklyKeyEventFilter
} from './weeklyKeyEvents';

function makeLeagueTeams(count = 20, prefix = 'Club') {
  return Array.from({ length: count }, (_, idx) => ({
    id: idx + 1,
    name: `${prefix} ${idx + 1}`,
    att: idx < 4 ? 5 : idx >= count - 4 ? 2 : 3,
    opp: idx < 4 ? 5 : idx >= count - 4 ? 2 : 3,
    def: idx < 4 ? 5 : idx >= count - 4 ? 2 : 3,
    color1: '#10b981',
    color2: '#064e3b',
    p: 34,
    w: Math.max(0, 22 - idx),
    d: 5,
    l: Math.min(34, 7 + idx),
    gf: Math.max(10, 65 - idx * 2),
    ga: 20 + idx * 2,
    pts: Math.max(10, (22 - idx) * 3 + 5)
  }));
}

test('extractWeeklyKeyEvents detects lead change and leader fall cleanly', () => {
  const teamsA = makeLeagueTeams(20, 'Alpha');
  // Team 1 was ahead before last round (80 -> 80 after loss), Team 2 won (78 -> 81)
  teamsA[0].pts = 80;
  teamsA[1].pts = 81;
  const comps = {
    L1: {
      id: 'L1',
      name: 'LaLiga',
      type: 'league',
      matchday: 20,
      teams: teamsA,
      teams2: makeLeagueTeams(20, 'Seg'),
      history: [
        {
          day: 'Jornada 20',
          results: [
            { hId: 1, aId: 15, sh: 0, sa: 2 },
            { hId: 2, aId: 10, sh: 3, sa: 0 }
          ]
        }
      ]
    }
  };

  const events = extractWeeklyKeyEvents(comps);
  assert.ok(events.some(e => e.compId === 'L1' && e.category === 'leader' && e.badge === 'Nuevo Líder'));
  assert.ok(events.some(e => e.compId === 'L1' && e.category === 'upset' && e.badge === 'Sorpresa'));
});

test('extractWeeklyKeyEvents detects mathematical champion, UCL clinch, and relegation only when newly clinched', () => {
  // 20-team league => 38 total rounds. At matchday 35, remaining = 3 => max remaining = 9 pts.
  const teams = makeLeagueTeams(20, 'Liga');
  // Before J35: Team 1 had 88 pts, Team 2 had 79 pts (gap 9, remainingPrev = 4 => 12 max, NOT clinched).
  // After J35: Team 1 wins -> 91 pts, Team 2 loses -> 79 pts (gap 12 > 9 remaining => JUST clinched!).
  teams[0].pts = 91;
  teams[1].pts = 79;
  teams[2].pts = 76;
  teams[3].pts = 74;
  // 5th place has 63 pts (max 72 < 74 => Team 4 JUST clinched UCL if previously within 12 pts)
  teams[4].pts = 63;
  // Keep 6th..17th (indices 5..16) strictly >= 38 pts so 17th place (index 16) is 38 pts
  for (let i = 5; i <= 16; i++) {
    teams[i].pts = 54 - i;
  }
  teams[17].pts = 31;
  teams[18].pts = 30;
  teams[19].pts = 27;

  const comps = {
    L3: {
      id: 'L3',
      name: 'Premier League',
      type: 'league',
      matchday: 35,
      teams,
      teams2: makeLeagueTeams(20, 'Champ'),
      history: [
        {
          day: 'Jornada 35',
          results: [
            { hId: 1, aId: 20, sh: 2, sa: 0 },
            { hId: 2, aId: 17, sh: 0, sa: 1 },
            { hId: 4, aId: 5, sh: 2, sa: 0 }
          ]
        }
      ]
    }
  };

  const events = extractWeeklyKeyEvents(comps, { maxPerLeague: 5 });
  assert.ok(events.some(e => e.badge === 'Campeón Mat.' && e.team.id === 1));
  assert.ok(events.some(e => e.badge === 'Champions' && e.category === 'clinch'));
  assert.ok(events.some(e => e.badge === 'Descenso' && e.team.id === 20));
});

test('extractWeeklyKeyEvents respects excludeCompId and category filter helpers', () => {
  const teamsL1 = makeLeagueTeams(20, 'Esp');
  teamsL1[0].pts = 75;
  teamsL1[1].pts = 74;
  const teamsL2 = makeLeagueTeams(20, 'Ita');
  teamsL2[0].pts = 75;
  teamsL2[1].pts = 74;

  const comps = {
    L1: {
      id: 'L1',
      name: 'LaLiga',
      type: 'league',
      matchday: 25,
      teams: teamsL1,
      history: [{ day: 'Jornada 25', results: [{ hId: 1, aId: 18, sh: 0, sa: 1 }] }]
    },
    L2: {
      id: 'L2',
      name: 'Serie A',
      type: 'league',
      matchday: 25,
      teams: teamsL2,
      history: [{ day: 'Jornada 25', results: [{ hId: 3, aId: 14, sh: 4, sa: 0 }] }]
    }
  };

  const excluded = extractWeeklyKeyEvents(comps, { excludeCompId: 'L1' });
  assert.equal(excluded.some(e => e.compId === 'L1'), false);
  assert.ok(excluded.some(e => e.compId === 'L2'));

  assert.equal(matchesWeeklyKeyEventFilter('thrashing', 'upset'), true);
  assert.equal(matchesWeeklyKeyEventFilter('leader', 'leader'), true);
  assert.equal(matchesWeeklyKeyEventFilter('clinch', 'clinch'), true);
  assert.equal(matchesWeeklyKeyEventFilter('clinch', 'upset'), false);
});
