import { resolveKnockoutMatchWinnerId } from './cupResolution';

export type NationalCupId = 'NC1' | 'NC2' | 'NC3' | 'NC4' | 'NC5' | 'NC6' | 'NC7' | 'NC8';

export const NATIONAL_CUP_IDS: readonly NationalCupId[] = [
  'NC1', 'NC2', 'NC3', 'NC4', 'NC5', 'NC6', 'NC7', 'NC8'
] as const;

export const NATIONAL_CUP_MATCH_WEEKS = [6, 12, 19, 26, 33, 38] as const;

export const NATIONAL_CUP_PHASES = [
  'PrimeraRonda',
  'Dieciseisavos',
  'Octavos',
  'Cuartos',
  'Semis',
  'Final',
  'Terminado'
] as const;

export type NationalCupPhase = typeof NATIONAL_CUP_PHASES[number];

export interface NationalCupConfig {
  id: NationalCupId;
  leagueId: 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8';
  country: string;
  name: string;
  shortName: string;
  tag: string;
}

export const NATIONAL_CUP_CONFIGS: Record<NationalCupId, NationalCupConfig> = {
  NC1: {
    id: 'NC1',
    leagueId: 'L1',
    country: 'España',
    name: 'Copa del Rey',
    shortName: 'Copa Rey',
    tag: 'ESP'
  },
  NC2: {
    id: 'NC2',
    leagueId: 'L2',
    country: 'Italia',
    name: 'Coppa Italia',
    shortName: 'Coppa',
    tag: 'ITA'
  },
  NC3: {
    id: 'NC3',
    leagueId: 'L3',
    country: 'Inglaterra',
    name: 'FA Cup',
    shortName: 'FA Cup',
    tag: 'ENG'
  },
  NC4: {
    id: 'NC4',
    leagueId: 'L4',
    country: 'Alemania',
    name: 'DFB-Pokal',
    shortName: 'Pokal',
    tag: 'GER'
  },
  NC5: {
    id: 'NC5',
    leagueId: 'L5',
    country: 'Países Bajos',
    name: 'KNVB Beker',
    shortName: 'KNVB',
    tag: 'NED'
  },
  NC6: {
    id: 'NC6',
    leagueId: 'L6',
    country: 'Francia',
    name: 'Coupe de France',
    shortName: 'Coupe FR',
    tag: 'FRA'
  },
  NC7: {
    id: 'NC7',
    leagueId: 'L7',
    country: 'Miscelánea A',
    name: 'Copa Miscelánea A',
    shortName: 'Copa Misc. A',
    tag: 'MSC-A'
  },
  NC8: {
    id: 'NC8',
    leagueId: 'L8',
    country: 'Miscelánea B',
    name: 'Copa Miscelánea B',
    shortName: 'Copa Misc. B',
    tag: 'MSC-B'
  }
};

export const NATIONAL_CUP_LIST: NationalCupConfig[] = NATIONAL_CUP_IDS.map((id) => NATIONAL_CUP_CONFIGS[id]);

export const getNationalCupConfig = (ncId?: string | null): NationalCupConfig | null => {
  if (!ncId) return null;
  const key = String(ncId).toUpperCase() as NationalCupId;
  return NATIONAL_CUP_CONFIGS[key] || null;
};

export const getNationalCupIdForLeague = (leagueId?: string | null): NationalCupId | null => {
  if (!leagueId) return null;
  const match = NATIONAL_CUP_LIST.find((cfg) => cfg.leagueId === leagueId);
  return match ? match.id : null;
};

export const ncPhaseLabel = (phase?: string | null): string => {
  switch (phase) {
    case 'PrimeraRonda':
      return '1ª Ronda';
    case 'Dieciseisavos':
      return 'Dieciseisavos (1/16)';
    case 'Octavos':
      return 'Octavos de Final';
    case 'Cuartos':
      return 'Cuartos de Final';
    case 'Semis':
      return 'Semifinales';
    case 'Final':
      return 'Gran Final';
    case 'Terminado':
      return 'Finalizado';
    default:
      return phase || 'Copa Nacional';
  }
};

