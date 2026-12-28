import { resolveKnockoutMatchWinnerId } from './cupResolution';

export type NationalCupId = 'NC1' | 'NC2' | 'NC3' | 'NC4' | 'NC5' | 'NC6' | 'NC7' | 'NC8' | 'NC9' | 'NC10';

export const NATIONAL_CUP_IDS: readonly NationalCupId[] = [
  'NC1', 'NC2', 'NC3', 'NC4', 'NC5', 'NC6', 'NC7', 'NC8', 'NC9', 'NC10'
] as const;

export const NATIONAL_CUP_MATCH_WEEKS = [6, 12, 19, 26, 33, 38] as const;
export const NATIONAL_CUP_PRELIM_MATCH_WEEKS = [4, 6, 12, 19, 26, 33, 38] as const;

export const NATIONAL_CUP_PHASES = [
  'RondaPreliminar',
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
  leagueId: 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10';
  country: string;
  name: string;
  shortName: string;
  tag: string;
  hasPrelimRound: boolean;
  /** Real domestic cup format summary for UI and draw logic */
  formatLabel: string;
}

export const NATIONAL_CUP_CONFIGS: Record<NationalCupId, NationalCupConfig> = {
  NC1: {
    id: 'NC1',
    leagueId: 'L1',
    country: 'España',
    name: 'Copa del Rey',
    shortName: 'Copa Rey',
    tag: 'ESP',
    hasPrelimRound: false,
    formatLabel: 'Top 4 Supercopa exentos a 1/16 · Bombo 1ª/2ª vs 3ª'
  },
  NC2: {
    id: 'NC2',
    leagueId: 'L2',
    country: 'Italia',
    name: 'Coppa Italia',
    shortName: 'Coppa',
    tag: 'ITA',
    hasPrelimRound: true,
    formatLabel: 'Serie B vs C en Preliminar · 9º–20º Serie A en 1ª · Top 8 Serie A en Octavos (casa)'
  },
  NC3: {
    id: 'NC3',
    leagueId: 'L3',
    country: 'Inglaterra',
    name: 'FA Cup',
    shortName: 'FA Cup',
    tag: 'ENG',
    hasPrelimRound: true,
    formatLabel: 'League One en Preliminar · Championship en 1ª · Top 14 Premier en 1/16'
  },
  NC4: {
    id: 'NC4',
    leagueId: 'L4',
    country: 'Alemania',
    name: 'DFB-Pokal',
    shortName: 'Pokal',
    tag: 'GER',
    hasPrelimRound: false,
    formatLabel: 'Bombo Pro vs Amateur · 3.Liga y 2.Bundesliga siempre locales ante 1ª'
  },
  NC5: {
    id: 'NC5',
    leagueId: 'L5',
    country: 'Países Bajos',
    name: 'KNVB Beker',
    shortName: 'KNVB',
    tag: 'NED',
    hasPrelimRound: false,
    formatLabel: 'Top 10 Eredivisie exentos a 1/16 · Cruces protegidos por categoría'
  },
  NC6: {
    id: 'NC6',
    leagueId: 'L6',
    country: 'Francia',
    name: 'Coupe de France',
    shortName: 'Coupe FR',
    tag: 'FRA',
    hasPrelimRound: true,
    formatLabel: 'National y Ligue 2 en rondas previas · Toda la Ligue 1 entra en 1/16'
  },
  NC7: {
    id: 'NC7',
    leagueId: 'L7',
    country: 'Miscelánea A',
    name: 'Copa Miscelánea A',
    shortName: 'Copa Misc. A',
    tag: 'MSC-A',
    hasPrelimRound: false,
    formatLabel: 'Top 10 exentos a 1/16 · Bombos por división y cabezas de serie'
  },
  NC8: {
    id: 'NC8',
    leagueId: 'L8',
    country: 'Miscelánea B',
    name: 'Copa Miscelánea B',
    shortName: 'Copa Misc. B',
    tag: 'MSC-B',
    hasPrelimRound: false,
    formatLabel: 'Top 10 exentos a 1/16 · Bombos por división y cabezas de serie'
  },
  NC9: {
    id: 'NC9',
    leagueId: 'L9',
    country: 'Miscelánea C',
    name: 'Copa Miscelánea C',
    shortName: 'Copa Misc. C',
    tag: 'MSC-C',
    hasPrelimRound: false,
    formatLabel: 'Top 10 exentos a 1/16 · Bombos por división y cabezas de serie'
  },
  NC10: {
    id: 'NC10',
    leagueId: 'L10',
    country: 'Miscelánea D',
    name: 'Copa Miscelánea D',
    shortName: 'Copa Misc. D',
    tag: 'MSC-D',
    hasPrelimRound: false,
    formatLabel: 'Top 10 exentos a 1/16 · Bombos por división y cabezas de serie'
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

export const hasNationalCupPrelimRound = (ncId?: string | null): boolean => {
  const cfg = getNationalCupConfig(ncId);
  return Boolean(cfg?.hasPrelimRound);
};

export const getNationalCupActivePhases = (ncId?: string | null): NationalCupPhase[] => {
  return hasNationalCupPrelimRound(ncId)
    ? ['RondaPreliminar', 'PrimeraRonda', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final']
    : ['PrimeraRonda', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final'];
};

export const getNationalCupMatchWeeks = (ncId?: string | null): readonly number[] => {
  return hasNationalCupPrelimRound(ncId)
    ? NATIONAL_CUP_PRELIM_MATCH_WEEKS
    : NATIONAL_CUP_MATCH_WEEKS;
};

export const ncPhaseLabel = (phase?: string | null): string => {
  switch (phase) {
    case 'RondaPreliminar':
      return 'Ronda Preliminar';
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

/**
 * Generates canonical tournament seed indices for a bracket of `size` (power of 2).
 * Ensures #1 and #2 sit in opposite halves, #1..#4 in distinct quarters, #1..#8 in distinct eighths,
 * and every first-round pair meets worst available opponent (#1 vs #size, #2 vs #size-1, etc.).
 */
export const buildSeedOrder = (size: number): number[] => {
  if (size <= 2) return size === 1 ? [0] : [0, 1];
  let order = [0, 1];
  while (order.length < size) {
    const nextSize = order.length * 2;
    const next: number[] = [];
    for (const s of order) {
      next.push(s, nextSize - 1 - s);
    }
    order = next;
  }
  return order.slice(0, size);
};

const makeMatch = (id: string, hId: number | null, aId: number | null) => ({
  id,
  hId,
  aId,
  sh: null,
  sa: null,
  penH: null,
  penA: null,
  sh2: null,
  sa2: null
});

const emptyBracketSlots = () => ({
  Dieciseisavos: Array.from({ length: 16 }, (_, i) => makeMatch(`D${i + 1}`, null, null)),
  Octavos: Array.from({ length: 8 }, (_, i) => makeMatch(`O${i + 1}`, null, null)),
  Cuartos: Array.from({ length: 4 }, (_, i) => makeMatch(`C${i + 1}`, null, null)),
  Semis: Array.from({ length: 2 }, (_, i) => makeMatch(`S${i + 1}`, null, null)),
  Final: [makeMatch('F1', null, null)]
});

const teamStrength = (t: any): number =>
  (Number(t?.att) || 1) + (Number(t?.opp) || 1) + (Number(t?.def) || 1);

const sortDivisionTeams = (teams: any[], prevStandings: any[] | null | undefined): any[] => {
  const prevNames: string[] = Array.isArray(prevStandings)
    ? prevStandings.map((r: any) => String(r?.name || '').trim().toLowerCase())
    : [];

  return [...teams].sort((a, b) => {
    if (prevNames.length > 0) {
      const idxA = prevNames.indexOf(String(a?.name || '').trim().toLowerCase());
      const idxB = prevNames.indexOf(String(b?.name || '').trim().toLowerCase());
      if (idxA !== -1 && idxB !== -1 && idxA !== idxB) return idxA - idxB;
      if (idxA !== -1 && idxB === -1) return -1;
      if (idxB !== -1 && idxA === -1) return 1;
    }
    const diffStr = teamStrength(b) - teamStrength(a);
    if (diffStr !== 0) return diffStr;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });
};

const getTeamSeedKey = (team: any, seedRankByTeamId: Record<number, number>): number => {
  if (!team) return 9999;
  const saved = seedRankByTeamId?.[team.id];
  if (typeof saved === 'number' && Number.isFinite(saved)) return saved;
  const div = Number(team.originDiv || 1);
  return div * 100 - teamStrength(team);
};

/**
 * Pairs a pool of teams without matching strong Div 1 teams against each other whenever
 * lower-division opponents exist, and orders each pair so the lower-division club hosts.
 * Same-division leftovers are folded top-vs-bottom (strongest vs weakest within that pool).
 */
const buildCrossDivisionMatches = (
  pool: any[],
  seedRankByTeamId: Record<number, number>,
  prefix: string
): any[] => {
  const sortAsc = (arr: any[]) =>
    [...arr].sort((a, b) => getTeamSeedKey(a, seedRankByTeamId) - getTeamSeedKey(b, seedRankByTeamId));

  const d1 = sortAsc(pool.filter((t) => Number(t?.originDiv || 1) === 1));
  const d2 = sortAsc(pool.filter((t) => Number(t?.originDiv || 1) === 2));
  const d3 = sortAsc(pool.filter((t) => Number(t?.originDiv || 1) >= 3));

  const matches: any[] = [];
  const pushPair = (tA: any, tB: any) => {
    const [home, away] = orderCupPairUnderdogHost(tA, tB);
    matches.push(makeMatch(`${prefix}${matches.length + 1}`, home.id, away.id));
  };

  // 1. Pair Div 1 strongest-first against lowest-division opponents (Div 3 weakest first, then Div 2 weakest first)
  while (d1.length > 0 && (d3.length > 0 || d2.length > 0)) {
    const top = d1.shift()!;
    const opponent = d3.length > 0 ? d3.pop()! : d2.pop()!;
    pushPair(top, opponent);
  }

  // 2. Pair remaining Div 3 (weakest/remaining) against Div 2 (strongest/remaining)
  while (d3.length > 0 && d2.length > 0) {
    const low = d3.shift()!;
    const mid = d2.pop()!;
    pushPair(low, mid);
  }

  // 3. Fold remaining same-division teams using seeded pairing (best vs worst within tier)
  const foldSingleTier = (tier: any[]) => {
    const sorted = sortAsc(tier);
    const len = sorted.length;
    if (len < 2) return;
    // If power of 2 or even >= 4, use seeded order when >= 4 so top seeds sit on opposite sides
    if ((len & (len - 1)) === 0 && len >= 4) {
      const order = buildSeedOrder(len);
      for (let i = 0; i + 1 < order.length; i += 2) {
        pushPair(sorted[order[i]], sorted[order[i + 1]]);
      }
    } else {
      let left = 0;
      let right = len - 1;
      while (left < right) {
        pushPair(sorted[left], sorted[right]);
        left += 1;
        right -= 1;
      }
    }
  };

  // Combine any rare odd leftover across remaining buckets safely
  const leftovers = [...d1, ...d2, ...d3];
  if (d1.length % 2 === 0 && d2.length % 2 === 0 && d3.length % 2 === 0) {
    foldSingleTier(d1);
    foldSingleTier(d2);
    foldSingleTier(d3);
  } else {
    foldSingleTier(leftovers);
  }

  return matches;
};

/**
 * Places qualified teams into a canonical seeded bracket (e.g. 32 or 16 clubs)
 * separating top seeds across opposite halves/quarters and matching top vs bottom.
 */
const buildSeededBracketMatches = (
  teamIds: Array<number | null | undefined>,
  teams: any[],
  seedRankByTeamId: Record<number, number>,
  prefix: string,
  options: { underdogHost?: boolean } = { underdogHost: true }
): any[] => {
  const teamById = new Map<number, any>((teams || []).map((t: any) => [t.id, t]));
  const resolvedTeams = teamIds
    .filter((id): id is number => id !== null && id !== undefined)
    .map((id) => teamById.get(id))
    .filter(Boolean)
    .sort((a, b) => {
      const divDiff = Number(a.originDiv || 1) - Number(b.originDiv || 1);
      if (divDiff !== 0) return divDiff;
      return getTeamSeedKey(a, seedRankByTeamId) - getTeamSeedKey(b, seedRankByTeamId);
    });

  const count = resolvedTeams.length;
  const matches: any[] = [];
  if (count < 2) return matches;

  const isPow2 = (count & (count - 1)) === 0;
  if (isPow2) {
    const order = buildSeedOrder(count);
    for (let i = 0; i + 1 < order.length; i += 2) {
      const tA = resolvedTeams[order[i]];
      const tB = resolvedTeams[order[i + 1]];
      const [home, away] = options.underdogHost ? orderCupPairUnderdogHost(tA, tB) : [tA, tB];
      matches.push(makeMatch(`${prefix}${matches.length + 1}`, home.id, away.id));
    }
  } else {
    let left = 0;
    let right = count - 1;
    while (left < right) {
      const tA = resolvedTeams[left];
      const tB = resolvedTeams[right];
      const [home, away] = options.underdogHost ? orderCupPairUnderdogHost(tA, tB) : [tA, tB];
      matches.push(makeMatch(`${prefix}${matches.length + 1}`, home.id, away.id));
      left += 1;
      right -= 1;
    }
  }

  return matches;
};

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

  const div1 = sortDivisionTeams(mapDivTeams(leagueComp.teams, 1), leagueComp.previousStandings);
  const div2 = sortDivisionTeams(mapDivTeams(leagueComp.teams2, 2), leagueComp.previousStandings2);
  const div3 = sortDivisionTeams(mapDivTeams(leagueComp.teams3, 3), leagueComp.previousStandings3);
  const allTeams = [...div1, ...div2, ...div3];

  if (allTeams.length === 0) return null;

  // Deterministic global seeding rank (1..N across Div 1 -> Div 2 -> Div 3)
  const seedRankByTeamId: Record<number, number> = {};
  allTeams.forEach((t, idx) => {
    seedRankByTeamId[t.id] = idx + 1;
  });

  const baseSlots: any = emptyBracketSlots();
  let initialPhase: NationalCupPhase = 'PrimeraRonda';
  let rondaPreliminarMatches: any[] = [];
  let prelimMatches: any[] = [];
  let rondaPreliminarByeIds: number[] = [];
  let rondaPreliminarAdvanceIds: number[] = [];
  let byeTeamIds: number[] = [];
  let octavosByeTeamIds: number[] = [];

  if (cfg.id === 'NC2' && div1.length >= 20 && div2.length >= 2 && div3.length >= 2) {
    // COPPA ITALIA:
    // - Top 8 Serie A exempt until Octavos (enter as home teams in seeded Octavos)
    // - Serie A 9º..20º exempt from Ronda Preliminar (enter in Primera Ronda)
    // - Ronda Preliminar (W4): Serie C vs Serie B (20 matches -> 20 winners)
    octavosByeTeamIds = div1.slice(0, 8).map((t) => t.id);
    rondaPreliminarAdvanceIds = div1.slice(8).map((t) => t.id);
    rondaPreliminarByeIds = div1.map((t) => t.id);
    const prelimPool = [...div2, ...div3];
    rondaPreliminarMatches = buildCrossDivisionMatches(prelimPool, seedRankByTeamId, 'RP');
    initialPhase = 'RondaPreliminar';
    // Coppa Italia Dieciseisavos has 8 ties (16 clubs -> 8 survivors joining the 8 Serie A Octavos seeds)
    baseSlots.Dieciseisavos = Array.from({ length: 8 }, (_, i) => makeMatch(`D${i + 1}`, null, null));
  } else if (cfg.id === 'NC3' && div3.length >= 4 && div2.length >= 4 && div1.length >= 16) {
    // FA CUP:
    // - Top 14 Premier League exempt until Dieciseisavos (3rd Round Proper)
    // - Ronda Preliminar (W4): Solo League One (20 Div3 -> 10 matches -> 10 winners)
    // - Primera Ronda (W6): 10 League One winners + 20 Championship + 6 Premier (15º..20º) = 36 -> 18 matches -> 18 winners
    // - Dieciseisavos (W12): Top 14 Premier + 18 winners = 32 -> 16 matches
    byeTeamIds = div1.slice(0, 14).map((t) => t.id);
    rondaPreliminarAdvanceIds = [...div1.slice(14).map((t) => t.id), ...div2.map((t) => t.id)];
    rondaPreliminarByeIds = [...div1.map((t) => t.id), ...div2.map((t) => t.id)];
    rondaPreliminarMatches = buildCrossDivisionMatches(div3, seedRankByTeamId, 'RP');
    initialPhase = 'RondaPreliminar';
  } else if (cfg.id === 'NC6' && div3.length >= 6 && div2.length >= 2 && div1.length >= 10) {
    // COUPE DE FRANCE:
    // - ALL Ligue 1 clubs exempt until Dieciseisavos (1/32 de finale)
    // - Top 2 National + all Ligue 2 exempt from Ronda Preliminar (enter in Primera Ronda)
    // - Ronda Preliminar (W4): 16 remaining National (3º..18º) -> 8 matches -> 8 winners
    // - Primera Ronda (W6): 18 Ligue 2 + 2 Top National + 8 winners = 28 -> 14 matches -> 14 winners
    // - Dieciseisavos (W12): All 18 Ligue 1 + 14 winners = 32 -> 16 matches
    const nationalExemptToR1 = Math.max(0, div1.length + div2.length + div3.length - 48 - 4); // 2 for 54 teams
    // Ensure (div3.length - nationalExemptToR1) is even for RondaPreliminar
    const rawPrelimDiv3Count = div3.length - nationalExemptToR1;
    const adjustedExemptDiv3 = rawPrelimDiv3Count % 2 === 0 ? nationalExemptToR1 : Math.max(0, nationalExemptToR1 - 1);
    const prelimDiv3 = div3.slice(adjustedExemptDiv3);
    const exemptDiv3ToR1 = div3.slice(0, adjustedExemptDiv3);

    byeTeamIds = div1.map((t) => t.id);
    rondaPreliminarAdvanceIds = [...div2.map((t) => t.id), ...exemptDiv3ToR1.map((t) => t.id)];
    rondaPreliminarByeIds = [...div1.map((t) => t.id), ...rondaPreliminarAdvanceIds];
    rondaPreliminarMatches = buildCrossDivisionMatches(prelimDiv3, seedRankByTeamId, 'RP');
    initialPhase = 'RondaPreliminar';
  } else {
    // Standard 6-round domestic cups with authentic bombo / division protection:
    // - NC1 (Copa del Rey, 60 clubs): Top 4 Supercopa exempt, 56 clubs -> 28 matches
    // - NC4 (DFB-Pokal, 54 clubs), NC5 (KNVB, 54 clubs), NC7/NC8 (54 clubs): Top 10 Div1 exempt, 44 clubs -> 22 matches
    const expectedByes = Math.max(0, Math.min(div1.length, 64 - allTeams.length));
    byeTeamIds = div1.slice(0, expectedByes).map((t) => t.id);
    const byeSet = new Set<number>(byeTeamIds);
    const prelimPool = allTeams.filter((t) => !byeSet.has(t.id));

    if (prelimPool.length === 0 && allTeams.length === 32) {
      initialPhase = 'Dieciseisavos';
      baseSlots.Dieciseisavos = buildSeededBracketMatches(
        allTeams.map((t) => t.id),
        allTeams,
        seedRankByTeamId,
        'D',
        { underdogHost: true }
      );
    } else {
      prelimMatches = buildCrossDivisionMatches(prelimPool, seedRankByTeamId, 'PR');
      initialPhase = 'PrimeraRonda';
    }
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
      seedRankByTeamId,
      rondaPreliminarByeIds,
      rondaPreliminarAdvanceIds,
      byeTeamIds,
      octavosByeTeamIds,
      ...(cfg.hasPrelimRound ? { RondaPreliminar: rondaPreliminarMatches } : {}),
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

/**
 * Shared single-source progression engine for advancing a National Cup from one completed round
 * into the next, preserving cross-division protection, seeded bracket separation, underdog hosting,
 * and Coppa Italia's Top-8 Serie A Octavos entry.
 */
export const advanceNationalCupPhaseMatches = ({
  cup,
  phase,
  winners
}: {
  cup: any;
  phase: string;
  winners: Array<number | string | null | undefined>;
}): { nextPhase: NationalCupPhase; nextMatches: any[]; showWinner: boolean } => {
  const teams: any[] = Array.isArray(cup?.teams) ? cup.teams : [];
  const bracket = cup?.bracket || {};
  const seedRankByTeamId: Record<number, number> = bracket.seedRankByTeamId || {};
  const teamById = new Map<number, any>(teams.map((t: any) => [t.id, t]));
  const cleanWinners: number[] = winners
    .filter((id) => id !== null && id !== undefined)
    .map((id) => (typeof id === 'number' ? id : Number(id)))
    .filter((id): id is number => Number.isFinite(id));

  if (phase === 'RondaPreliminar') {
    const advanceIds: number[] = Array.isArray(bracket.rondaPreliminarAdvanceIds)
      ? bracket.rondaPreliminarAdvanceIds
      : [];
    const pool = [...advanceIds, ...cleanWinners]
      .map((id) => teamById.get(id))
      .filter(Boolean);
    return {
      nextPhase: 'PrimeraRonda',
      nextMatches: buildCrossDivisionMatches(pool, seedRankByTeamId, 'PR'),
      showWinner: false
    };
  }

  if (phase === 'PrimeraRonda') {
    const byes: number[] = Array.isArray(bracket.byeTeamIds) ? bracket.byeTeamIds : [];
    const qualified = [...byes, ...cleanWinners];
    return {
      nextPhase: 'Dieciseisavos',
      nextMatches: buildSeededBracketMatches(qualified, teams, seedRankByTeamId, 'D', {
        underdogHost: true
      }),
      showWinner: false
    };
  }

  if (phase === 'Dieciseisavos') {
    const octavosByes: number[] = Array.isArray(bracket.octavosByeTeamIds)
      ? bracket.octavosByeTeamIds
      : [];

    if (octavosByes.length === 8 && cleanWinners.length === 8) {
      // Coppa Italia authentic Octavos:
      // Top 8 Serie A (#1..#8) enter as HOME teams in seeded tennis-bracket slots (#1/#8, #4/#5, #2/#7, #3/#6)
      // against the 8 Dieciseisavos winners (#1 gets lowest surviving seed, #8 gets highest surviving seed).
      const topSeeds = octavosByes
        .map((id) => teamById.get(id))
        .filter(Boolean)
        .sort((a, b) => getTeamSeedKey(a, seedRankByTeamId) - getTeamSeedKey(b, seedRankByTeamId));
      const survivors = cleanWinners
        .map((id) => teamById.get(id))
        .filter(Boolean)
        .sort((a, b) => {
          const divDiff = Number(a.originDiv || 1) - Number(b.originDiv || 1);
          if (divDiff !== 0) return divDiff;
          return getTeamSeedKey(a, seedRankByTeamId) - getTeamSeedKey(b, seedRankByTeamId);
        });

      const order8 = buildSeedOrder(8);
      const octavosMatches = order8.map((seedIdx, matchIdx) => {
        const homeSeed = topSeeds[seedIdx];
        const awaySurvivor = survivors[7 - seedIdx];
        return makeMatch(`O${matchIdx + 1}`, homeSeed?.id ?? null, awaySurvivor?.id ?? null);
      });
      return {
        nextPhase: 'Octavos',
        nextMatches: octavosMatches,
        showWinner: false
      };
    }

    const octavosMatches = Array.from({ length: Math.floor(cleanWinners.length / 2) }, (_, i) => {
      const tA = teamById.get(cleanWinners[i * 2]);
      const tB = teamById.get(cleanWinners[i * 2 + 1]);
      if (!tA || !tB) return makeMatch(`O${i + 1}`, cleanWinners[i * 2] ?? null, cleanWinners[i * 2 + 1] ?? null);
      const [home, away] = orderCupPairUnderdogHost(tA, tB);
      return makeMatch(`O${i + 1}`, home.id, away.id);
    });
    return {
      nextPhase: 'Octavos',
      nextMatches: octavosMatches,
      showWinner: false
    };
  }

  if (phase === 'Octavos') {
    const cuartosMatches = Array.from({ length: Math.floor(cleanWinners.length / 2) }, (_, i) => {
      const tA = teamById.get(cleanWinners[i * 2]);
      const tB = teamById.get(cleanWinners[i * 2 + 1]);
      if (!tA || !tB) return makeMatch(`C${i + 1}`, cleanWinners[i * 2] ?? null, cleanWinners[i * 2 + 1] ?? null);
      const [home, away] = orderCupPairUnderdogHost(tA, tB);
      return makeMatch(`C${i + 1}`, home.id, away.id);
    });
    return {
      nextPhase: 'Cuartos',
      nextMatches: cuartosMatches,
      showWinner: false
    };
  }

  if (phase === 'Cuartos') {
    const semisMatches = Array.from({ length: Math.floor(cleanWinners.length / 2) }, (_, i) => {
      const tA = teamById.get(cleanWinners[i * 2]);
      const tB = teamById.get(cleanWinners[i * 2 + 1]);
      if (!tA || !tB) return makeMatch(`S${i + 1}`, cleanWinners[i * 2] ?? null, cleanWinners[i * 2 + 1] ?? null);
      const [home, away] = orderCupPairUnderdogHost(tA, tB);
      return makeMatch(`S${i + 1}`, home.id, away.id);
    });
    return {
      nextPhase: 'Semis',
      nextMatches: semisMatches,
      showWinner: false
    };
  }

  if (phase === 'Semis') {
    return {
      nextPhase: 'Final',
      nextMatches: [makeMatch('F1', cleanWinners[0] ?? null, cleanWinners[1] ?? null)],
      showWinner: false
    };
  }

  return {
    nextPhase: 'Terminado',
    nextMatches: [],
    showWinner: true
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
  exemptUntilPhase: NationalCupPhase | null;
  alive: boolean;
  eliminated: boolean;
  eliminatedPhase: string | null;
  eliminatedPhaseKey?: NationalCupPhase | null;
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
      exemptUntilPhase: null,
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
    let elimPhaseKey: NationalCupPhase | null = isRunnerUp ? 'Final' : null;
    if (!isChamp && !elimPhase) {
      for (const p of ['Semis', 'Cuartos', 'Octavos', 'Dieciseisavos', 'PrimeraRonda', 'RondaPreliminar'] as const) {
        const list = Array.isArray(cup.bracket?.[p]) ? cup.bracket[p] : [];
        if (list.some((m: any) => m && (m.hId === myTeam.id || m.aId === myTeam.id))) {
          elimPhase = ncPhaseLabel(p);
          elimPhaseKey = p;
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
      exemptUntilPhase: null,
      alive: false,
      eliminated: !isChamp,
      eliminatedPhase: elimPhase,
      eliminatedPhaseKey: elimPhaseKey,
      roundMatch: null,
      isHome: true,
      rivalTeam: null,
      rivalName: null
    };
  }

  const prelimByeIds: number[] = Array.isArray(cup.bracket?.rondaPreliminarByeIds)
    ? cup.bracket.rondaPreliminarByeIds
    : [];
  const byeIds: number[] = Array.isArray(cup.bracket?.byeTeamIds)
    ? cup.bracket.byeTeamIds
    : [];
  const octavosByeIds: number[] = Array.isArray(cup.bracket?.octavosByeTeamIds)
    ? cup.bracket.octavosByeTeamIds
    : [];

  let exemptUntilPhase: NationalCupPhase | null = null;
  if (phase === 'RondaPreliminar') {
    if (octavosByeIds.includes(myTeam.id)) exemptUntilPhase = 'Octavos';
    else if (byeIds.includes(myTeam.id)) exemptUntilPhase = 'Dieciseisavos';
    else if (prelimByeIds.includes(myTeam.id)) exemptUntilPhase = 'PrimeraRonda';
  } else if (phase === 'PrimeraRonda') {
    if (octavosByeIds.includes(myTeam.id)) exemptUntilPhase = 'Octavos';
    else if (byeIds.includes(myTeam.id)) exemptUntilPhase = 'Dieciseisavos';
  } else if (phase === 'Dieciseisavos') {
    if (octavosByeIds.includes(myTeam.id)) exemptUntilPhase = 'Octavos';
  }

  if (exemptUntilPhase) {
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
      exemptUntilPhase,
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
      exemptUntilPhase: null,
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
  let elimPhaseKey: NationalCupPhase | null = null;
  for (const p of ['Semis', 'Cuartos', 'Octavos', 'Dieciseisavos', 'PrimeraRonda', 'RondaPreliminar'] as const) {
    const list = Array.isArray(cup.bracket?.[p]) ? cup.bracket[p] : [];
    if (list.some((m: any) => m && (m.hId === myTeam.id || m.aId === myTeam.id))) {
      elimPhase = ncPhaseLabel(p);
      elimPhaseKey = p;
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
    exemptUntilPhase: null,
    alive: false,
    eliminated: true,
    eliminatedPhase: elimPhase,
    eliminatedPhaseKey: elimPhaseKey,
    roundMatch: null,
    isHome: true,
    rivalTeam: null,
    rivalName: null
  };
};
