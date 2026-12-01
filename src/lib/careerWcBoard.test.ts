import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCareerSeasonEndSummary,
  resolveCareerApplicationAndOffers,
  resolveCareerBoardState,
  tierOf
} from './career.ts';
import {
  ALL_WORLD_CUP_TEAMS,
  buildDynamicWCPool,
  replaceTeamInWorldCupDraw
} from './worldCup.ts';

test('Paso 2.1: ALL_WORLD_CUP_TEAMS unifica tier con career.ts (tierOf) y preserva wcPot para el bombo', () => {
  const arg = ALL_WORLD_CUP_TEAMS.find((t) => t.name === 'Argentina');
  const col = ALL_WORLD_CUP_TEAMS.find((t) => t.name === 'Colombia');
  const bol = ALL_WORLD_CUP_TEAMS.find((t) => t.name === 'Bolivia');
  const peru = ALL_WORLD_CUP_TEAMS.find((t) => t.name === 'Perú');
  assert.ok(arg && col && bol && peru);

  assert.equal(arg.wcPot, 1);
  assert.equal(arg.tier, 4);
  assert.equal(arg.tier, tierOf(arg));

  assert.equal(col.wcPot, 2);
  assert.equal(col.tier, tierOf(col));

  assert.equal(bol.wcPot, 4);
  assert.equal(bol.tier, 1);
  assert.equal(bol.tier, tierOf(bol));

  const pool = buildDynamicWCPool({ customTeams: [{ ...arg }] });
  assert.equal(pool.length, 32);
  pool.forEach((team) => {
    assert.ok(team.wcPot && team.wcPot >= 1 && team.wcPot <= 4);
    assert.equal(team.tier, tierOf(team));
  });

  const wcMock = {
    id: 'C2',
    teams: pool.map((t, idx) => ({ ...t, id: idx + 1 })),
    groups: [{ name: 'Grupo A', teamIds: [1, 2, 3, 4] }]
  };
  const replaced = replaceTeamInWorldCupDraw(wcMock, 1, peru);
  const peruInDraw = replaced.teams.find((t: any) => t.name === 'Perú');
  assert.ok(peruInDraw);
  assert.equal(peruInDraw.wcPot, 3);
  assert.equal(peruInDraw.tier, tierOf(peruInDraw));
});