export const orderCupPairUnderdogHost = (teamA: any, teamB: any): [any, any] => {
  const divA = Number(teamA?.originDiv || 1);
  const divB = Number(teamB?.originDiv || 1);
  if (divB > divA) return [teamB, teamA];
  return [teamA, teamB];
};

const emptyBracketSlots = () => ({
  Dieciseisavos: Array.from({ length: 16 }, (_, i) => ({
    id: `D${i + 1}`,
    hId: null,
    aId: null,
    sh: null,
    sa: null,
    penH: null,
    penA: null
  })),
  Octavos: Array.from({ length: 8 }, (_, i) => ({
    id: `O${i + 1}`,
    hId: null,
    aId: null,
    sh: null,
    sa: null,
    penH: null,
    penA: null
  })),
  Cuartos: Array.from({ length: 4 }, (_, i) => ({
    id: `C${i + 1}`,
    hId: null,
    aId: null,
    sh: null,
    sa: null,
    penH: null,
    penA: null
  })),
  Semis: Array.from({ length: 2 }, (_, i) => ({
    id: `S${i + 1}`,
    hId: null,
    aId: null,
    sh: null,
    sa: null,
    penH: null,
    penA: null
  })),
  Final: [
    {
      id: 'F1',
      hId: null,
      aId: null,
      sh: null,
      sa: null,
      penH: null,
      penA: null
    }
  ]
});

