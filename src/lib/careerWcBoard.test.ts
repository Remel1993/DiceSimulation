import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCareerSeasonEndSummary,
  computeWorldCupTeamMatchStats,
  resolveCareerApplicationAndOffers,
  resolveCareerBoardState,
  tierOf
} from './career.ts';
import {
  ALL_WORLD_CUP_TEAMS,
  buildDynamicWCPool,
  buildWorldCupCalendarMonths,
  computeWcBracketViewData,
  computeWcPendingMatchesCount,
  replaceTeamInWorldCupDraw,
  resolveWcActiveUserTie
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

test('Paso 3.1: buildWorldCupCalendarMonths genera las 7 fechas FIFA [5,13,21,29,35,41,42] y marca eliminadas las rondas futuras', () => {
  const colCatalog = ALL_WORLD_CUP_TEAMS.find((t) => t.name === 'Colombia')!;
  const pool = buildDynamicWCPool({ customTeams: [colCatalog] }).map((t, idx) => ({
    ...t,
    id: idx + 1,
    p: 3,
    w: idx === 0 ? 2 : 1,
    d: 0,
    l: idx === 0 ? 1 : 2,
    gf: idx === 0 ? 5 : 2,
    ga: 3,
    pts: idx === 0 ? 6 : 3
  }));
  const col = pool.find((t) => t.name === 'Colombia')!;
  const groups = Array.from({ length: 8 }, (_, gIdx) => ({
    name: `Grupo ${String.fromCharCode(65 + gIdx)}`,
    teamIds: pool.slice(gIdx * 4, gIdx * 4 + 4).map((t) => t.id)
  }));
  const colGroup = groups.find((g) => g.teamIds.includes(col.id))!;
  const colGroupRivals = colGroup.teamIds
    .filter((id) => id !== col.id)
    .map((id) => pool.find((t) => t.id === id)!);

  // Caso A: Fase de Grupos en curso con 1 partido jugado en seasonLog (newest-first)
  const wcActive = {
    id: 'C2',
    phase: 'groups',
    teams: pool,
    groups,
    bracket: {}
  };
  const monthsActive = buildWorldCupCalendarMonths({
    wcComp: wcActive,
    team: col,
    career: {
      teamId: col.id,
      seasonLog: [
        { isWorldCup: true, phase: 'groups', rival: colGroupRivals[0].name, gf: 2, ga: 1, result: 'W', isHome: true }
      ]
    }
  });
  const allItemsActive = monthsActive.flatMap((m) => m.items);
  assert.deepEqual(
    allItemsActive.map((i) => i.weekNum),
    [5, 13, 21, 29, 35, 41, 42]
  );
  assert.equal(monthsActive.length, 6);
  assert.equal(allItemsActive[0].played, true);
  assert.equal(allItemsActive[0].rival.name, colGroupRivals[0].name);
  assert.equal(allItemsActive[1].played, false);
  assert.ok(colGroupRivals.some((r) => r.name === allItemsActive[1].rival.name));
  assert.equal(allItemsActive[3].isProbable, true);

  // Caso B: Eliminado en Octavos -> Cuartos (W35), Semis (W41) y Final (W42) quedan isEliminated = true
  const otherId = pool.find((t) => t.id !== col.id)!.id;
  const wcElimOct = {
    id: 'C2',
    phase: 'Cuartos',
    teams: pool,
    groups,
    bracket: {
      Octavos: [{ id: 'O1', hId: otherId, aId: col.id, sh: 2, sa: 1 }],
      Cuartos: [{ id: 'Q1', hId: otherId, aId: pool[2].id }]
    }
  };
  const monthsElimOct = buildWorldCupCalendarMonths({
    wcComp: wcElimOct,
    team: col,
    career: {
      teamId: col.id,
      seasonLog: [
        { isWorldCup: true, phase: 'Octavos', rival: pool.find((t) => t.id === otherId)!.name, gf: 1, ga: 2, result: 'L' },
        { isWorldCup: true, phase: 'groups', rival: colGroupRivals[2].name, gf: 1, ga: 0, result: 'W' },
        { isWorldCup: true, phase: 'groups', rival: colGroupRivals[1].name, gf: 2, ga: 2, result: 'D' },
        { isWorldCup: true, phase: 'groups', rival: colGroupRivals[0].name, gf: 2, ga: 1, result: 'W' }
      ]
    }
  });
  const itemsElimOct = monthsElimOct.flatMap((m) => m.items);
  assert.equal(itemsElimOct[3].played, true);
  assert.equal(itemsElimOct[3].isEliminated, false);
  assert.equal(itemsElimOct[4].isEliminated, true);
  assert.equal(itemsElimOct[5].isEliminated, true);
  assert.equal(itemsElimOct[6].isEliminated, true);
});

test('Paso 3.4: resolveWcActiveUserTie avanza la tarjeta a Cuartos, Semis, 3º Puesto y Final (Campeón)', () => {
  const reqTeams = ['Argentina', 'Brasil', 'Francia', 'España'].map(
    (name) => ALL_WORLD_CUP_TEAMS.find((t) => t.name === name)!
  );
  const pool = buildDynamicWCPool({ customTeams: reqTeams }).map((t, idx) => ({ ...t, id: idx + 1 }));
  const arg = pool.find((t) => t.name === 'Argentina')!;
  const bra = pool.find((t) => t.name === 'Brasil')!;
  const fra = pool.find((t) => t.name === 'Francia')!;
  const esp = pool.find((t) => t.name === 'España')!;
  const groups = Array.from({ length: 8 }, (_, gIdx) => ({
    name: `Grupo ${String.fromCharCode(65 + gIdx)}`,
    teamIds: pool.slice(gIdx * 4, gIdx * 4 + 4).map((t) => t.id)
  }));

  // En Cuartos por jugar
  const wcCuartos = {
    id: 'C2',
    phase: 'Cuartos',
    teams: pool,
    groups,
    bracket: {
      Octavos: [{ id: 'O1', hId: arg.id, aId: esp.id, sh: 2, sa: 0 }],
      Cuartos: [{ id: 'Q1', hId: arg.id, aId: bra.id }]
    }
  };
  const resCuartos = resolveWcActiveUserTie(computeWcBracketViewData(wcCuartos, arg));
  assert.equal(resCuartos.round, 'Cuartos');
  assert.equal(resCuartos.headerTitle, 'Tu Cruce en Cuartos de Final');
  assert.equal(resCuartos.rivalTeam?.id, bra.id);

  // En Gran Final ganada -> Campeón del Mundo
  const wcFinal = {
    id: 'C2',
    phase: 'Terminado',
    teams: pool,
    groups,
    bracket: {
      Octavos: [{ id: 'O1', hId: arg.id, aId: esp.id, sh: 2, sa: 0 }],
      Cuartos: [{ id: 'Q1', hId: arg.id, aId: bra.id, sh: 1, sa: 0 }],
      Semis: [{ id: 'S1', hId: arg.id, aId: esp.id, sh: 3, sa: 1 }],
      Final: [{ id: 'F1', hId: arg.id, aId: fra.id, sh: 3, sa: 3, penH: 4, penA: 2 }]
    }
  };
  const resFinal = resolveWcActiveUserTie(computeWcBracketViewData(wcFinal, arg));
  assert.equal(resFinal.round, 'Final');
  assert.equal(resFinal.isChampion, true);
  assert.equal(resFinal.badgeText, '¡Campeón del Mundo!');
  assert.equal(resFinal.rivalTeam?.id, fra.id);

  // En 3º Puesto
  const wcTercer = {
    id: 'C2',
    phase: 'TercerPuesto',
    teams: pool,
    groups,
    bracket: {
      Octavos: [{ id: 'O1', hId: arg.id, aId: esp.id, sh: 2, sa: 0 }],
      Cuartos: [{ id: 'Q1', hId: arg.id, aId: bra.id, sh: 1, sa: 0 }],
      Semis: [{ id: 'S1', hId: fra.id, aId: arg.id, sh: 2, sa: 1 }],
      TercerPuesto: [{ id: 'TP1', hId: arg.id, aId: esp.id }]
    }
  };
  const resTp = resolveWcActiveUserTie(computeWcBracketViewData(wcTercer, arg));
  assert.equal(resTp.round, 'TercerPuesto');
  assert.equal(resTp.compactLabel, '3º Puesto:');
  assert.equal(resTp.rivalTeam?.id, esp.id);
});

test('Paso 3.5: computeWcPendingMatchesCount retorna 0 al quedar eliminado en Grupos, Octavos o Cuartos y 1 si sigue en Semis/Final', () => {
  assert.equal(
    computeWcPendingMatchesCount({
      wcMatchesPlayed: 3,
      wcComp: { phase: 'Octavos' },
      wcInfo: { eliminated: true, alive: false },
      wcFinished: false
    }),
    0
  );
  assert.equal(
    computeWcPendingMatchesCount({
      wcMatchesPlayed: 4,
      wcComp: { phase: 'Cuartos' },
      wcInfo: { eliminated: true, alive: false },
      wcFinished: false
    }),
    0
  );
  assert.equal(
    computeWcPendingMatchesCount({
      wcMatchesPlayed: 5,
      wcComp: { phase: 'Semis' },
      wcInfo: { eliminated: true, alive: false },
      wcFinished: false
    }),
    0
  );
  // Perdedor de Semis que aún juega 3º Puesto (alive: true) -> 1 partido pendiente (7 - 6)
  assert.equal(
    computeWcPendingMatchesCount({
      wcMatchesPlayed: 6,
      wcComp: { phase: 'TercerPuesto' },
      wcInfo: { eliminated: false, alive: true },
      wcFinished: false
    }),
    1
  );
  // Ganador de Semis esperando Final mientras se juega 3º Puesto -> 1 partido pendiente
  assert.equal(
    computeWcPendingMatchesCount({
      wcMatchesPlayed: 6,
      wcComp: { phase: 'TercerPuesto' },
      wcInfo: { eliminated: false, alive: false, awaitingFinal: true },
      wcFinished: false
    }),
    1
  );
  // Torneo concluido -> 0
  assert.equal(
    computeWcPendingMatchesCount({
      wcMatchesPlayed: 7,
      wcComp: { phase: 'Terminado' },
      wcInfo: { eliminated: false, alive: false, champion: true },
      wcFinished: true
    }),
    0
  );
});


test('Paso 4.2: computeWorldCupTeamMatchStats y computeCareerSeasonEndSummary entregan PJ/V-E-D/Goles y wcResult propio de Mundial', () => {
  // 1) Eliminado en Grupos (3 PJ en team, sin cruces KO)
  const groupOnlyTeam = { id: 'mex', name: 'México', p: 3, w: 1, d: 0, l: 2, gf: 3, ga: 5, pts: 3 };
  assert.deepEqual(
    computeWorldCupTeamMatchStats({ team: groupOnlyTeam, wcComp: { phase: 'Octavos', bracket: {} } }),
    { played: 3, won: 1, drawn: 0, lost: 2, gf: 3, ga: 5, gd: -2, gdText: '-2', pts: 3 }
  );

  // 2) Grupos (3 PJ) + Octavos (ganado) + Cuartos (perdido) -> 5 PJ sin doble conteo
  const koStats = computeWorldCupTeamMatchStats({
    team: { id: 'col', name: 'Colombia', p: 3, w: 2, d: 1, l: 0, gf: 6, ga: 2, pts: 7 },
    wcComp: {
      phase: 'Semis',
      bracket: {
        Octavos: [{ hId: 'col', aId: 'usa', sh: 2, sa: 0 }],
        Cuartos: [{ hId: 'bra', aId: 'col', sh: 2, sa: 1 }],
        Semis: [{ hId: 'bra', aId: 'arg', sh: null, sa: null }]
      }
    }
  });
  assert.deepEqual(koStats, {
    played: 5,
    won: 3,
    drawn: 1,
    lost: 1,
    gf: 9,
    ga: 4,
    gd: 5,
    gdText: '+5',
    pts: 10
  });

  // 3) Fixture con p > 3 (ej. p: 7) no vuelve a sumar bracket
  const preAggregated = computeWorldCupTeamMatchStats({
    team: { id: 'arg', name: 'Argentina', p: 7, w: 6, d: 1, l: 0, gf: 14, ga: 4, pts: 19 },
    wcComp: {
      phase: 'Terminado',
      bracket: {
        Final: [{ hId: 'arg', aId: 'fra', sh: 2, sa: 0 }]
      }
    }
  });
  assert.equal(preAggregated.played, 7);
  assert.equal(preAggregated.gf, 14);

  // 4) Fallback a seasonLog cuando team.p es 0
  const fromLogs = computeWorldCupTeamMatchStats({
    team: { id: 'per', name: 'Perú', p: 0 },
    seasonLog: [
      { isWorldCup: true, result: 'W', gf: 2, ga: 1 },
      { isWorldCup: true, result: 'D', gf: 0, ga: 0 },
      { isWorldCup: false, result: 'L', gf: 0, ga: 3 }
    ]
  });
  assert.deepEqual(fromLogs, {
    played: 2,
    won: 1,
    drawn: 1,
    lost: 0,
    gf: 2,
    ga: 1,
    gd: 1,
    gdText: '+1',
    pts: 4
  });

  // 5) computeCareerSeasonEndSummary cuando cae eliminado temprano en Semana 21 (C2 aún en Octavos)
  const elimTeam = { id: 'mex', name: 'México', att: 3, opp: 4, def: 3, p: 3, w: 1, d: 0, l: 2, pts: 3, gf: 3, ga: 5 };
  const rival1 = { id: 'bra', name: 'Brasil', att: 5, opp: 5, def: 4, p: 3, w: 3, d: 0, l: 0, pts: 9, gf: 8, ga: 1 };
  const rival2 = { id: 'jpn', name: 'Japón', att: 4, opp: 4, def: 4, p: 3, w: 2, d: 0, l: 1, pts: 6, gf: 5, ga: 3 };
  const rival3 = { id: 'bol', name: 'Bolivia', att: 1, opp: 2, def: 3, p: 3, w: 0, d: 0, l: 3, pts: 0, gf: 1, ga: 8 };
  const earlySummary = computeCareerSeasonEndSummary({
    career: {
      active: true,
      compId: 'C2',
      teamId: 'mex',
      teamName: 'México',
      tier: 2,
      reputation: 42,
      pe: 5,
      boardStrictness: 'exigente',
      seasonLog: [
        { isWorldCup: true, result: 'L', gf: 1, ga: 2 },
        { isWorldCup: true, result: 'W', gf: 2, ga: 1 },
        { isWorldCup: true, result: 'L', gf: 0, ga: 2 }
      ]
    },
    careerTeam: elimTeam,
    comps: {
      C2: {
        id: 'C2',
        name: 'Copa del Mundo',
        phase: 'Octavos',
        teams: [elimTeam, rival1, rival2, rival3],
        groups: [{ name: 'Grupo A', teamIds: ['bra', 'jpn', 'mex', 'bol'] }],
        bracket: {
          Octavos: [{ hId: 'bra', aId: 'usa', sh: null, sa: null }]
        }
      },
      L1: { id: 'L1', name: 'LaLiga', teams: [{ id: 'rm', name: 'Real Madrid', att: 5, opp: 5, def: 5 }] }
    },
    season: 1
  });

  assert.ok(earlySummary);
  const rev = earlySummary.review as any;
  assert.equal(rev.isWorldCup, true);
  assert.equal(rev.wcEndedEarly, true);
  assert.equal(rev.wcPhaseReached, 'groups');
  assert.equal(rev.wcResult, 'Mundial: Fase de Grupos');
  assert.deepEqual(rev.wcStats, {
    played: 3,
    won: 1,
    drawn: 0,
    lost: 2,
    gf: 3,
    ga: 5,
    gd: -2,
    gdText: '-2',
    pts: 3
  });
});

