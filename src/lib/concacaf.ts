// CONCACAF unmixed national/regional leagues (9 leagues, 106 clubs incl. Nicaragua)
// + 24-club Concachampions (real country quotas: MX 6 + US 6 + CR 2 + HN 2 + GT 2 + PA 2 + SV 1 + NI 1 + CB 2 = 24).
// Persisted in IndexedDB (with best-effort localStorage mirror) under `${APP_ID}_concacaf`.

import { APP_ID, generateLeagueSchedule, sortStandings } from './leagueEngine';
import {
  advanceSwissKnockoutAfterPlayoffs,
  generateSwissKnockoutBracket,
  generateSwissSchedule,
  type SwissFixture,
  type SwissPot,
  type SwissRules
} from './swissEngine';
import { simMatchGoals, simPenaltyShootout } from './career';
import { idbGet, persistJsonHybrid } from './idbStorage';

export type ConcacafLeagueCode = 'MX' | 'US' | 'CR' | 'HN' | 'GT' | 'PA' | 'SV' | 'NI' | 'CB';

export const CONCACAF_STORAGE_KEY = `${APP_ID}_concacaf`;

export interface ConcacafClubSeed {
  name: string;
  color1: string;
  color2: string;
  att: number;
  opp: number;
  def: number;
}

export interface ConcacafLeagueConfig {
  code: ConcacafLeagueCode;
  name: string;
  shortName: string;
  country: string;
  flagCode: string;
  concachampionsQuota: number;
  accent: string;
  teams: ConcacafClubSeed[];
}