export const buildNationalCupFromLeague = (
  leagueComp: any,
  ncId: string,
  forceClubName: string | null = null,
  seasonNumber: number = 1
) => {
  const cfg = getNationalCupConfig(ncId);
  if (!cfg || !leagueComp) return null;

  const usedIds = new Set<number>();
  let nextFallbackId = 1000;
  const allocateId = (rawId: any, div: 1 | 2 | 3, idx: number): number => {
    const candidate = Number(rawId);
    if (Number.isInteger(candidate) && candidate > 0 && !usedIds.has(candidate)) {
      usedIds.add(candidate);
      return candidate;
    }
    let alt = (div - 1) * 100 + idx + 1;
    while (usedIds.has(alt)) {
      alt = ++nextFallbackId;
    }
    usedIds.add(alt);
    return alt;
  };

  const mapDivTeams = (list: any[] | undefined, div: 1 | 2 | 3) =>
    (Array.isArray(list) ? list : []).map((t, idx) => ({
      ...t,
      id: allocateId(t?.id, div, idx),
      originTeamId: t?.id ?? null,
      originDiv: div,
      league: cfg.leagueId,
      p: 0,
      w: 0,
      d: 0,
      l: 0,
      gf: 0,
      ga: 0,
      pts: 0
    }));

  const div1 = mapDivTeams(leagueComp.teams, 1);
  const div2 = mapDivTeams(leagueComp.teams2, 2);
  const div3 = mapDivTeams(leagueComp.teams3, 3);
  const allTeams = [...div1, ...div2, ...div3];

  if (allTeams.length === 0) return null;

  // Top Div 1 clubs (by previousStandings if available, else strength) earn 1st-round byes so round 2 has 32 teams
  const expectedByes = Math.max(0, Math.min(div1.length, 64 - allTeams.length));
  const prevStandingsNames: string[] = Array.isArray(leagueComp.previousStandings)
    ? leagueComp.previousStandings.map((r: any) => String(r?.name || '').toLowerCase())
    : [];

  const sortedDiv1ForByes = [...div1].sort((a, b) => {
    if (prevStandingsNames.length > 0) {
      const idxA = prevStandingsNames.indexOf(String(a.name || '').toLowerCase());
      const idxB = prevStandingsNames.indexOf(String(b.name || '').toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
    }
    const strA = (a.att || 1) + (a.opp || 1) + (a.def || 1);
    const strB = (b.att || 1) + (b.opp || 1) + (b.def || 1);
    return strB - strA;
  });

  const byeTeams = sortedDiv1ForByes.slice(0, expectedByes);
  const byeTeamIds = byeTeams.map((t) => t.id);
  const byeSet = new Set<number>(byeTeamIds);

  const prelimPool = allTeams
    .filter((t) => !byeSet.has(t.id))
    .sort(() => Math.random() - 0.5);

  const prelimMatches: any[] = [];
  for (let i = 0; i + 1 < prelimPool.length; i += 2) {
    const [home, away] = orderCupPairUnderdogHost(prelimPool[i], prelimPool[i + 1]);
    prelimMatches.push({
      id: `PR${prelimMatches.length + 1}`,
      hId: home.id,
      aId: away.id,
      sh: null,
      sa: null,
      penH: null,
      penA: null
    });
  }

  const baseSlots = emptyBracketSlots();
  let initialPhase: NationalCupPhase = 'PrimeraRonda';
  if (prelimMatches.length === 0 && allTeams.length === 32) {
    initialPhase = 'Dieciseisavos';
    const shuffled32 = [...allTeams].sort(() => Math.random() - 0.5);
    baseSlots.Dieciseisavos = Array.from({ length: 16 }, (_, i) => {
      const [home, away] = orderCupPairUnderdogHost(shuffled32[i * 2], shuffled32[i * 2 + 1]);
      return {
        id: `D${i + 1}`,
        hId: home.id,
        aId: away.id,
        sh: null,
        sa: null,
        penH: null,
        penA: null
      };
    });
  }

  const forcedLower = forceClubName ? forceClubName.trim().toLowerCase() : '';
  const forcedTeam = forcedLower
    ? allTeams.find((t) => String(t.name || '').trim().toLowerCase() === forcedLower) || null
    : null;

  return {
    id: cfg.id,
    type: 'cup',
    isNationalCup: true,
    leagueId: cfg.leagueId,
    country: cfg.country,
    name: cfg.name,
    shortName: cfg.shortName,
    tag: cfg.tag,
    season: seasonNumber,
    teams: allTeams,
    bracket: {
      byeTeamIds,
      PrimeraRonda: prelimMatches,
      ...baseSlots
    },
    phase: initialPhase,
    matchday: 0,
    history: [],
    showWinner: false,
    disqualified: false,
    userTeamId: forcedTeam?.id || allTeams[0]?.id || 1
  };
};

export interface NationalCupTeamSummary {
  compName: string;
  country: string;
  phase: string;
  phaseLabel: string;
  teamMember: any | null;
  notQualified: boolean;
  champion: boolean;
  runnerUp: boolean;
  hasByeThisRound: boolean;
  alive: boolean;
  eliminated: boolean;
  eliminatedPhase: string | null;
  roundMatch: any | null;
  isHome: boolean;
  rivalTeam: any | null;
  rivalName: string | null;
}

export const resolveNationalCupMatchForTeam = (
  cup: any,
  teamName?: string | null,
  teamId?: number | null
): NationalCupTeamSummary | null => {
  if (!cup || !Array.isArray(cup.teams)) return null;

  const lowerName = teamName ? String(teamName).trim().toLowerCase() : '';
  const myTeam =
    (lowerName
      ? cup.teams.find((t: any) => String(t?.name || '').trim().toLowerCase() === lowerName)
      : null) ||
    (teamId != null
      ? cup.teams.find((t: any) => t?.id === teamId || t?.originTeamId === teamId)
      : null) ||
    null;

  const phase = cup.phase || 'PrimeraRonda';
  const phaseLabel = ncPhaseLabel(phase);

  if (!myTeam) {
    return {
      compName: cup.name || 'Copa Nacional',
      country: cup.country || '',
      phase,
      phaseLabel,
      teamMember: null,
      notQualified: true,
      champion: false,
      runnerUp: false,
      hasByeThisRound: false,
      alive: false,
      eliminated: false,
      eliminatedPhase: null,
      roundMatch: null,
      isHome: true,
      rivalTeam: null,
      rivalName: null
    };
  }

  const finalRaw = cup.bracket?.Final;
  const finalMatch = Array.isArray(finalRaw) ? finalRaw[0] : finalRaw;
  const finalWinnerId = finalMatch ? resolveKnockoutMatchWinnerId(finalMatch, false) : null;
  const isCupDone = Boolean(cup.phase === 'Terminado' || cup.showWinner || finalWinnerId != null);

  if (isCupDone) {
    const isChamp = finalWinnerId === myTeam.id;
    const isRunnerUp = Boolean(
      !isChamp &&
      finalMatch &&
      (finalMatch.hId === myTeam.id || finalMatch.aId === myTeam.id)
    );
    let elimPhase: string | null = isRunnerUp ? ncPhaseLabel('Final') : null;
    if (!isChamp && !elimPhase) {
      for (const p of ['Semis', 'Cuartos', 'Octavos', 'Dieciseisavos', 'PrimeraRonda'] as const) {
        const list = Array.isArray(cup.bracket?.[p]) ? cup.bracket[p] : [];
        if (list.some((m: any) => m && (m.hId === myTeam.id || m.aId === myTeam.id))) {
          elimPhase = ncPhaseLabel(p);
          break;
        }
      }
    }
    return {
      compName: cup.name || 'Copa Nacional',
      country: cup.country || '',
      phase,
      phaseLabel,
      teamMember: myTeam,
      notQualified: false,
      champion: isChamp,
      runnerUp: isRunnerUp,
      hasByeThisRound: false,
      alive: false,
      eliminated: !isChamp,
      eliminatedPhase: elimPhase,
      roundMatch: null,
      isHome: true,
      rivalTeam: null,
      rivalName: null
    };
  }

  const byeIds: number[] = Array.isArray(cup.bracket?.byeTeamIds) ? cup.bracket.byeTeamIds : [];
  if (phase === 'PrimeraRonda' && byeIds.includes(myTeam.id)) {
    return {
      compName: cup.name || 'Copa Nacional',
      country: cup.country || '',
      phase,
      phaseLabel,
      teamMember: myTeam,
      notQualified: false,
      champion: false,
      runnerUp: false,
      hasByeThisRound: true,
      alive: true,
      eliminated: false,
      eliminatedPhase: null,
      roundMatch: null,
      isHome: true,
      rivalTeam: null,
      rivalName: null
    };
  }

  const phaseMatches = Array.isArray(cup.bracket?.[phase])
    ? cup.bracket[phase]
    : (cup.bracket?.[phase] ? [cup.bracket[phase]] : []);
  const roundMatch = phaseMatches.find(
    (m: any) => m && (m.hId === myTeam.id || m.aId === myTeam.id)
  ) || null;

  if (roundMatch) {
    const isHome = roundMatch.hId === myTeam.id;
    const rivalId = isHome ? roundMatch.aId : roundMatch.hId;
    const rivalTeam = cup.teams.find((t: any) => t.id === rivalId) || null;
    return {
      compName: cup.name || 'Copa Nacional',
      country: cup.country || '',
      phase,
      phaseLabel,
      teamMember: myTeam,
      notQualified: false,
      champion: false,
      runnerUp: false,
      hasByeThisRound: false,
      alive: true,
      eliminated: false,
      eliminatedPhase: null,
      roundMatch,
      isHome,
      rivalTeam,
      rivalName: rivalTeam?.name || null
    };
  }

  let elimPhase: string | null = null;
  for (const p of ['Semis', 'Cuartos', 'Octavos', 'Dieciseisavos', 'PrimeraRonda'] as const) {
    const list = Array.isArray(cup.bracket?.[p]) ? cup.bracket[p] : [];
    if (list.some((m: any) => m && (m.hId === myTeam.id || m.aId === myTeam.id))) {
      elimPhase = ncPhaseLabel(p);
      break;
    }
  }

  return {
    compName: cup.name || 'Copa Nacional',
    country: cup.country || '',
    phase,
    phaseLabel,
    teamMember: myTeam,
    notQualified: false,
    champion: false,
    runnerUp: false,
    hasByeThisRound: false,
    alive: false,
    eliminated: true,
    eliminatedPhase: elimPhase,
    roundMatch: null,
    isHome: true,
    rivalTeam: null,
    rivalName: null
  };
};
