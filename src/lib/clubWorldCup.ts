// FIFA Club World Cup (Mundial de Clubes) — Authentic 32-Club Format (Groups A–H)
// Cycle: Played NOW and then every 4 seasons (editionSeason, editionSeason + 4, ...).
// Official Quotas (32):
//   UEFA 12 + CONMEBOL 6 + CONCACAF 4 + Anfitrión 1 (CONCACAF) + AFC 4 + CAF 4 + OFC 1 = 32
// Format:
//   - Group Stage: 8 groups (A–H) of 4 clubs, single round-robin (3 matchdays, 48 matches). Top 2 advance.
//   - Knockouts (Single leg, penalties on draw, NO 3rd-place playoff):
//     Octavos (8) -> Cuartos (4) -> Semis (2) -> Gran Final (1).
// CRITICAL BALANCE RULE:
//   - Winning a confederation cup ONLY grants qualification (NO attribute bonus).
//   - UEFA clubs play with their full authentic stats.
//   - ALL non-UEFA clubs play with strictly nerfed `clubWorldCup` stats via
//     `resolveContextualStats(team, 'clubWorldCup')`.
// Persisted in IndexedDB / localStorage under `${APP_ID}_club_world_cup`.

import { APP_ID, sortStandings } from './leagueEngine';
import { simMatchGoals, simPenaltyShootout } from './career';
import { idbGet, persistJsonHybrid } from './idbStorage';
import {
  resolveContextualStats,
  type ConfederationId,
  type RestOfWorldState,
  type RoWTeam
} from './restOfWorld';
import { PRESETS } from './presets';

export const CLUB_WORLD_CUP_STORAGE_KEY = `${APP_ID}_club_world_cup`;
export const CWC_VERSION = 2;
export const CWC_CYCLE_SEASONS = 4;
export const CWC_GROUP_IDS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export type CWCConfederation = 'UEFA' | ConfederationId;

export const CWC_QUOTAS: Record<CWCConfederation, number> = {
  UEFA: 12,
  CONMEBOL: 6,
  CONCACAF: 5, // 4 cup slots + 1 Host slot ('Anfitrión Mundial')
  AFC: 4,
  CAF: 4,
  OFC: 1
};