test('Paso 2.2: resolveCareerBoardState conecta wcInfo, cumple wc_phase para Tiers 2-4 y penaliza eliminación temprana (<45%)', () => {
  // Tier 2 llega a Octavos -> objetivo wc_phase cumplido (done: true)
  const tier2Octavos = resolveCareerBoardState({
    career: {
      compId: 'C2',
      teamId: 'mex',
      tier: 2,
      reputation: 38,
      seasonStartReputation: 34,
      boardStrictness: 'exigente'
    },
    team: { id: 'mex', name: 'México', p: 3, w: 2, d: 0, l: 1, att: 3, opp: 4, def: 3 },
    seasonLog: [
      { isWorldCup: true, result: 'W' },
      { isWorldCup: true, result: 'W' },
      { isWorldCup: true, result: 'L' }
    ],
    wcInfo: {
      phase: 'Octavos',
      phaseLabel: 'Octavos de Final',
      alive: true,
      champion: false,
      eliminated: false
    }
  });
  const wcPhaseT2 = tier2Octavos.objectives.find((o: any) => o.key === 'wc_phase');
  assert.equal(wcPhaseT2?.done, true);
  assert.equal(wcPhaseT2?.status, 'completed');
  const repObjT2 = tier2Octavos.objectives.find((o: any) => o.key === 'reputation');
  assert.equal(repObjT2?.done, true);
  assert.equal(repObjT2?.targetValue, '38 pts');

  // Tier 3 llega a Cuartos -> objetivo wc_phase cumplido (done: true)
  const tier3Cuartos = resolveCareerBoardState({
    career: { compId: 'C2', teamId: 'col', tier: 3, reputation: 45, boardStrictness: 'exigente' },
    team: { id: 'col', name: 'Colombia', p: 4, w: 3, d: 0, l: 1 },
    wcInfo: { phase: 'Cuartos', phaseLabel: 'Cuartos de Final', alive: true, champion: false, eliminated: false }
  });
  assert.equal(tier3Cuartos.objectives.find((o: any) => o.key === 'wc_phase')?.done, true);

  // Tier 4 llega a Semis -> objetivo wc_phase cumplido (done: true)
  const tier4Semis = resolveCareerBoardState({
    career: { compId: 'C2', teamId: 'arg', tier: 4, reputation: 65, boardStrictness: 'exigente' },
    team: { id: 'arg', name: 'Argentina', p: 5, w: 4, d: 1, l: 0 },
    wcInfo: { phase: 'Semis', phaseLabel: 'Semifinales', alive: true, champion: false, eliminated: false }
  });
  assert.equal(tier4Semis.objectives.find((o: any) => o.key === 'wc_phase')?.done, true);

  // Tier 4 eliminado en Grupos con 0 victorias y exigencia implacable -> aplica -12 y cae muy por debajo de 45%
  const tier4ElimGroups = resolveCareerBoardState({
    career: {
      compId: 'C2',
      teamId: 'fra',
      tier: 4,
      reputation: 60,
      seasonStartReputation: 65,
      boardStrictness: 'implacable'
    },
    team: { id: 'fra', name: 'Francia', p: 3, w: 0, d: 1, l: 2 },
    wcInfo: {
      phase: 'groups',
      phaseLabel: 'Fase de Grupos',
      alive: false,
      champion: false,
      eliminated: true
    }
  });
  assert.ok(
    tier4ElimGroups.boardConfidence.score < 45,
    `Expected WC Tier 4 group exit confidence < 45, got ${tier4ElimGroups.boardConfidence.score}`
  );
  assert.equal(tier4ElimGroups.objectives.find((o: any) => o.key === 'wc_phase')?.status, 'failed');
  assert.equal(tier4ElimGroups.objectives.find((o: any) => o.key === 'wins')?.status, 'failed');
  assert.equal(tier4ElimGroups.objectives.find((o: any) => o.key === 'wins')?.statusLabel, 'No Alcanzado');

  // Frozen dismissal score preserved on respectFrozenDismissal
  const frozenBoard = resolveCareerBoardState({
    career: {
      compId: 'C2',
      teamId: 'fra',
      tier: 4,
      fired: true,
      dismissalBoardConfidence: 19,
      boardStrictness: 'exigente'
    },
    team: { id: 'fra', name: 'Francia', p: 3, w: 2, d: 0, l: 1 },
    wcInfo: { phase: 'groups', phaseLabel: 'Fase de Grupos', alive: false, champion: false, eliminated: true },
    respectFrozenDismissal: true
  });
  assert.equal(frozenBoard.boardConfidence.score, 19);
});

test('Paso 2.2b: computeCareerSeasonEndSummary despide a una selección Tier 4 eliminada en Grupos incluso con 2 victorias (6 pts)', () => {
  const argTeam = { id: 'arg', name: 'Argentina', att: 5, opp: 5, def: 4, p: 3, w: 2, d: 0, l: 1, pts: 6, gf: 4, ga: 3 };
  const otherA = { id: 'ger', name: 'Alemania', att: 4, opp: 4, def: 4, p: 3, w: 2, d: 1, l: 0, pts: 7, gf: 6, ga: 2 };
  const otherB = { id: 'jpn', name: 'Japón', att: 4, opp: 4, def: 4, p: 3, w: 2, d: 0, l: 1, pts: 6, gf: 6, ga: 3 };
  const otherC = { id: 'bol', name: 'Bolivia', att: 1, opp: 2, def: 3, p: 3, w: 0, d: 0, l: 3, pts: 0, gf: 1, ga: 9 };

  const summary = computeCareerSeasonEndSummary({
    career: {
      active: true,
      compId: 'C2',
      teamId: 'arg',
      teamName: 'Argentina',
      tier: 4,
      reputation: 70,
      pe: 10,
      boardStrictness: 'exigente',
      seasonLog: [
        { isWorldCup: true, result: 'W' },
        { isWorldCup: true, result: 'W' },
        { isWorldCup: true, result: 'L' }
      ]
    },
    careerTeam: argTeam,
    comps: {
      C2: {
        id: 'C2',
        phase: 'Terminado',
        teams: [argTeam, otherA, otherB, otherC],
        groups: [{ name: 'Grupo A', teamIds: ['ger', 'jpn', 'arg', 'bol'] }],
        bracket: {
          Octavos: [{ hId: 'ger', aId: 'mex', sh: 2, sa: 1 }, { hId: 'jpn', aId: 'usa', sh: 1, sa: 0 }],
          Final: [{ hId: 'ger', aId: 'jpn', sh: 2, sa: 0 }]
        }
      },
      L1: { id: 'L1', name: 'LaLiga', teams: [{ id: 'rm', name: 'Real Madrid', att: 5, opp: 5, def: 5 }] }
    },
    season: 1
  });

  assert.ok(summary);
  assert.equal(summary.review.fired, true);
  assert.equal(summary.review.performance.includes('Eliminado') || summary.review.note.includes('Eliminado'), true);
});

