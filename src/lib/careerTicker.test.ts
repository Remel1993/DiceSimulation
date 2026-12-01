import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCareerLiveTickerItems } from './careerTicker.ts';

test('buildCareerLiveTickerItems places user latest match result first, then league leaders, then derbies', () => {
  const allComps = {
    L1: {
      id: 'L1',
      name: 'LaLiga EA Sports (España)',
      type: 'league',
      matchday: 5,
      teams: [
        { id: 1, name: 'Real Madrid', pts: 15, gf: 14, ga: 3 },
        { id: 2, name: 'FC Barcelona', pts: 12, gf: 11, ga: 5 },
        { id: 3, name: 'Sevilla FC', pts: 8, gf: 7, ga: 6 },
        { id: 4, name: 'Real Betis', pts: 7, gf: 6, ga: 6 }
      ],
      history: [
        {
          day: 5,
          results: [
            { hId: 1, aId: 2, sh: 3, sa: 1 },
            { hId: 3, aId: 4, sh: 2, sa: 2 }
          ]
        }
      ],
      schedule: []
    },
    L2: {
      id: 'L2',
      name: 'Premier League (Inglaterra)',
      type: 'league',
      matchday: 5,
      teams: [
        { id: 10, name: 'Arsenal FC', pts: 13, gf: 10, ga: 4 },
        { id: 11, name: 'Liverpool FC', pts: 11, gf: 9, ga: 5 },
        { id: 12, name: 'Man United', pts: 6, gf: 5, ga: 7 }
      ],
      history: [],
      schedule: {
        5: [{ homeId: 11, awayId: 12 }]
      }
    }
  };
  // Convert schedule[5] cleanly as an array
  (allComps.L2 as any).schedule = [];
  (allComps.L2 as any).schedule[5] = [{ homeId: 11, awayId: 12 }];

  const items = buildCareerLiveTickerItems({
    allComps,
    career: {
      compId: 'L1',
      div: 1,
      teamId: 3,
      seasonLog: [
        {
          matchday: 5,
          rival: 'Real Betis',
          homeName: 'Sevilla FC',
          awayName: 'Real Betis',
          scoreH: 2,
          scoreA: 2,
          isHome: true,
          gf: 2,
          ga: 2,
          result: 'D',
          moraleRerollUsed: true,
          moraleRerollSavedGoal: true
        }
      ]
    },
    team: { id: 3, name: 'Sevilla FC' },
    seasonState: { currentWeek: 7 }
  });

  assert.equal(items[0].kind, 'career-result');
  assert.equal(items[0].scoreH, 2);
  assert.equal(items[0].scoreA, 2);
  assert.equal(items[0].moraleRerollUsed, true);
  assert.equal(items[0].moraleRerollSavedGoal, true);
  assert.match(items[0].text, /Sevilla FC 2-2 Real Betis/);

  const leaders = items.filter(i => i.kind === 'league-leader');
  assert.equal(leaders.length, 2);
  assert.equal(leaders[0].leaderName, 'Real Madrid');
  assert.equal(leaders[0].leaderPts, 15);
  assert.equal(leaders[1].leaderName, 'Arsenal FC');

  const derbies = items.filter(i => i.kind === 'derby');
  assert.ok(derbies.some(d => d.derbyName === 'El Clásico' && d.scoreH === 3 && d.scoreA === 1 && !d.isUpcoming));
  assert.ok(derbies.some(d => d.derbyName === 'Northwest Derby' && d.isUpcoming));
});

test('buildCareerLiveTickerItems shows simultaneous matches first when simultaneous feedback is active', () => {
  const items = buildCareerLiveTickerItems({
    allComps: {
      L1: {
        id: 'L1',
        name: 'LaLiga (España)',
        type: 'league',
        matchday: 12,
        teams: [{ id: 1, name: 'Real Madrid', pts: 30, gf: 25, ga: 7 }]
      }
    },
    career: {
      compId: 'L1',
      div: 1,
      teamId: 1,
      lastSimulationFeedback: { isSimultaneous: true },
      seasonLog: [
        {
          matchday: 'UCL - Grupos',
          isChampions: true,
          phase: 'groups',
          rival: 'Bayern Munich',
          homeName: 'Bayern Munich',
          awayName: 'Real Madrid',
          scoreH: 1,
          scoreA: 2,
          isHome: false,
          result: 'W'
        },
        {
          matchday: 12,
          rival: 'Getafe',
          homeName: 'Real Madrid',
          awayName: 'Getafe',
          scoreH: 3,
          scoreA: 0,
          isHome: true,
          result: 'W'
        }
      ]
    },
    team: { id: 1, name: 'Real Madrid' }
  });

  assert.equal(items[0].kind, 'career-result');
  assert.equal(items[1].kind, 'career-result');
  assert.equal(items[0].tag, 'MI PARTIDO');
  assert.equal(items[1].tag, 'SIMULTÁNEO');
});

test('buildCareerLiveTickerItems provides career-upcoming fallback before first match', () => {
  const items = buildCareerLiveTickerItems({
    allComps: {
      L3: {
        id: 'L3',
        name: 'Serie A (Italia)',
        type: 'league',
        matchday: 0,
        teams: [{ id: 1, name: 'Inter Milan', pts: 0, gf: 0, ga: 0 }]
      }
    },
    career: { compId: 'L3', div: 1, teamId: 1, seasonLog: [] },
    team: { id: 1, name: 'Inter Milan' },
    rival: { id: 2, name: 'AC Milan' },
    isHome: true,
    seasonState: { currentWeek: 1 }
  });

  assert.equal(items[0].kind, 'career-upcoming');
  assert.match(items[0].text, /Inter Milan vs AC Milan/);
  assert.equal(items[1].kind, 'league-leader');
});