export interface ConcacafTeam {
  id: number;
  name: string;
  league: ConcacafLeagueCode;
  country: string;
  originCountry: string;
  color1: string;
  color2: string;
  att: number;
  opp: number;
  def: number;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface ConcacafMatchResult {
  homeId: number;
  awayId: number;
  homeName: string;
  awayName: string;
  sh: number;
  sa: number;
}

export interface ConcacafRoundHistory {
  round: number;
  results: ConcacafMatchResult[];
}

export interface ConcacafLeagueState {
  code: ConcacafLeagueCode;
  name: string;
  shortName: string;
  country: string;
  flagCode: string;
  concachampionsQuota: number;
  accent: string;
  teams: ConcacafTeam[];
  schedule: SwissFixture[][];
  matchday: number;
  history: ConcacafRoundHistory[];
  champion: string | null;
}

export interface ConcacafTie {
  id: string;
  hId: number | null;
  aId: number | null;
  label?: string;
  sh: number | null;
  sa: number | null;
  sh2: number | null;
  sa2: number | null;
  penH: number | null;
  penA: number | null;
  winnerId?: number | null;
}

export type ConcachampionsPhase =
  | 'swiss'
  | 'Dieciseisavos'
  | 'Cuartos'
  | 'Semis'
  | 'Final'
  | 'Terminado';

export interface ConcachampionsState {
  name: string;
  format: 'swiss';
  swissRules: SwissRules;
  teams: ConcacafTeam[];
  pots: SwissPot[];
  swissSchedule: SwissFixture[][];
  matchday: number;
  history: ConcacafRoundHistory[];
  phase: ConcachampionsPhase;
  bracket: {
    Dieciseisavos: ConcacafTie[];
    Octavos: null;
    Cuartos: ConcacafTie[];
    Semis: ConcacafTie[];
    TercerPuesto: null;
    Final: ConcacafTie[];
    swissDirectPhase: 'Cuartos';
    swissTopSeedIds: Array<number | null>;
  } | null;
  champion: string | null;
  runnerUp: string | null;
  quotasUsed: Record<ConcacafLeagueCode, number>;
}

export interface ConcacafSeasonArchiveEntry {
  season: number;
  concachampionsWinner: string | null;
  concachampionsRunnerUp: string | null;
  leagueChampions: Partial<Record<ConcacafLeagueCode, string>>;
}

export interface ConcacafState {
  version: 1;
  season: number;
  leagues: Record<ConcacafLeagueCode, ConcacafLeagueState>;
  concachampions: ConcachampionsState;
  palmares: ConcacafSeasonArchiveEntry[];
}

export const CONCACAF_LEAGUE_ORDER: ConcacafLeagueCode[] = [
  'MX',
  'US',
  'CR',
  'HN',
  'GT',
  'PA',
  'SV',
  'NI',
  'CB'
];

export const CONCACAF_LEAGUE_CONFIGS: ConcacafLeagueConfig[] = [
  {
    code: 'MX',
    name: 'Liga MX',
    shortName: 'Liga MX',
    country: 'México',
    flagCode: 'MX',
    concachampionsQuota: 6,
    accent: '#10b981',
    teams: [
      { name: 'Club América', color1: '#ffff91', color2: '#001c58', att: 4, opp: 4, def: 3 },
      { name: 'Cruz Azul', color1: '#0000ff', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'CF Monterrey', color1: '#001c58', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Tigres UANL', color1: '#ffd011', color2: '#0000ff', att: 3, opp: 4, def: 3 },
      { name: 'CD Guadalajara', color1: '#ef0107', color2: '#104e8a', att: 3, opp: 3, def: 3 },
      { name: 'Deportivo Toluca', color1: '#ef0107', color2: '#ffffff', att: 3, opp: 4, def: 2 },
      { name: 'Pumas UNAM', color1: '#ffffff', color2: '#060040', att: 3, opp: 3, def: 2 },
      { name: 'CF Pachuca', color1: '#001c58', color2: '#02b0d0', att: 3, opp: 3, def: 3 },
      { name: 'Club León', color1: '#008000', color2: '#fff61b', att: 3, opp: 3, def: 2 },
      { name: 'Atlas FC', color1: '#ef0107', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Santos Laguna', color1: '#15926d', color2: '#00331b', att: 2, opp: 3, def: 2 },
      { name: 'Club Tijuana', color1: '#ef0107', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Club Necaxa', color1: '#ef0107', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Atlético San Luis', color1: '#ef0107', color2: '#dfa829', att: 2, opp: 3, def: 2 },
      { name: 'Club Puebla', color1: '#ffffff', color2: '#0032a8', att: 2, opp: 3, def: 2 },
      { name: 'FC Juárez', color1: '#89f442', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Querétaro FC', color1: '#212121', color2: '#02b0d0', att: 2, opp: 3, def: 2 },
      { name: 'Atlante FC', color1: '#022789', color2: '#c8102e', att: 2, opp: 3, def: 2 }
    ]
  },
  {
    code: 'US',
    name: 'Major League Soccer',
    shortName: 'MLS',
    country: 'Estados Unidos',
    flagCode: 'US',
    concachampionsQuota: 6,
    accent: '#38bdf8',
    teams: [
      { name: 'Inter Miami CF', color1: '#231f20', color2: '#f7b5cd', att: 4, opp: 4, def: 2 },
      { name: 'LAFC', color1: '#111827', color2: '#c7a36f', att: 3, opp: 4, def: 3 },
      { name: 'Columbus Crew', color1: '#fedd00', color2: '#111827', att: 3, opp: 4, def: 3 },
      { name: 'LA Galaxy', color1: '#00235d', color2: '#ffffff', att: 3, opp: 4, def: 2 },
      { name: 'Seattle Sounders', color1: '#2dc84d', color2: '#0033a0', att: 3, opp: 3, def: 3 },
      { name: 'FC Cincinnati', color1: '#003087', color2: '#fe5000', att: 3, opp: 3, def: 3 },
      { name: 'Philadelphia Union', color1: '#051f31', color2: '#e0d0a6', att: 3, opp: 3, def: 2 },
      { name: 'Atlanta United', color1: '#9d2235', color2: '#aa9767', att: 3, opp: 3, def: 2 },
      { name: 'New York City FC', color1: '#9fd2ff', color2: '#000229', att: 3, opp: 3, def: 2 },
      { name: 'New York Red Bulls', color1: '#ba0c2f', color2: '#ffc72c', att: 3, opp: 3, def: 2 },
      { name: 'Orlando City', color1: '#60269e', color2: '#f0d283', att: 3, opp: 3, def: 2 },
      { name: 'Houston Dynamo', color1: '#ff6b00', color2: '#101820', att: 2, opp: 3, def: 2 },
      { name: 'Real Salt Lake', color1: '#a32035', color2: '#daa900', att: 2, opp: 3, def: 2 },
      { name: 'Portland Timbers', color1: '#2c5234', color2: '#c99700', att: 2, opp: 3, def: 2 },
      { name: 'Vancouver Whitecaps', color1: '#ffffff', color2: '#12284c', att: 2, opp: 3, def: 2 },
      { name: 'Toronto FC', color1: '#aa182c', color2: '#a2a9ad', att: 2, opp: 3, def: 2 },
      { name: 'CF Montréal', color1: '#003da6', color2: '#c1c5c8', att: 2, opp: 3, def: 2 },
      { name: 'FC Dallas', color1: '#c6093b', color2: '#001f5b', att: 2, opp: 3, def: 2 }
    ]
  },
  {
    code: 'CR',
    name: 'Liga Promerica',
    shortName: 'Costa Rica',
    country: 'Costa Rica',
    flagCode: 'CR',
    concachampionsQuota: 2,
    accent: '#ef4444',
    teams: [
      { name: 'Deportivo Saprissa', color1: '#6f1d46', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'LD Alajuelense', color1: '#c8102e', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'CS Herediano', color1: '#facc15', color2: '#dc2626', att: 2, opp: 3, def: 2 },
      { name: 'CS Cartaginés', color1: '#0055a5', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'AD San Carlos', color1: '#c8102e', color2: '#0055a5', att: 2, opp: 2, def: 2 },
      { name: 'Puntarenas FC', color1: '#f97316', color2: '#111827', att: 2, opp: 2, def: 2 },
      { name: 'Sporting San José', color1: '#111827', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Pérez Zeledón', color1: '#0055a5', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Escorpiones Belén', color1: '#1e3a8a', color2: '#facc15', att: 1, opp: 2, def: 2 },
      { name: 'Inter de San Carlos', color1: '#0f766e', color2: '#facc15', att: 1, opp: 2, def: 1 }
    ]
  },
  {
    code: 'HN',
    name: 'Liga Nacional HN',
    shortName: 'Honduras',
    country: 'Honduras',
    flagCode: 'HN',
    concachampionsQuota: 2,
    accent: '#0ea5e9',
    teams: [
      { name: 'CD Olimpia', color1: '#ffffff', color2: '#003da5', att: 3, opp: 3, def: 2 },
      { name: 'FC Motagua', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Real España', color1: '#facc15', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'CD Marathón', color1: '#15803d', color2: '#ef4444', att: 2, opp: 3, def: 2 },
      { name: 'Olancho FC', color1: '#166534', color2: '#facc15', att: 2, opp: 2, def: 2 },
      { name: 'Lobos UPNFM', color1: '#f97316', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Génesis FC', color1: '#1264a3', color2: '#ffde21', att: 2, opp: 2, def: 1 },
      { name: 'Juticalpa FC', color1: '#15803d', color2: '#ffffff', att: 1, opp: 2, def: 2 },
      { name: 'Platense FC', color1: '#ffffff', color2: '#0055a5', att: 1, opp: 2, def: 1 },
      { name: 'CD Choloma', color1: '#dc2626', color2: '#facc15', att: 1, opp: 2, def: 1 }
    ]
  },
  {
    code: 'GT',
    name: 'Liga Nacional GT',
    shortName: 'Guatemala',
    country: 'Guatemala',
    flagCode: 'GT',
    concachampionsQuota: 2,
    accent: '#60a5fa',
    teams: [
      { name: 'Comunicaciones FC', color1: '#ffffff', color2: '#003da5', att: 2, opp: 3, def: 2 },
      { name: 'CSD Municipal', color1: '#dc2626', color2: '#1d4ed8', att: 2, opp: 3, def: 2 },
      { name: 'Antigua GFC', color1: '#16a34a', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Xelajú MC', color1: '#dc2626', color2: '#1e3a8a', att: 2, opp: 2, def: 2 },
      { name: 'Cobán Imperial', color1: '#0284c7', color2: '#1e3a8a', att: 2, opp: 2, def: 2 },
      { name: 'Deportivo Malacateco', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Guastatoya', color1: '#facc15', color2: '#15803d', att: 2, opp: 2, def: 1 },
      { name: 'Deportivo Mixco', color1: '#0079d2', color2: '#111827', att: 1, opp: 2, def: 2 },
      { name: 'Marquense', color1: '#facc15', color2: '#16a34a', att: 1, opp: 2, def: 1 },
      { name: 'Aurora FC', color1: '#facc15', color2: '#111827', att: 1, opp: 2, def: 1 }
    ]
  },
  {
    code: 'PA',
    name: 'LPF Panamá',
    shortName: 'Panamá',
    country: 'Panamá',
    flagCode: 'PA',
    concachampionsQuota: 2,
    accent: '#f43f5e',
    teams: [
      { name: 'Tauro FC', color1: '#111827', color2: '#facc15', att: 2, opp: 3, def: 2 },
      { name: 'CAI La Chorrera', color1: '#facc15', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'CD Plaza Amador', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Árabe Unido', color1: '#0284c7', color2: '#1e3a8a', att: 2, opp: 2, def: 2 },
      { name: 'CD Universitario', color1: '#1e3a8a', color2: '#facc15', att: 2, opp: 2, def: 1 },
      { name: 'San Francisco FC', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Sporting San Miguelito', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Alianza FC PA', color1: '#15803d', color2: '#ffffff', att: 1, opp: 2, def: 2 },
      { name: 'Herrera FC', color1: '#0284c7', color2: '#facc15', att: 1, opp: 2, def: 1 },
      { name: 'UMECIT FC', color1: '#1d4ed8', color2: '#f97316', att: 1, opp: 2, def: 1 }
    ]
  },
  {
    code: 'SV',
    name: 'Primera División SV',
    shortName: 'El Salvador',
    country: 'El Salvador',
    flagCode: 'SV',
    concachampionsQuota: 1,
    accent: '#2563eb',
    teams: [
      { name: 'CD Águila', color1: '#f97316', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Alianza FC SV', color1: '#ffffff', color2: '#1e3a8a', att: 2, opp: 3, def: 2 },
      { name: 'CD FAS', color1: '#1d4ed8', color2: '#dc2626', att: 2, opp: 2, def: 2 },
      { name: 'LA Firpo', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Isidro Metapán', color1: '#0284c7', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Municipal Limeño', color1: '#facc15', color2: '#1d4ed8', att: 2, opp: 2, def: 1 },
      { name: 'CD Platense SV', color1: '#facc15', color2: '#111827', att: 1, opp: 2, def: 2 },
      { name: 'Fuerte San Francisco', color1: '#1d4ed8', color2: '#ffffff', att: 1, opp: 2, def: 1 },
      { name: 'Santa Tecla FC', color1: '#16a34a', color2: '#facc15', att: 1, opp: 2, def: 1 },
      { name: 'Atlético Balboa', color1: '#dc2626', color2: '#111827', att: 1, opp: 2, def: 1 }
    ]
  },
  {
    code: 'NI',
    name: 'Liga Primera NI',
    shortName: 'Nicaragua',
    country: 'Nicaragua',
    flagCode: 'NI',
    concachampionsQuota: 1,
    accent: '#22d3ee',
    teams: [
      { name: 'Real Estelí', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Diriangén FC', color1: '#111827', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Managua FC', color1: '#0284c7', color2: '#facc15', att: 2, opp: 2, def: 2 },
      { name: 'Walter Ferretti', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'UNAN Managua', color1: '#1d4ed8', color2: '#dc2626', att: 2, opp: 2, def: 1 },
      { name: 'Deportivo Ocotal', color1: '#15803d', color2: '#facc15', att: 1, opp: 2, def: 2 },
      { name: 'ART Jalapa', color1: '#16a34a', color2: '#ffffff', att: 1, opp: 2, def: 1 },
      { name: 'Matagalpa FC', color1: '#dc2626', color2: '#facc15', att: 1, opp: 2, def: 1 },
      { name: 'HH Export Sébaco', color1: '#0f766e', color2: '#ffffff', att: 1, opp: 2, def: 1 },
      { name: 'Juventus Managua', color1: '#111827', color2: '#facc15', att: 1, opp: 2, def: 1 }
    ]
  },
  {
    code: 'CB',
    name: 'Torneo del Caribe',
    shortName: 'Caribe (CFU)',
    country: 'Caribe',
    flagCode: 'JM',
    concachampionsQuota: 2,
    accent: '#f59e0b',
    teams: [
      { name: 'Cibao FC', color1: '#f97316', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Cavalier FC', color1: '#ffffff', color2: '#111827', att: 2, opp: 2, def: 2 },
      { name: 'Mount Pleasant FA', color1: '#1e3a8a', color2: '#facc15', att: 2, opp: 2, def: 2 },
      { name: 'Portmore United', color1: '#facc15', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Arnett Gardens', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'SV Robinhood', color1: '#15803d', color2: '#dc2626', att: 2, opp: 2, def: 1 },
      { name: 'Defence Force FC', color1: '#15803d', color2: '#facc15', att: 1, opp: 2, def: 2 },
      { name: 'Violette AC', color1: '#1d4ed8', color2: '#ffffff', att: 1, opp: 2, def: 1 },
      { name: 'Real Hope FA', color1: '#0284c7', color2: '#111827', att: 1, opp: 2, def: 1 },
      { name: 'Atlético Pantoja', color1: '#1d4ed8', color2: '#facc15', att: 1, opp: 2, def: 1 }
    ]
  }
];

export const CONCACAF_LEAGUE_MAP: Record<ConcacafLeagueCode, ConcacafLeagueConfig> =
  CONCACAF_LEAGUE_CONFIGS.reduce((acc, cfg) => {
    acc[cfg.code] = cfg;
    return acc;
  }, {} as Record<ConcacafLeagueCode, ConcacafLeagueConfig>);

export const CONCACAF_TOTAL_CLUBS = CONCACAF_LEAGUE_CONFIGS.reduce((s, l) => s + l.teams.length, 0);
export const CONCACHAMPIONS_TARGET_SIZE = 24;

function resetTeamStats(team: ConcacafTeam): ConcacafTeam {
  return {
    ...team,
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0
  };
}

function buildLeagueState(cfg: ConcacafLeagueConfig, idOffset: number): ConcacafLeagueState {
  const teams: ConcacafTeam[] = cfg.teams.map((seed, idx) => ({
    id: idOffset + idx + 1,
    name: seed.name,
    league: cfg.code,
    country: cfg.country,
    originCountry: cfg.country,
    color1: seed.color1,
    color2: seed.color2,
    att: seed.att,
    opp: seed.opp,
    def: seed.def,
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0
  }));

  return {
    code: cfg.code,
    name: cfg.name,
    shortName: cfg.shortName,
    country: cfg.country,
    flagCode: cfg.flagCode,
    concachampionsQuota: cfg.concachampionsQuota,
    accent: cfg.accent,
    teams,
    schedule: generateLeagueSchedule(teams, true),
    matchday: 0,
    history: [],
    champion: null
  };
}

function applyMatchResultToTeams(teams: ConcacafTeam[], homeId: number, awayId: number, sh: number, sa: number): void {
  const h = teams.find((t) => t.id === homeId);
  const a = teams.find((t) => t.id === awayId);
  if (!h || !a) return;
  h.p += 1;
  a.p += 1;
  h.gf += sh;
  h.ga += sa;
  a.gf += sa;
  a.ga += sh;
  if (sh > sa) {
    h.w += 1;
    h.pts += 3;
    a.l += 1;
  } else if (sh < sa) {
    a.w += 1;
    a.pts += 3;
    h.l += 1;
  } else {
    h.d += 1;
    a.d += 1;
    h.pts += 1;
    a.pts += 1;
  }
}

/**
 * Selects the exact 24 clubs for Concachampions using strict per-country quotas:
 * MX (6) + US (6) + CR (2) + HN (2) + GT (2) + PA (2) + SV (1) + NI (1) + CB (2) = 24.
 */
export function buildConcachampionsPool(
  leagues: Record<ConcacafLeagueCode, ConcacafLeagueState>
): { teams: ConcacafTeam[]; quotasUsed: Record<ConcacafLeagueCode, number> } {
  const pool: ConcacafTeam[] = [];
  const quotasUsed = {} as Record<ConcacafLeagueCode, number>;

  for (const cfg of CONCACAF_LEAGUE_CONFIGS) {
    const lg = leagues[cfg.code];
    const ranked = lg ? sortStandings(lg.teams) : [];
    const chosen = ranked.slice(0, cfg.concachampionsQuota).map((t) => resetTeamStats(t));
    quotasUsed[cfg.code] = chosen.length;
    pool.push(...chosen);
  }

  return { teams: pool, quotasUsed };
}

export function buildConcachampionsState(
  leagues: Record<ConcacafLeagueCode, ConcacafLeagueState>,
  options: { randomize?: boolean } = {}
): ConcachampionsState {
  const { teams, quotasUsed } = buildConcachampionsPool(leagues);
  const swissRules: SwissRules = {
    size: 24,
    matchdays: 6,
    twoLegged: true,
    avoidSameCountry: true
  };
  const { pots, schedule } = generateSwissSchedule(teams, swissRules, {
    randomize: options.randomize !== false
  });

  return {
    name: 'Concachampions',
    format: 'swiss',
    swissRules,
    teams,
    pots,
    swissSchedule: schedule,
    matchday: 0,
    history: [],
    phase: 'swiss',
    bracket: null,
    champion: null,
    runnerUp: null,
    quotasUsed
  };
}

export function createDefaultConcacafState(options: { randomize?: boolean } = {}): ConcacafState {
  const leagues = {} as Record<ConcacafLeagueCode, ConcacafLeagueState>;
  CONCACAF_LEAGUE_CONFIGS.forEach((cfg, idx) => {
    leagues[cfg.code] = buildLeagueState(cfg, (idx + 1) * 100);
  });

  return {
    version: 1,
    season: 1,
    leagues,
    concachampions: buildConcachampionsState(leagues, options),
    palmares: []
  };
}

export function simulateConcacafLeagueRound(
  state: ConcacafState,
  code: ConcacafLeagueCode
): ConcacafState {
  const league = state.leagues[code];
  if (!league || league.matchday >= league.schedule.length) return state;

  const teams = league.teams.map((t) => ({ ...t }));
  const roundIdx = league.matchday;
  const fixtures = league.schedule[roundIdx] || [];
  const results: ConcacafMatchResult[] = [];

  for (const fx of fixtures) {
    const h = teams.find((t) => t.id === fx.homeId);
    const a = teams.find((t) => t.id === fx.awayId);
    if (!h || !a) continue;
    const { sh, sa } = simMatchGoals(h.opp, h.att, a.def, a.opp, a.att, h.def);
    applyMatchResultToTeams(teams, h.id, a.id, sh, sa);
    results.push({
      homeId: h.id,
      awayId: a.id,
      homeName: h.name,
      awayName: a.name,
      sh,
      sa
    });
  }

  const nextMatchday = roundIdx + 1;
  const champion =
    nextMatchday >= league.schedule.length ? (sortStandings(teams)[0]?.name ?? null) : null;

  return {
    ...state,
    leagues: {
      ...state.leagues,
      [code]: {
        ...league,
        teams,
        matchday: nextMatchday,
        history: [{ round: nextMatchday, results }, ...league.history],
        champion
      }
    }
  };
}

export function simulateConcacafLeagueSeason(
  state: ConcacafState,
  code: ConcacafLeagueCode
): ConcacafState {
  let next = state;
  let guard = 0;
  while (
    next.leagues[code] &&
    next.leagues[code].matchday < next.leagues[code].schedule.length &&
    guard++ < 60
  ) {
    next = simulateConcacafLeagueRound(next, code);
  }
  return next;
}

export function simulateAllConcacafLeaguesRound(state: ConcacafState): ConcacafState {
  let next = state;
  for (const code of CONCACAF_LEAGUE_ORDER) {
    next = simulateConcacafLeagueRound(next, code);
  }
  return next;
}

function resolveTie(
  tie: ConcacafTie,
  teamMap: Map<number, ConcacafTeam>,
  twoLegged: boolean
): ConcacafTie {
  if (tie.hId == null || tie.aId == null) return tie;
  const h = teamMap.get(tie.hId);
  const a = teamMap.get(tie.aId);
  if (!h || !a) return tie;

  const leg1 = simMatchGoals(h.opp, h.att, a.def, a.opp, a.att, h.def);
  let sh2: number | null = null;
  let sa2: number | null = null;
  let totalH = leg1.sh;
  let totalA = leg1.sa;

  if (twoLegged) {
    const leg2 = simMatchGoals(a.opp, a.att, h.def, h.opp, h.att, a.def);
    sh2 = leg2.sh; // away team at home in leg 2
    sa2 = leg2.sa; // home team away in leg 2
    totalH += leg2.sa;
    totalA += leg2.sh;
  }

  let penH: number | null = null;
  let penA: number | null = null;
  let winnerId = totalH > totalA ? h.id : totalA > totalH ? a.id : null;

  if (winnerId == null) {
    const pens = simPenaltyShootout(h.att, a.def, a.att, h.def);
    penH = pens.scoreH;
    penA = pens.scoreA;
    winnerId = penH >= penA ? h.id : a.id;
  }

  return {
    ...tie,
    sh: leg1.sh,
    sa: leg1.sa,
    sh2,
    sa2,
    penH,
    penA,
    winnerId
  };
}

export function simulateConcachampionsRound(
  state: ConcacafState,
  options: { randomize?: boolean } = {}
): ConcacafState {
  const cc = state.concachampions;
  if (!cc || cc.phase === 'Terminado') return state;

  // 1) Fase Suiza (6 jornadas)
  if (cc.phase === 'swiss') {
    if (cc.matchday >= cc.swissSchedule.length) {
      const bracket = generateSwissKnockoutBracket(
        { teams: cc.teams, swissRules: cc.swissRules },
        { randomize: options.randomize !== false }
      ) as ConcachampionsState['bracket'];
      return {
        ...state,
        concachampions: {
          ...cc,
          phase: 'Dieciseisavos',
          bracket
        }
      };
    }

    const teams = cc.teams.map((t) => ({ ...t }));
    const roundIdx = cc.matchday;
    const fixtures = cc.swissSchedule[roundIdx] || [];
    const results: ConcacafMatchResult[] = [];

    for (const fx of fixtures) {
      const h = teams.find((t) => t.id === fx.homeId);
      const a = teams.find((t) => t.id === fx.awayId);
      if (!h || !a) continue;
      const { sh, sa } = simMatchGoals(h.opp, h.att, a.def, a.opp, a.att, h.def);
      applyMatchResultToTeams(teams, h.id, a.id, sh, sa);
      results.push({
        homeId: h.id,
        awayId: a.id,
        homeName: h.name,
        awayName: a.name,
        sh,
        sa
      });
    }

    const nextMatchday = roundIdx + 1;
    const finishedSwiss = nextMatchday >= cc.swissSchedule.length;
    const bracket = finishedSwiss
      ? (generateSwissKnockoutBracket(
          { teams, swissRules: cc.swissRules },
          { randomize: options.randomize !== false }
        ) as ConcachampionsState['bracket'])
      : cc.bracket;

    return {
      ...state,
      concachampions: {
        ...cc,
        teams,
        matchday: nextMatchday,
        history: [{ round: nextMatchday, results }, ...cc.history],
        phase: finishedSwiss ? 'Dieciseisavos' : 'swiss',
        bracket
      }
    };
  }

  if (!cc.bracket) return state;
  const teamMap = new Map<number, ConcacafTeam>(cc.teams.map((t) => [t.id, t]));

  // 2) Play-offs (5º–12º, ida y vuelta)
  if (cc.phase === 'Dieciseisavos') {
    const resolved = cc.bracket.Dieciseisavos.map((tie) => resolveTie(tie, teamMap, true));
    const winners = resolved.map((t) => t.winnerId ?? null);
    const { nextMatches } = advanceSwissKnockoutAfterPlayoffs(cc.bracket, winners);
    return {
      ...state,
      concachampions: {
        ...cc,
        phase: 'Cuartos',
        bracket: {
          ...cc.bracket,
          Dieciseisavos: resolved,
          Cuartos: nextMatches as ConcacafTie[]
        }
      }
    };
  }

  // 3) Cuartos de Final (ida y vuelta)
  if (cc.phase === 'Cuartos') {
    const resolved = cc.bracket.Cuartos.map((tie) => resolveTie(tie, teamMap, true));
    const semis: ConcacafTie[] = [
      {
        id: 'S1',
        hId: resolved[0]?.winnerId ?? null,
        aId: resolved[1]?.winnerId ?? null,
        sh: null,
        sa: null,
        sh2: null,
        sa2: null,
        penH: null,
        penA: null
      },
      {
        id: 'S2',
        hId: resolved[2]?.winnerId ?? null,
        aId: resolved[3]?.winnerId ?? null,
        sh: null,
        sa: null,
        sh2: null,
        sa2: null,
        penH: null,
        penA: null
      }
    ];
    return {
      ...state,
      concachampions: {
        ...cc,
        phase: 'Semis',
        bracket: {
          ...cc.bracket,
          Cuartos: resolved,
          Semis: semis
        }
      }
    };
  }

  // 4) Semifinales (ida y vuelta)
  if (cc.phase === 'Semis') {
    const resolved = cc.bracket.Semis.map((tie) => resolveTie(tie, teamMap, true));
    const finalTie: ConcacafTie[] = [
      {
        id: 'F1',
        hId: resolved[0]?.winnerId ?? null,
        aId: resolved[1]?.winnerId ?? null,
        sh: null,
        sa: null,
        sh2: null,
        sa2: null,
        penH: null,
        penA: null
      }
    ];
    return {
      ...state,
      concachampions: {
        ...cc,
        phase: 'Final',
        bracket: {
          ...cc.bracket,
          Semis: resolved,
          Final: finalTie
        }
      }
    };
  }

  // 5) Gran Final (partido único)
  if (cc.phase === 'Final') {
    const resolved = cc.bracket.Final.map((tie) => resolveTie(tie, teamMap, false));
    const f = resolved[0];
    const winnerId = f?.winnerId ?? null;
    const runnerUpId = winnerId == null ? null : f.hId === winnerId ? f.aId : f.hId;
    const champion = winnerId != null ? (teamMap.get(winnerId)?.name ?? null) : null;
    const runnerUp = runnerUpId != null ? (teamMap.get(runnerUpId)?.name ?? null) : null;

    return {
      ...state,
      concachampions: {
        ...cc,
        phase: 'Terminado',
        bracket: {
          ...cc.bracket,
          Final: resolved
        },
        champion,
        runnerUp
      }
    };
  }

  return state;
}

export function simulateConcachampionsToEnd(state: ConcacafState): ConcacafState {
  let next = state;
  let guard = 0;
  while (next.concachampions.phase !== 'Terminado' && guard++ < 20) {
    next = simulateConcachampionsRound(next);
  }
  return next;
}

export function resetConcacafSeason(
  state: ConcacafState,
  options: { randomize?: boolean } = {}
): ConcacafState {
  const leagueChampions: Partial<Record<ConcacafLeagueCode, string>> = {};
  for (const code of CONCACAF_LEAGUE_ORDER) {
    const lg = state.leagues[code];
    if (!lg) continue;
    leagueChampions[code] = lg.champion || sortStandings(lg.teams)[0]?.name || '';
  }

  const archiveEntry: ConcacafSeasonArchiveEntry = {
    season: state.season,
    concachampionsWinner: state.concachampions.champion,
    concachampionsRunnerUp: state.concachampions.runnerUp,
    leagueChampions
  };

  // Draw next season's Concachampions strictly from CURRENT standings/champions of each federation!
  const nextConcachampions = buildConcachampionsState(state.leagues, options);

  const nextLeagues = {} as Record<ConcacafLeagueCode, ConcacafLeagueState>;
  for (const code of CONCACAF_LEAGUE_ORDER) {
    const lg = state.leagues[code];
    const resetTeams = sortStandings(lg.teams).map((t) => resetTeamStats(t));
    nextLeagues[code] = {
      ...lg,
      teams: resetTeams,
      schedule: generateLeagueSchedule(resetTeams, true),
      matchday: 0,
      history: [],
      champion: null
    };
  }

  return {
    version: 1,
    season: state.season + 1,
    leagues: nextLeagues,
    concachampions: nextConcachampions,
    palmares: [archiveEntry, ...state.palmares]
  };
}

export function saveConcacafState(state: ConcacafState): void {
  persistJsonHybrid(CONCACAF_STORAGE_KEY, state, {
    mirrorToLocalStorage: true
  });
}

function isValidConcacafState(raw: any): raw is ConcacafState {
  return Boolean(
    raw &&
      typeof raw === 'object' &&
      raw.leagues &&
      raw.concachampions &&
      Array.isArray(raw.concachampions.teams) &&
      CONCACAF_LEAGUE_ORDER.every((code) => Array.isArray(raw.leagues[code]?.teams))
  );
}

export function loadConcacafStateSync(): ConcacafState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(CONCACAF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidConcacafState(parsed)) return parsed;
      }
    }
  } catch {
    // Fallback to fresh state
  }
  return createDefaultConcacafState();
}

export async function loadConcacafStateAsync(): Promise<ConcacafState> {
  try {
    const idbRaw = await idbGet<string>(CONCACAF_STORAGE_KEY);
    if (idbRaw) {
      const parsed = JSON.parse(idbRaw);
      if (isValidConcacafState(parsed)) return parsed;
    }
  } catch {
    // Fall back to localStorage / default
  }
  return loadConcacafStateSync();
}