test('Paso 2.3: resolveCareerApplicationAndOffers evalúa Mundial C2 (no expectedPosition de liga de 32) y considera trophies.worldCup', () => {
  const wcTeams = [
    { id: 'arg', name: 'Argentina', att: 5, opp: 5, def: 4, p: 3, w: 1, d: 0, l: 2, pts: 3, gf: 2, ga: 5 },
    { id: 'bra', name: 'Brasil', att: 4, opp: 4, def: 4, p: 3, w: 3, d: 0, l: 0, pts: 9, gf: 7, ga: 1 },
    { id: 'mex', name: 'México', att: 3, opp: 4, def: 3, p: 3, w: 2, d: 0, l: 1, pts: 6, gf: 4, ga: 3 },
    { id: 'bol', name: 'Bolivia', att: 1, opp: 2, def: 3, p: 3, w: 0, d: 0, l: 3, pts: 0, gf: 1, ga: 5 }
  ];

  // Caso 1: Tier 4 eliminado en Grupos con rep 90 postula a club Tier 4 (exigencia 88) -> performanceScore -2 (-15 pts) rechaza
  const eliminatedApp = resolveCareerApplicationAndOffers(
    {
      compId: 'C2',
      teamId: 'arg',
      teamName: 'Argentina',
      tier: 4,
      reputation: 90,
      trophies: { leagues: 0, champions: 0, uel: 0, promotions: 0, worldCup: 0 },
      activeApplication: {
        teamId: 'city',
        teamName: 'Manchester City',
        compId: 'L2',
        compName: 'Premier League',
        tier: 4,
        weeksRemaining: 1,
        status: 'review'
      }
    },
    {
      currentTeams: wcTeams,
      reputationOverride: 90,
      matchdayLabel: 3,
      season: 1,
      wcComp: {
        id: 'C2',
        phase: 'Terminado',
        teams: wcTeams,
        groups: [{ name: 'Grupo A', teamIds: ['bra', 'mex', 'arg', 'bol'] }],
        bracket: {
          Octavos: [{ hId: 'bra', aId: 'mex', sh: 2, sa: 0 }],
          Final: [{ hId: 'bra', aId: 'mex', sh: 1, sa: 0 }]
        }
      }
    }
  );
  assert.equal(eliminatedApp.activeApplication, null);
  assert.equal(eliminatedApp.appResolutionModal?.accepted, false);

  // Caso 2: Campeón del Mundo Tier 3 (rep 74 + 10 perf + 5 trophies.worldCup = 89 >= 88) postula a club Tier 4 -> acepta
  const championApp = resolveCareerApplicationAndOffers(
    {
      compId: 'C2',
      teamId: 'col',
      teamName: 'Colombia',
      tier: 3,
      reputation: 74,
      trophies: { leagues: 0, champions: 0, uel: 0, promotions: 0, worldCup: 1 },
      activeApplication: {
        teamId: 'city',
        teamName: 'Manchester City',
        compId: 'L2',
        compName: 'Premier League',
        tier: 4,
        weeksRemaining: 1,
        status: 'review'
      }
    },
    {
      currentTeams: [{ id: 'col', name: 'Colombia', att: 4, opp: 5, def: 3, p: 7, w: 6, d: 1, l: 0, pts: 19, gf: 14, ga: 4 }],
      reputationOverride: 74,
      matchdayLabel: 7,
      season: 1,
      wcComp: {
        id: 'C2',
        phase: 'Terminado',
        teams: [
          { id: 'col', name: 'Colombia', att: 4, opp: 5, def: 3, p: 7, w: 6, d: 1, l: 0, pts: 19, gf: 14, ga: 4 },
          { id: 'arg', name: 'Argentina', att: 5, opp: 5, def: 4, p: 7, w: 5, d: 1, l: 1, pts: 16, gf: 12, ga: 5 }
        ],
        groups: [{ name: 'Grupo B', teamIds: ['col', 'arg'] }],
        bracket: {
          Octavos: [{ hId: 'col', aId: 'arg', sh: 1, sa: 0 }],
          Final: [{ hId: 'col', aId: 'arg', sh: 2, sa: 1 }]
        }
      }
    }
  );
  assert.equal(championApp.activeApplication, null);
  assert.equal(championApp.appResolutionModal?.accepted, true);
});