export interface CWCTeam {
  id: string;
  name: string;
  confed: CWCConfederation;
  league: string;
  country: string;
  color1: string;
  color2: string;
  isHost?: boolean;
  // Domestic base attributes (before Mundial de Clubes nerf)
  baseAtt: number;
  baseOpp: number;
  baseDef: number;
  // Active Mundial de Clubes attributes (UEFA unchanged, non-UEFA nerfed!)
  att: number;
  opp: number;
  def: number;
  nerfDelta: number;
  qualificationTag: string;
  // Group stage stats
  groupId: string;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface CWCMatch {
  id: string;
  round: number;
  groupId: string;
  homeId: string;
  awayId: string;
  sh: number | null;
  sa: number | null;
}

export interface CWCGroup {
  id: string; // 'A'..'H'
  teamIds: string[];
  matches: CWCMatch[];
}

export interface CWCTie {
  id: string;
  label: string;
  hId: string | null;
  aId: string | null;
  sh: number | null;
  sa: number | null;
  penH: number | null;
  penA: number | null;
  winnerId: string | null;
}

export type CWCPhase = 'groups' | 'Octavos' | 'Cuartos' | 'Semis' | 'Final' | 'Terminado';

export interface CWCArchiveEntry {
  season: number;
  champion: string;
  championConfed: CWCConfederation;
  runnerUp: string;
  runnerUpConfed: CWCConfederation;
}

export interface ClubWorldCupState {
  version: number;
  season: number; // Edition season (e.g. 1, 5, 9...)
  editionSeason: number;
  nextEditionSeason: number;
  phase: CWCPhase;
  groupMatchday: number; // 0..3
  teams: CWCTeam[];
  groups: CWCGroup[];
  bracket: {
    Octavos: CWCTie[];
    Cuartos: CWCTie[];
    Semis: CWCTie[];
    Final: CWCTie[];
  } | null;
  championId: string | null;
  runnerUpId: string | null;
  palmares: CWCArchiveEntry[];
  builtFromRoWSeason: number;
}

export interface CWCCycleStatus {
  isEditionSeason: boolean;
  isDueForNewEdition: boolean;
  isOffCycle: boolean;
  editionSeason: number;
  nextEditionSeason: number;
  seasonsRemaining: number;
}

export function getCWCCycleStatus(state: ClubWorldCupState, currentSeason: number): CWCCycleStatus {
  const safeCurrent = Math.max(1, Number(currentSeason) || 1);
  const editionSeason = Math.max(1, Number(state.editionSeason || state.season) || 1);
  const nextEditionSeason = Math.max(editionSeason + CWC_CYCLE_SEASONS, Number(state.nextEditionSeason) || (editionSeason + CWC_CYCLE_SEASONS));
  const isDueForNewEdition = state.phase === 'Terminado' && safeCurrent >= nextEditionSeason;
  const isEditionSeason = safeCurrent === editionSeason || state.phase !== 'Terminado';
  const isOffCycle = state.phase === 'Terminado' && safeCurrent > editionSeason && safeCurrent < nextEditionSeason;
  const seasonsRemaining = Math.max(0, nextEditionSeason - safeCurrent);

  return {
    isEditionSeason,
    isDueForNewEdition,
    isOffCycle,
    editionSeason,
    nextEditionSeason,
    seasonsRemaining
  };
}

function makeCWCTeam(params: {
  id: string;
  name: string;
  confed: CWCConfederation;
  league: string;
  country: string;
  color1: string;
  color2: string;
  att: number;
  opp: number;
  def: number;
  qualificationTag: string;
  isHost?: boolean;
}): CWCTeam {
  const resolved = resolveContextualStats(
    { att: params.att, opp: params.opp, def: params.def, confed: params.confed, league: params.league },
    'clubWorldCup'
  );
  return {
    id: params.id,
    name: params.name,
    confed: params.confed,
    league: params.league,
    country: params.country,
    color1: params.color1,
    color2: params.color2,
    isHost: Boolean(params.isHost),
    baseAtt: resolved.baseAtt,
    baseOpp: resolved.baseOpp,
    baseDef: resolved.baseDef,
    att: resolved.att,
    opp: resolved.opp,
    def: resolved.def,
    nerfDelta: resolved.nerfDelta,
    qualificationTag: params.qualificationTag,
    groupId: 'A',
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0
  };
}

function extractUefaClubs(europeanComps: any): CWCTeam[] {
  const chosen: CWCTeam[] = [];
  const usedNames = new Set<string>();

  const pushClub = (t: any, leagueCode: string, tag: string) => {
    if (!t || !t.name || usedNames.has(t.name) || chosen.length >= CWC_QUOTAS.UEFA) return;
    usedNames.add(t.name);
    chosen.push(
      makeCWCTeam({
        id: `UEFA_${chosen.length + 1}`,
        name: t.name,
        confed: 'UEFA',
        league: leagueCode,
        country: leagueCode,
        color1: t.color1 || '#003399',
        color2: t.color2 || '#ffffff',
        att: Number(t.att) || 4,
        opp: Number(t.opp) || 4,
        def: Number(t.def) || 3,
        qualificationTag: tag
      })
    );
  };

  if (europeanComps && typeof europeanComps === 'object') {
    const c1 = europeanComps.C1;
    if (c1 && Array.isArray(c1.teams) && c1.teams.length > 0) {
      const champName = c1.winner?.name || c1.champion || null;
      if (champName) {
        const champTeam = c1.teams.find((t: any) => t.name === champName);
        if (champTeam) pushClub(champTeam, champTeam.league || 'UCL', 'Campeón UCL');
      }
      const ranked = sortStandings(c1.teams);
      for (const t of ranked) {
        pushClub(t, t.league || 'UCL', 'Ranking UEFA (UCL)');
        if (chosen.length >= CWC_QUOTAS.UEFA) break;
      }
    }

    // Europa League / Conference League winners if any UEFA slots remain
    for (const [cid, label] of [['C3', 'Campeón UEL'], ['C4', 'Campeón UECL']] as const) {
      if (chosen.length >= CWC_QUOTAS.UEFA) break;
      const cup = europeanComps[cid];
      if (!cup || !Array.isArray(cup.teams)) continue;
      const champName = cup.winner?.name || cup.champion || null;
      if (champName) {
        const ct = cup.teams.find((t: any) => t.name === champName);
        if (ct) pushClub(ct, ct.league || cid, label);
      }
    }

    // Top domestic league leaders L1..L6 if still short
    for (const lid of ['L1', 'L2', 'L3', 'L4', 'L5', 'L6']) {
      if (chosen.length >= CWC_QUOTAS.UEFA) break;
      const lg = europeanComps[lid];
      if (!lg || !Array.isArray(lg.teams) || lg.teams.length === 0) continue;
      const ranked = sortStandings(lg.teams);
      for (const t of ranked.slice(0, 3)) {
        pushClub(t, t.league || lid, `Ranking ${lg.shortName || lg.name || lid}`);
        if (chosen.length >= CWC_QUOTAS.UEFA) break;
      }
    }
  }

  // Safe fallback from PRESETS so 12 unique UEFA clubs are always guaranteed
  if (chosen.length < CWC_QUOTAS.UEFA) {
    const fallbackSeeds = [
      ...(PRESETS.ES || []).slice(0, 3),
      ...(PRESETS.EN || []).slice(0, 3),
      ...(PRESETS.DE || []).slice(0, 2),
      ...(PRESETS.IT || []).slice(0, 2),
      ...(PRESETS.FR || []).slice(0, 2),
      ...(PRESETS.NL || []).slice(0, 2)
    ];
    for (const seed of fallbackSeeds) {
      pushClub(seed, seed.league || 'EU', 'Cabeza UEFA (4T)');
      if (chosen.length >= CWC_QUOTAS.UEFA) break;
    }
  }

  return chosen;
}

function extractConfedClubs(
  rowState: RestOfWorldState,
  confedId: ConfederationId,
  quota: number,
  cupLabel: string,
  includeHostSlot = false
): CWCTeam[] {
  const confed = rowState.confederations[confedId];
  if (!confed) return [];
  const cup = confed.cup;
  const chosen: CWCTeam[] = [];
  const usedNames = new Set<string>();

  const pushTeam = (t: RoWTeam | undefined, tag: string, isHost = false) => {
    if (!t || usedNames.has(t.name) || chosen.length >= quota) return;
    usedNames.add(t.name);
    chosen.push(
      makeCWCTeam({
        id: `${confedId}_${t.id}`,
        name: t.name,
        confed: confedId,
        league: t.league,
        country: t.country,
        color1: t.color1,
        color2: t.color2,
        att: t.att,
        opp: t.opp,
        def: t.def,
        qualificationTag: tag,
        isHost
      })
    );
  };

  if (cup.champion) {
    pushTeam(cup.teams.find((t) => t.name === cup.champion), `Campeón ${cupLabel}`);
  }
  if (quota > 1 && cup.runnerUp) {
    pushTeam(cup.teams.find((t) => t.name === cup.runnerUp), `Finalista ${cupLabel}`);
  }

  const cupSlotsBeforeHost = includeHostSlot ? Math.max(1, quota - 1) : quota;
  const rankedCup = sortStandings(cup.teams);
  for (const t of rankedCup) {
    if (chosen.length >= cupSlotsBeforeHost) break;
    pushTeam(t, `Ranking ${cupLabel}`);
  }

  if (chosen.length < cupSlotsBeforeHost) {
    const allTeams = confed.leagueOrder
      .flatMap((code) => confed.leagues[code]?.teams || [])
      .sort((a, b) => (b.pts - a.pts) || (b.att + b.opp + b.def) - (a.att + a.opp + a.def));
    for (const t of allTeams) {
      if (chosen.length >= cupSlotsBeforeHost) break;
      pushTeam(t, `Ranking ${confedId}`);
    }
  }

  // Dedicated Host slot (1 club from US/MX/best remaining CONCACAF league)
  if (includeHostSlot && chosen.length < quota) {
    const hostCandidates = [
      ...(confed.leagues.US?.teams || []),
      ...(confed.leagues.MX?.teams || []),
      ...confed.leagueOrder.flatMap((code) => confed.leagues[code]?.teams || [])
    ].sort((a, b) => (b.pts - a.pts) || (b.att + b.opp + b.def) - (a.att + a.opp + a.def));

    const hostPick = hostCandidates.find((t) => !usedNames.has(t.name));
    if (hostPick) pushTeam(hostPick, 'Anfitrión Mundial', true);
  }

  return chosen;
}

function buildGroupMatches(groupId: string, ids: string[]): CWCMatch[] {
  const [a, b, c, d] = ids;
  return [
    { id: `${groupId}_R1_1`, round: 1, groupId, homeId: a, awayId: d, sh: null, sa: null },
    { id: `${groupId}_R1_2`, round: 1, groupId, homeId: b, awayId: c, sh: null, sa: null },
    { id: `${groupId}_R2_1`, round: 2, groupId, homeId: a, awayId: c, sh: null, sa: null },
    { id: `${groupId}_R2_2`, round: 2, groupId, homeId: d, awayId: b, sh: null, sa: null },
    { id: `${groupId}_R3_1`, round: 3, groupId, homeId: a, awayId: b, sh: null, sa: null },
    { id: `${groupId}_R3_2`, round: 3, groupId, homeId: c, awayId: d, sh: null, sa: null }
  ];
}

export function buildClubWorldCupState(params: {
  rowState: RestOfWorldState;
  europeanComps?: any;
  season?: number;
  palmares?: CWCArchiveEntry[];
  randomize?: boolean;
}): ClubWorldCupState {
  const { rowState, europeanComps, season = 1, palmares = [], randomize = true } = params;
  const safeSeason = Math.max(1, Number(season) || 1);

  const uefa = extractUefaClubs(europeanComps);
  const conmebol = extractConfedClubs(rowState, 'CONMEBOL', CWC_QUOTAS.CONMEBOL, 'Libertadores');
  const concacaf = extractConfedClubs(rowState, 'CONCACAF', CWC_QUOTAS.CONCACAF, 'Concachampions', true);
  const afc = extractConfedClubs(rowState, 'AFC', CWC_QUOTAS.AFC, 'AFC CL');
  const caf = extractConfedClubs(rowState, 'CAF', CWC_QUOTAS.CAF, 'CAF CL');
  const ofc = extractConfedClubs(rowState, 'OFC', CWC_QUOTAS.OFC, 'OFC CL');

  const shuffle = <T,>(arr: T[]) => (randomize ? [...arr].sort(() => Math.random() - 0.5) : [...arr]);

  // Authentic 4 seeded pots of 8 teams each (total = 32 clubs across Groups A–H)
  const pot1 = shuffle([...uefa.slice(0, 4), ...conmebol.slice(0, 4)]);
  const pot2 = shuffle([...uefa.slice(4, 12)]);
  const pot3 = shuffle([...conmebol.slice(4, 6), ...concacaf.slice(0, 2), ...afc.slice(0, 2), ...caf.slice(0, 2)]);
  const pot4 = shuffle([...concacaf.slice(2, 5), ...afc.slice(2, 4), ...caf.slice(2, 4), ...ofc.slice(0, 1)]);

  const allTeams: CWCTeam[] = [];
  const groups: CWCGroup[] = CWC_GROUP_IDS.map((gid, i) => {
    const members = [pot1[i], pot2[i], pot3[i], pot4[i]].filter(Boolean).map((t) => ({
      ...t,
      groupId: gid
    }));
    allTeams.push(...members);
    return {
      id: gid,
      teamIds: members.map((t) => t.id),
      matches: buildGroupMatches(gid, members.map((t) => t.id))
    };
  });

  return {
    version: CWC_VERSION,
    season: safeSeason,
    editionSeason: safeSeason,
    nextEditionSeason: safeSeason + CWC_CYCLE_SEASONS,
    phase: 'groups',
    groupMatchday: 0,
    teams: allTeams,
    groups,
    bracket: null,
    championId: null,
    runnerUpId: null,
    palmares,
    builtFromRoWSeason: safeSeason
  };
}

function applyMatchToTeams(teams: CWCTeam[], homeId: string, awayId: string, sh: number, sa: number): void {
  const h = teams.find((t) => t.id === homeId);
  const a = teams.find((t) => t.id === awayId);
  if (!h || !a) return;
  h.p += 1; a.p += 1;
  h.gf += sh; h.ga += sa;
  a.gf += sa; a.ga += sh;
  if (sh > sa) { h.w += 1; h.pts += 3; a.l += 1; }
  else if (sh < sa) { a.w += 1; a.pts += 3; h.l += 1; }
  else { h.d += 1; a.d += 1; h.pts += 1; a.pts += 1; }
}

function resolveCWCTie(
  tie: CWCTie,
  teamMap: Map<string, CWCTeam>,
  overrideResult?: { sh: number; sa: number; penH?: number | null; penA?: number | null }
): CWCTie {
  if (!tie.hId || !tie.aId) return tie;
  const h = teamMap.get(tie.hId);
  const a = teamMap.get(tie.aId);
  if (!h || !a) return tie;

  const { sh, sa } = overrideResult ?? simMatchGoals(h.opp, h.att, a.def, a.opp, a.att, h.def);
  let penH: number | null = overrideResult?.penH ?? null;
  let penA: number | null = overrideResult?.penA ?? null;
  let winnerId = sh > sa ? h.id : sa > sh ? a.id : null;

  if (!winnerId) {
    if (penH == null || penA == null) {
      const pens = simPenaltyShootout(h.att, a.def, a.att, h.def);
      penH = pens.scoreH;
      penA = pens.scoreA;
    }
    winnerId = penH >= penA ? h.id : a.id;
  }

  return { ...tie, sh, sa, penH, penA, winnerId };
}

export function getCWCGroupStandings(state: ClubWorldCupState, groupId: string): CWCTeam[] {
  const members = state.teams.filter((t) => t.groupId === groupId);
  return sortStandings(members);
}

function buildKnockoutFromGroups(state: ClubWorldCupState): ClubWorldCupState['bracket'] {
  const standings = Object.fromEntries(
    CWC_GROUP_IDS.map((gid) => [gid, getCWCGroupStandings(state, gid)])
  ) as Record<string, CWCTeam[]>;

  const emptyTie = (id: string, label: string, hId: string | null = null, aId: string | null = null): CWCTie => ({
    id,
    label,
    hId,
    aId,
    sh: null,
    sa: null,
    penH: null,
    penA: null,
    winnerId: null
  });

  // Authentic FIFA Club World Cup 2025 Round of 16 bracket crossovers
  return {
    Octavos: [
      emptyTie('O1', 'Octavos 1 (1ºA vs 2ºB)', standings.A[0]?.id ?? null, standings.B[1]?.id ?? null),
      emptyTie('O2', 'Octavos 2 (1ºC vs 2ºD)', standings.C[0]?.id ?? null, standings.D[1]?.id ?? null),
      emptyTie('O3', 'Octavos 3 (1ºE vs 2ºF)', standings.E[0]?.id ?? null, standings.F[1]?.id ?? null),
      emptyTie('O4', 'Octavos 4 (1ºG vs 2ºH)', standings.G[0]?.id ?? null, standings.H[1]?.id ?? null),
      emptyTie('O5', 'Octavos 5 (1ºB vs 2ºA)', standings.B[0]?.id ?? null, standings.A[1]?.id ?? null),
      emptyTie('O6', 'Octavos 6 (1ºD vs 2ºC)', standings.D[0]?.id ?? null, standings.C[1]?.id ?? null),
      emptyTie('O7', 'Octavos 7 (1ºF vs 2ºE)', standings.F[0]?.id ?? null, standings.E[1]?.id ?? null),
      emptyTie('O8', 'Octavos 8 (1ºH vs 2ºG)', standings.H[0]?.id ?? null, standings.G[1]?.id ?? null)
    ],
    Cuartos: [
      emptyTie('QF1', 'Cuartos 1 (G.O1 vs G.O2)'),
      emptyTie('QF2', 'Cuartos 2 (G.O3 vs G.O4)'),
      emptyTie('QF3', 'Cuartos 3 (G.O5 vs G.O6)'),
      emptyTie('QF4', 'Cuartos 4 (G.O7 vs G.O8)')
    ],
    Semis: [
      emptyTie('SF1', 'Semifinal 1 (G.C1 vs G.C2)'),
      emptyTie('SF2', 'Semifinal 2 (G.C3 vs G.C4)')
    ],
    Final: [
      emptyTie('F1', 'Gran Final')
    ]
  };
}

export function simulateClubWorldCupRound(state: ClubWorldCupState): ClubWorldCupState {
  if (state.phase === 'Terminado') return state;

  if (state.phase === 'groups') {
    const nextRound = state.groupMatchday + 1;
    const teams = state.teams.map((t) => ({ ...t }));
    const groups = state.groups.map((g) => ({
      ...g,
      matches: g.matches.map((m) => {
        if (m.round !== nextRound || m.sh != null) return m;
        const h = teams.find((t) => t.id === m.homeId);
        const a = teams.find((t) => t.id === m.awayId);
        if (!h || !a) return m;
        const { sh, sa } = simMatchGoals(h.opp, h.att, a.def, a.opp, a.att, h.def);
        applyMatchToTeams(teams, h.id, a.id, sh, sa);
        return { ...m, sh, sa };
      })
    }));

    const nextState: ClubWorldCupState = {
      ...state,
      teams,
      groups,
      groupMatchday: nextRound
    };

    if (nextRound >= 3) {
      return {
        ...nextState,
        phase: 'Octavos',
        bracket: buildKnockoutFromGroups(nextState)
      };
    }
    return nextState;
  }

  if (!state.bracket) return state;
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  if (state.phase === 'Octavos') {
    const resolved = state.bracket.Octavos.map((t) => resolveCWCTie(t, teamMap));
    return {
      ...state,
      phase: 'Cuartos',
      bracket: {
        ...state.bracket,
        Octavos: resolved,
        Cuartos: [
          { ...state.bracket.Cuartos[0], hId: resolved[0]?.winnerId ?? null, aId: resolved[1]?.winnerId ?? null },
          { ...state.bracket.Cuartos[1], hId: resolved[2]?.winnerId ?? null, aId: resolved[3]?.winnerId ?? null },
          { ...state.bracket.Cuartos[2], hId: resolved[4]?.winnerId ?? null, aId: resolved[5]?.winnerId ?? null },
          { ...state.bracket.Cuartos[3], hId: resolved[6]?.winnerId ?? null, aId: resolved[7]?.winnerId ?? null }
        ]
      }
    };
  }

  if (state.phase === 'Cuartos') {
    const resolved = state.bracket.Cuartos.map((t) => resolveCWCTie(t, teamMap));
    return {
      ...state,
      phase: 'Semis',
      bracket: {
        ...state.bracket,
        Cuartos: resolved,
        Semis: [
          { ...state.bracket.Semis[0], hId: resolved[0]?.winnerId ?? null, aId: resolved[1]?.winnerId ?? null },
          { ...state.bracket.Semis[1], hId: resolved[2]?.winnerId ?? null, aId: resolved[3]?.winnerId ?? null }
        ]
      }
    };
  }

  if (state.phase === 'Semis') {
    const resolved = state.bracket.Semis.map((t) => resolveCWCTie(t, teamMap));
    return {
      ...state,
      phase: 'Final',
      bracket: {
        ...state.bracket,
        Semis: resolved,
        Final: [
          { ...state.bracket.Final[0], hId: resolved[0]?.winnerId ?? null, aId: resolved[1]?.winnerId ?? null }
        ]
      }
    };
  }

  if (state.phase === 'Final') {
    const resolvedFinal = state.bracket.Final.map((t) => resolveCWCTie(t, teamMap));
    const f = resolvedFinal[0];
    const championId = f?.winnerId ?? null;
    const runnerUpId = championId ? (f.hId === championId ? f.aId : f.hId) : null;

    const champ = championId ? teamMap.get(championId) : null;
    const runner = runnerUpId ? teamMap.get(runnerUpId) : null;

    const nextPalmares =
      champ && runner
        ? [
            {
              season: state.editionSeason || state.season,
              champion: champ.name,
              championConfed: champ.confed,
              runnerUp: runner.name,
              runnerUpConfed: runner.confed
            },
            ...state.palmares.filter((p) => p.season !== (state.editionSeason || state.season))
          ]
        : state.palmares;

    return {
      ...state,
      phase: 'Terminado',
      bracket: {
        ...state.bracket,
        Final: resolvedFinal
      },
      championId,
      runnerUpId,
      palmares: nextPalmares
    };
  }

  return state;
}

export function simulateClubWorldCupToEnd(state: ClubWorldCupState): ClubWorldCupState {
  let next = state;
  let guard = 0;
  while (next.phase !== 'Terminado' && guard++ < 12) {
    next = simulateClubWorldCupRound(next);
  }
  return next;
}

function isValidV2State(parsed: any): parsed is ClubWorldCupState {
  return Boolean(
    parsed &&
      parsed.version === CWC_VERSION &&
      Array.isArray(parsed.teams) &&
      parsed.teams.length === 32 &&
      Array.isArray(parsed.groups) &&
      parsed.groups.length === 8
  );
}

function extractLegacyPalmares(parsed: any): CWCArchiveEntry[] {
  if (!parsed || !Array.isArray(parsed.palmares)) return [];
  return parsed.palmares
    .filter((p: any) => p && p.champion && p.runnerUp)
    .map((p: any) => ({
      season: Number(p.season) || 1,
      champion: String(p.champion),
      championConfed: p.championConfed || 'UEFA',
      runnerUp: String(p.runnerUp),
      runnerUpConfed: p.runnerUpConfed || 'UEFA'
    }));
}

export function saveClubWorldCupState(state: ClubWorldCupState): void {
  persistJsonHybrid(CLUB_WORLD_CUP_STORAGE_KEY, state, {
    mirrorToLocalStorage: true
  });
}

function ensureCycleState(
  parsed: any,
  rowState: RestOfWorldState,
  europeanComps: any,
  season: number
): ClubWorldCupState {
  const safeSeason = Math.max(1, Number(season) || 1);
  if (isValidV2State(parsed)) {
    const normalized: ClubWorldCupState = {
      ...parsed,
      editionSeason: Number(parsed.editionSeason || parsed.season) || safeSeason,
      nextEditionSeason:
        Number(parsed.nextEditionSeason) ||
        (Number(parsed.editionSeason || parsed.season) || safeSeason) + CWC_CYCLE_SEASONS
    };
    // Automatically launch the next 4-season edition once its season arrives
    if (normalized.phase === 'Terminado' && safeSeason >= normalized.nextEditionSeason) {
      const nextEdition = buildClubWorldCupState({
        rowState,
        europeanComps,
        season: safeSeason,
        palmares: normalized.palmares
      });
      saveClubWorldCupState(nextEdition);
      return nextEdition;
    }
    return normalized;
  }

  // First load OR migration from v1 (16 clubs) -> start 32-team edition NOW!
  const migrated = buildClubWorldCupState({
    rowState,
    europeanComps,
    season: safeSeason,
    palmares: extractLegacyPalmares(parsed)
  });
  saveClubWorldCupState(migrated);
  return migrated;
}

export function loadClubWorldCupStateSync(
  rowState: RestOfWorldState,
  europeanComps?: any,
  season = 1
): ClubWorldCupState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(CLUB_WORLD_CUP_STORAGE_KEY);
      if (raw) {
        return ensureCycleState(JSON.parse(raw), rowState, europeanComps, season);
      }
    }
  } catch {
    // fallback
  }
  return buildClubWorldCupState({ rowState, europeanComps, season });
}

export async function loadClubWorldCupStateAsync(
  rowState: RestOfWorldState,
  europeanComps?: any,
  season = 1
): Promise<ClubWorldCupState> {
  try {
    const raw = await idbGet<string>(CLUB_WORLD_CUP_STORAGE_KEY);
    if (raw) {
      return ensureCycleState(JSON.parse(raw), rowState, europeanComps, season);
    }
  } catch {
    // fallback
  }
  return loadClubWorldCupStateSync(rowState, europeanComps, season);
}
