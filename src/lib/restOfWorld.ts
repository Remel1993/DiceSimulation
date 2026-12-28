// Unified Rest of the World engine covering ALL 5 non-UEFA FIFA confederations:
// - CONCACAF (9 unmixed leagues, 106 clubs incl. Nicaragua) -> Concachampions (24)
// - CONMEBOL (10 unmixed leagues, 90 clubs) -> Copa Libertadores (24)
// - AFC (6 unmixed leagues, 56 clubs) -> AFC Champions League (16)
// - CAF (5 unmixed leagues, 42 clubs) -> CAF Champions League (16)
// - OFC (2 unmixed leagues, 16 clubs) -> OFC Champions League (8)
// Total: 32 unmixed national/regional leagues, 310 clubs with authentic local 256x256 PNG crests.
// Persisted in IndexedDB (with best-effort localStorage mirror) under `${APP_ID}_rest_of_world`.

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
import {
  CONCACAF_LEAGUE_CONFIGS,
  CONCACAF_STORAGE_KEY,
  type ConcacafClubSeed
} from './concacaf';

export type ConfederationId = 'CONCACAF' | 'CONMEBOL' | 'AFC' | 'CAF' | 'OFC';

export const REST_OF_WORLD_STORAGE_KEY = `${APP_ID}_rest_of_world`;

export const CONFEDERATION_ORDER: ConfederationId[] = [
  'CONMEBOL',
  'CONCACAF',
  'AFC',
  'CAF',
  'OFC'
];

export interface RoWLeagueConfig {
  code: string;
  name: string;
  shortName: string;
  country: string;
  flagCode: string;
  cupQuota: number;
  accent: string;
  teams: ConcacafClubSeed[];
}

export interface ConfederationConfig {
  id: ConfederationId;
  name: string;
  shortName: string;
  regionLabel: string;
  cupName: string;
  cupShortName: string;
  cupFormat: 'swiss24' | 'swiss16' | 'ko8';
  cupTargetSize: 24 | 16 | 8;
  accent: string;
  accentBg: string;
  leagues: RoWLeagueConfig[];
}

export interface RoWTeam {
  id: number;
  name: string;
  confed: ConfederationId;
  league: string;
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

export interface RoWMatchResult {
  homeId: number;
  awayId: number;
  homeName: string;
  awayName: string;
  sh: number;
  sa: number;
}

export interface RoWRoundHistory {
  round: number;
  results: RoWMatchResult[];
}

export interface RoWLeagueState {
  code: string;
  name: string;
  shortName: string;
  country: string;
  flagCode: string;
  cupQuota: number;
  accent: string;
  teams: RoWTeam[];
  schedule: SwissFixture[][];
  matchday: number;
  history: RoWRoundHistory[];
  champion: string | null;
}

export interface RoWTie {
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

export type RoWCupPhase =
  | 'swiss'
  | 'Dieciseisavos'
  | 'Cuartos'
  | 'Semis'
  | 'Final'
  | 'Terminado';

export interface RoWCupState {
  name: string;
  shortName: string;
  format: 'swiss24' | 'swiss16' | 'ko8';
  swissRules: SwissRules | null;
  teams: RoWTeam[];
  pots: SwissPot[];
  swissSchedule: SwissFixture[][];
  matchday: number;
  history: RoWRoundHistory[];
  phase: RoWCupPhase;
  bracket: {
    Dieciseisavos: RoWTie[];
    Octavos: null;
    Cuartos: RoWTie[];
    Semis: RoWTie[];
    TercerPuesto: null;
    Final: RoWTie[];
    swissDirectPhase: 'Cuartos';
    swissTopSeedIds: Array<number | null>;
  } | null;
  champion: string | null;
  runnerUp: string | null;
  quotasUsed: Record<string, number>;
}

export interface RoWSeasonArchiveEntry {
  season: number;
  cupWinner: string | null;
  cupRunnerUp: string | null;
  leagueChampions: Record<string, string>;
}

export interface ConfederationState {
  id: ConfederationId;
  season: number;
  leagues: Record<string, RoWLeagueState>;
  leagueOrder: string[];
  cup: RoWCupState;
  palmares: RoWSeasonArchiveEntry[];
}

export const ROW_STATS_VERSION = 2;

export interface RestOfWorldState {
  version: 1;
  statsVersion?: number;
  lastSyncedWeek?: number;
  lastSyncedSeason?: number;
  confederations: Record<ConfederationId, ConfederationState>;
}

// ============================================================
// CONMEBOL (10 countries, 90 clubs -> Copa Libertadores 24)
// Quotas: BR 4 + AR 4 + CO 2 + UY 2 + CL 2 + EC 2 + PY 2 + PE 2 + BO 2 + VE 2 = 24
// ============================================================
const CONMEBOL_LEAGUES: RoWLeagueConfig[] = [
  {
    code: 'BR',
    name: 'Brasileirão',
    shortName: 'Brasil',
    country: 'Brasil',
    flagCode: 'BR',
    cupQuota: 4,
    accent: '#22c55e',
    teams: [
      { name: 'Flamengo', color1: '#c60000', color2: '#111827', att: 4, opp: 4, def: 4 },
      { name: 'Palmeiras', color1: '#006437', color2: '#ffffff', att: 4, opp: 4, def: 4 },
      { name: 'Botafogo', color1: '#111827', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'São Paulo', color1: '#c60000', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Corinthians', color1: '#111827', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'Fluminense', color1: '#7f1d1d', color2: '#15803d', att: 3, opp: 4, def: 3 },
      { name: 'Atlético-MG', color1: '#111827', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Cruzeiro', color1: '#003da5', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Grêmio', color1: '#009fe3', color2: '#111827', att: 4, opp: 4, def: 3 },
      { name: 'Internacional', color1: '#c60000', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Santos', color1: '#ffffff', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Vasco da Gama', color1: '#111827', color2: '#ffffff', att: 3, opp: 3, def: 2 }
    ]
  },
  {
    code: 'AR',
    name: 'Liga Profesional',
    shortName: 'Argentina',
    country: 'Argentina',
    flagCode: 'AR',
    cupQuota: 4,
    accent: '#38bdf8',
    teams: [
      { name: 'River Plate', color1: '#c60000', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Boca Juniors', color1: '#003da5', color2: '#fcb000', att: 4, opp: 4, def: 3 },
      { name: 'Racing Club', color1: '#409fff', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Independiente', color1: '#c60000', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'San Lorenzo', color1: '#1d4ed8', color2: '#dc2626', att: 3, opp: 3, def: 3 },
      { name: 'Estudiantes de La Plata', color1: '#c60000', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Vélez Sarsfield', color1: '#003da5', color2: '#ffffff', att: 4, opp: 4, def: 3 },
      { name: 'Talleres (Córdoba)', color1: '#002855', color2: '#ffffff', att: 3, opp: 4, def: 2 },
      { name: 'Rosario Central', color1: '#facc15', color2: '#003da5', att: 3, opp: 3, def: 2 },
      { name: 'Lanús', color1: '#7f1d1d', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: "Newell's Old Boys", color1: '#c60000', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Defensa y Justicia', color1: '#15803d', color2: '#facc15', att: 3, opp: 3, def: 2 }
    ]
  },
  {
    code: 'CO',
    name: 'Liga BetPlay',
    shortName: 'Colombia',
    country: 'Colombia',
    flagCode: 'CO',
    cupQuota: 2,
    accent: '#facc15',
    teams: [
      { name: 'Atlético Nacional', color1: '#06933c', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'Millonarios', color1: '#0202db', color2: '#ffffff', att: 3, opp: 4, def: 2 },
      { name: 'América de Cali', color1: '#dc2626', color2: '#ffffff', att: 3, opp: 4, def: 2 },
      { name: 'Atlético Junior', color1: '#c60000', color2: '#002855', att: 3, opp: 3, def: 2 },
      { name: 'Independiente Medellín', color1: '#dc2626', color2: '#1d4ed8', att: 3, opp: 3, def: 2 },
      { name: 'Independiente Santa Fe', color1: '#dc2626', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Deportivo Cali', color1: '#15803d', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Deportes Tolima', color1: '#7f1d1d', color2: '#facc15', att: 2, opp: 3, def: 2 },
      { name: 'Once Caldas', color1: '#ffffff', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Atlético Bucaramanga', color1: '#facc15', color2: '#15803d', att: 2, opp: 3, def: 2 }
    ]
  },
  {
    code: 'UY',
    name: 'Primera División UY',
    shortName: 'Uruguay',
    country: 'Uruguay',
    flagCode: 'UY',
    cupQuota: 2,
    accent: '#60a5fa',
    teams: [
      { name: 'Peñarol', color1: '#facc15', color2: '#111827', att: 3, opp: 4, def: 3 },
      { name: 'Nacional UY', color1: '#1d4ed8', color2: '#dc2626', att: 3, opp: 4, def: 3 },
      { name: 'Defensor Sporting', color1: '#5b21b6', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Danubio', color1: '#111827', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Liverpool Montevideo', color1: '#1d4ed8', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Montevideo Wanderers', color1: '#111827', color2: '#ffffff', att: 2, opp: 3, def: 1 },
      { name: 'Montevideo City Torque', color1: '#38bdf8', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Boston River', color1: '#dc2626', color2: '#15803d', att: 2, opp: 2, def: 2 }
    ]
  },
  {
    code: 'CL',
    name: 'Primera División CL',
    shortName: 'Chile',
    country: 'Chile',
    flagCode: 'CL',
    cupQuota: 2,
    accent: '#ef4444',
    teams: [
      { name: 'Colo Colo', color1: '#ffffff', color2: '#111827', att: 3, opp: 4, def: 3 },
      { name: 'Universidad de Chile', color1: '#0232cc', color2: '#dc2626', att: 3, opp: 4, def: 2 },
      { name: 'Universidad Católica', color1: '#0a4f8d', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Palestino', color1: '#15803d', color2: '#dc2626', att: 2, opp: 3, def: 2 },
      { name: 'Huachipato', color1: '#1d4ed8', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: "O'Higgins", color1: '#38bdf8', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Coquimbo Unido', color1: '#facc15', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Everton CD', color1: '#1e3a8a', color2: '#facc15', att: 2, opp: 2, def: 2 }
    ]
  },
  {
    code: 'EC',
    name: 'LigaPro Ecuador',
    shortName: 'Ecuador',
    country: 'Ecuador',
    flagCode: 'EC',
    cupQuota: 2,
    accent: '#f59e0b',
    teams: [
      { name: 'Independiente del Valle', color1: '#000d5d', color2: '#ec4899', att: 3, opp: 4, def: 3 },
      { name: 'Liga de Quito', color1: '#ffffff', color2: '#1c1d5c', att: 3, opp: 4, def: 3 },
      { name: 'Barcelona SC', color1: '#facc15', color2: '#111827', att: 3, opp: 4, def: 2 },
      { name: 'Emelec', color1: '#0505d2', color2: '#94a3b8', att: 3, opp: 3, def: 2 },
      { name: 'Aucas', color1: '#facc15', color2: '#dc2626', att: 2, opp: 3, def: 2 },
      { name: 'Universidad Católica Quito', color1: '#0284c7', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Deportivo Cuenca', color1: '#dc2626', color2: '#111827', att: 2, opp: 3, def: 1 },
      { name: 'Delfín', color1: '#facc15', color2: '#1d4ed8', att: 2, opp: 2, def: 2 }
    ]
  },
  {
    code: 'PY',
    name: 'Primera División PY',
    shortName: 'Paraguay',
    country: 'Paraguay',
    flagCode: 'PY',
    cupQuota: 2,
    accent: '#f43f5e',
    teams: [
      { name: 'Club Olimpia', color1: '#1a1a1a', color2: '#fafafc', att: 3, opp: 4, def: 2 },
      { name: 'Cerro Porteño', color1: '#ef2d24', color2: '#1d4ed8', att: 3, opp: 4, def: 2 },
      { name: 'Libertad PY', color1: '#111827', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Guaraní', color1: '#facc15', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Nacional Asunción', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Sportivo Luqueño', color1: '#1d4ed8', color2: '#facc15', att: 2, opp: 3, def: 1 },
      { name: 'Sportivo Ameliano', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Sportivo Trinidense', color1: '#facc15', color2: '#1d4ed8', att: 2, opp: 2, def: 1 }
    ]
  },
  {
    code: 'PE',
    name: 'Liga 1 Perú',
    shortName: 'Perú',
    country: 'Perú',
    flagCode: 'PE',
    cupQuota: 2,
    accent: '#dc2626',
    teams: [
      { name: 'Universitario PE', color1: '#fef3c7', color2: '#7f1d1d', att: 3, opp: 3, def: 2 },
      { name: 'Alianza Lima', color1: '#002855', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Sporting Cristal', color1: '#3bb8e2', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Melgar', color1: '#dc2626', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Cienciano del Cusco', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Cusco FC', color1: '#facc15', color2: '#111827', att: 2, opp: 3, def: 1 },
      { name: 'Sport Boys', color1: '#ec4899', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Sport Huancayo', color1: '#dc2626', color2: '#15803d', att: 2, opp: 2, def: 2 }
    ]
  },
  {
    code: 'BO',
    name: 'División Profesional BO',
    shortName: 'Bolivia',
    country: 'Bolivia',
    flagCode: 'BO',
    cupQuota: 2,
    accent: '#2dd4bf',
    teams: [
      { name: 'Bolívar', color1: '#3c96c4', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'The Strongest', color1: '#facc15', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Always Ready', color1: '#ff0000', color2: '#fafafc', att: 2, opp: 3, def: 2 },
      { name: 'Blooming', color1: '#38bdf8', color2: '#1d4ed8', att: 2, opp: 3, def: 1 },
      { name: 'Oriente Petrolero', color1: '#15803d', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Aurora BO', color1: '#38bdf8', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Nacional Potosí', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Guabirá', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 }
    ]
  },
  {
    code: 'VE',
    name: 'Liga FUTVE',
    shortName: 'Venezuela',
    country: 'Venezuela',
    flagCode: 'VE',
    cupQuota: 2,
    accent: '#eab308',
    teams: [
      { name: 'Deportivo Táchira', color1: '#1a1a1a', color2: '#f8dd00', att: 3, opp: 3, def: 2 },
      { name: 'Caracas FC', color1: '#e22b2d', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Carabobo', color1: '#7f1d1d', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Deportivo La Guaira', color1: '#f97316', color2: '#111827', att: 2, opp: 3, def: 1 },
      { name: 'Academia Puerto Cabello', color1: '#1d4ed8', color2: '#f97316', att: 2, opp: 2, def: 2 },
      { name: 'Metropolitanos', color1: '#7e22ce', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Monagas SC', color1: '#1d4ed8', color2: '#7f1d1d', att: 2, opp: 2, def: 1 },
      { name: 'Zamora FC', color1: '#111827', color2: '#ffffff', att: 2, opp: 2, def: 1 }
    ]
  }
];

// ============================================================
// AFC (6 leagues, 56 clubs -> AFC Champions League 16)
// Quotas: SA 3 + JP 3 + KR 3 + AU 2 + CN 2 + AS 3 = 16
// ============================================================
const AFC_LEAGUES: RoWLeagueConfig[] = [
  {
    code: 'SA',
    name: 'Saudi Pro League',
    shortName: 'Arabia Saudita',
    country: 'Arabia Saudita',
    flagCode: 'SA',
    cupQuota: 3,
    accent: '#10b981',
    teams: [
      { name: 'Al Hilal', color1: '#1c31ce', color2: '#e3e4ed', att: 4, opp: 4, def: 3 },
      { name: 'Al Nassr', color1: '#f7f316', color2: '#1c31ce', att: 4, opp: 4, def: 3 },
      { name: 'Al Ittihad', color1: '#facc15', color2: '#111827', att: 4, opp: 4, def: 2 },
      { name: 'Al Ahli Saudi', color1: '#078543', color2: '#ffffff', att: 4, opp: 3, def: 3 },
      { name: 'Al Qadsiah', color1: '#dc2626', color2: '#facc15', att: 3, opp: 3, def: 2 },
      { name: 'Al Shabab', color1: '#111827', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Al Ettifaq', color1: '#15803d', color2: '#dc2626', att: 2, opp: 3, def: 2 },
      { name: 'Al Taawoun', color1: '#facc15', color2: '#1d4ed8', att: 2, opp: 3, def: 2 },
      { name: 'Al Fateh', color1: '#1d4ed8', color2: '#15803d', att: 2, opp: 3, def: 2 },
      { name: 'Al Fayha', color1: '#f97316', color2: '#1d4ed8', att: 2, opp: 2, def: 2 }
    ]
  },
  {
    code: 'JP',
    name: 'J1 League',
    shortName: 'Japón',
    country: 'Japón',
    flagCode: 'JP',
    cupQuota: 3,
    accent: '#ef4444',
    teams: [
      { name: 'Vissel Kobe', color1: '#7f1d1d', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'Yokohama F. Marinos', color1: '#1d4ed8', color2: '#dc2626', att: 3, opp: 4, def: 3 },
      { name: 'Kawasaki Frontale', color1: '#38bdf8', color2: '#111827', att: 3, opp: 4, def: 3 },
      { name: 'Sanfrecce Hiroshima', color1: '#6d28d9', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'Urawa Red Diamonds', color1: '#e5370b', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Kashima Antlers', color1: '#991b1b', color2: '#1e3a8a', att: 3, opp: 3, def: 2 },
      { name: 'Gamba Osaka', color1: '#1d4ed8', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Cerezo Osaka', color1: '#ec4899', color2: '#1e3a8a', att: 2, opp: 3, def: 2 },
      { name: 'FC Tokyo', color1: '#1d4ed8', color2: '#dc2626', att: 2, opp: 3, def: 2 },
      { name: 'Nagoya Grampus', color1: '#dc2626', color2: '#f97316', att: 2, opp: 3, def: 2 }
    ]
  },
  {
    code: 'KR',
    name: 'K League 1',
    shortName: 'Corea del Sur',
    country: 'Corea del Sur',
    flagCode: 'KR',
    cupQuota: 3,
    accent: '#3b82f6',
    teams: [
      { name: 'Ulsan HD', color1: '#1d4ed8', color2: '#facc15', att: 3, opp: 4, def: 3 },
      { name: 'Jeonbuk Hyundai Motors', color1: '#15803d', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'Pohang Steelers', color1: '#dc2626', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'FC Seoul', color1: '#dc2626', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Suwon Samsung Bluewings', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Incheon United', color1: '#1d4ed8', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Daegu FC', color1: '#38bdf8', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Gangwon FC', color1: '#f97316', color2: '#15803d', att: 2, opp: 3, def: 2 }
    ]
  },
  {
    code: 'AU',
    name: 'A-League',
    shortName: 'Australia',
    country: 'Australia',
    flagCode: 'AU',
    cupQuota: 2,
    accent: '#facc15',
    teams: [
      { name: 'Sydney FC', color1: '#87cefa', color2: '#002855', att: 3, opp: 3, def: 2 },
      { name: 'Melbourne City FC', color1: '#87cefa', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Melbourne Victory', color1: '#104c94', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Central Coast Mariners', color1: '#facc15', color2: '#1e3a8a', att: 2, opp: 3, def: 2 },
      { name: 'Western Sydney Wanderers', color1: '#c60000', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Adelaide United', color1: '#dc2626', color2: '#facc15', att: 2, opp: 3, def: 2 },
      { name: 'Auckland FC', color1: '#1d4ed8', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Macarthur FC', color1: '#111827', color2: '#facc15', att: 2, opp: 2, def: 2 },
      { name: 'Brisbane Roar', color1: '#f97316', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Perth Glory', color1: '#6d28d9', color2: '#f97316', att: 2, opp: 2, def: 1 }
    ]
  },
  {
    code: 'CN',
    name: 'Chinese Super League',
    shortName: 'China',
    country: 'China',
    flagCode: 'CN',
    cupQuota: 2,
    accent: '#dc2626',
    teams: [
      { name: 'Shanghai Port FC', color1: '#c60000', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Shanghai Shenhua', color1: '#1d4ed8', color2: '#dc2626', att: 3, opp: 3, def: 2 },
      { name: 'Shandong Taishan', color1: '#f97316', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Beijing Guoan', color1: '#02a300', color2: '#fff212', att: 2, opp: 3, def: 2 },
      { name: 'Chengdu Rongcheng', color1: '#dc2626', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'Zhejiang Professional FC', color1: '#15803d', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Wuhan Three Towns', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Tianjin Jinmen Tiger', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Henan FC', color1: '#dc2626', color2: '#15803d', att: 2, opp: 2, def: 1 },
      { name: 'Qingdao Hainiu', color1: '#f97316', color2: '#111827', att: 2, opp: 2, def: 1 }
    ]
  },
  {
    code: 'AS',
    name: 'Liga Élite de Asia',
    shortName: 'Asia / Golfo',
    country: 'Asia',
    flagCode: 'QA',
    cupQuota: 3,
    accent: '#a855f7',
    teams: [
      { name: 'Al Ain FC', color1: '#6d28d9', color2: '#facc15', att: 3, opp: 4, def: 3 },
      { name: 'Al Sadd SC', color1: '#111827', color2: '#ffffff', att: 3, opp: 4, def: 2 },
      { name: 'Al Duhail SC', color1: '#dc2626', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Persepolis FC', color1: '#dc2626', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'Esteghlal FC', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Pakhtakor', color1: '#facc15', color2: '#1d4ed8', att: 2, opp: 3, def: 2 },
      { name: "Johor Darul Ta'zim", color1: '#1d4ed8', color2: '#dc2626', att: 2, opp: 3, def: 2 },
      { name: 'Buriram United', color1: '#002855', color2: '#ffffff', att: 2, opp: 3, def: 1 }
    ]
  }
];

// ============================================================
// CAF (5 leagues, 42 clubs -> CAF Champions League 16)
// Quotas: EG 3 + MA 3 + ZA 4 + NG 2 + AF 4 = 16
// ============================================================
const CAF_LEAGUES: RoWLeagueConfig[] = [
  {
    code: 'EG',
    name: 'Premier League Egipto',
    shortName: 'Egipto',
    country: 'Egipto',
    flagCode: 'EG',
    cupQuota: 3,
    accent: '#dc2626',
    teams: [
      { name: 'Al Ahly SC', color1: '#dc2626', color2: '#111827', att: 3, opp: 4, def: 3 },
      { name: 'Pyramids FC', color1: '#1d4ed8', color2: '#ffffff', att: 3, opp: 4, def: 2 },
      { name: 'Zamalek SC', color1: '#ffffff', color2: '#dc2626', att: 3, opp: 4, def: 2 },
      { name: 'Al Masry SC', color1: '#15803d', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Ismaily SC', color1: '#facc15', color2: '#1d4ed8', att: 2, opp: 3, def: 1 },
      { name: 'Modern Sport FC', color1: '#15803d', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'ENPPI SC', color1: '#1d4ed8', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Al Ittihad Alexandria', color1: '#15803d', color2: '#ffffff', att: 2, opp: 2, def: 1 }
    ]
  },
  {
    code: 'MA',
    name: 'Botola Pro',
    shortName: 'Marruecos',
    country: 'Marruecos',
    flagCode: 'MA',
    cupQuota: 3,
    accent: '#16a34a',
    teams: [
      { name: 'Wydad AC', color1: '#dc2626', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'Raja CA', color1: '#15803d', color2: '#ffffff', att: 3, opp: 4, def: 3 },
      { name: 'AS FAR', color1: '#111827', color2: '#dc2626', att: 3, opp: 3, def: 2 },
      { name: 'RS Berkane', color1: '#f97316', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'FUS Rabat', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Maghreb de Fès', color1: '#facc15', color2: '#111827', att: 2, opp: 2, def: 2 },
      { name: 'Hassania Agadir', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'OC Safi', color1: '#1e3a8a', color2: '#dc2626', att: 2, opp: 2, def: 1 }
    ]
  },
  {
    code: 'ZA',
    name: 'Premier Soccer League',
    shortName: 'Sudáfrica',
    country: 'Sudáfrica',
    flagCode: 'ZA',
    cupQuota: 4,
    accent: '#facc15',
    teams: [
      { name: 'Mamelodi Sundowns', color1: '#ffd700', color2: '#228b22', att: 3, opp: 4, def: 3 },
      { name: 'Orlando Pirates', color1: '#111827', color2: '#c60000', att: 3, opp: 3, def: 2 },
      { name: 'Kaizer Chiefs', color1: '#ffcc00', color2: '#111827', att: 3, opp: 3, def: 2 },
      { name: 'Stellenbosch', color1: '#7f1d1d', color2: '#facc15', att: 2, opp: 3, def: 2 },
      { name: 'Sekhukhune United', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 2 },
      { name: 'AmaZulu', color1: '#15803d', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Golden Arrows', color1: '#15803d', color2: '#facc15', att: 2, opp: 2, def: 1 },
      { name: 'Polokwane City', color1: '#f97316', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Chippa United', color1: '#1d4ed8', color2: '#dc2626', att: 2, opp: 2, def: 1 },
      { name: 'TS Galaxy', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 }
    ]
  },
  {
    code: 'NG',
    name: 'NPFL Nigeria',
    shortName: 'Nigeria',
    country: 'Nigeria',
    flagCode: 'NG',
    cupQuota: 2,
    accent: '#22c55e',
    teams: [
      { name: 'Enyimba', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Rangers International', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Kano Pillars', color1: '#facc15', color2: '#15803d', att: 2, opp: 3, def: 1 },
      { name: 'Shooting Stars SC', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Plateau United', color1: '#15803d', color2: '#facc15', att: 2, opp: 2, def: 1 },
      { name: 'Abia Warriors', color1: '#dc2626', color2: '#111827', att: 2, opp: 2, def: 1 },
      { name: 'Kwara United', color1: '#15803d', color2: '#ffffff', att: 1, opp: 2, def: 2 },
      { name: 'Nasarawa United', color1: '#15803d', color2: '#1d4ed8', att: 1, opp: 2, def: 1 }
    ]
  },
  {
    code: 'AF',
    name: 'Liga Panafricana',
    shortName: 'Túnez / Argelia / CAF',
    country: 'África',
    flagCode: 'TN',
    cupQuota: 4,
    accent: '#f97316',
    teams: [
      { name: 'Espérance de Tunis', color1: '#dc2626', color2: '#facc15', att: 3, opp: 4, def: 3 },
      { name: 'TP Mazembe', color1: '#111827', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'CR Belouizdad', color1: '#dc2626', color2: '#ffffff', att: 3, opp: 3, def: 2 },
      { name: 'USM Alger', color1: '#dc2626', color2: '#111827', att: 2, opp: 3, def: 2 },
      { name: 'MC Alger', color1: '#15803d', color2: '#dc2626', att: 2, opp: 3, def: 2 },
      { name: 'Étoile du Sahel', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Club Africain', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 3, def: 2 },
      { name: 'Young Africans SC', color1: '#facc15', color2: '#15803d', att: 2, opp: 3, def: 1 }
    ]
  }
];

// ============================================================
// OFC (2 leagues, 16 clubs -> OFC Champions League 8)
// Quotas: NZ 4 + OC 4 = 8
// ============================================================
const OFC_LEAGUES: RoWLeagueConfig[] = [
  {
    code: 'NZ',
    name: 'National League NZ',
    shortName: 'Nueva Zelanda',
    country: 'Nueva Zelanda',
    flagCode: 'NZ',
    cupQuota: 4,
    accent: '#38bdf8',
    teams: [
      { name: 'Auckland City FC', color1: '#1d4ed8', color2: '#facc15', att: 2, opp: 3, def: 2 },
      { name: 'Wellington Phoenix', color1: '#facc15', color2: '#111827', att: 2, opp: 2, def: 2 },
      { name: 'Auckland United FC', color1: '#111827', color2: '#d4af37', att: 2, opp: 2, def: 2 },
      { name: 'Wellington Olympic', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 2, def: 2 },
      { name: 'Eastern Suburbs AFC', color1: '#111827', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Birkenhead United', color1: '#dc2626', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Napier City Rovers', color1: '#1d4ed8', color2: '#ffffff', att: 2, opp: 2, def: 1 },
      { name: 'Cashmere Technical', color1: '#0f766e', color2: '#ffffff', att: 1, opp: 2, def: 2 }
    ]
  },
  {
    code: 'OC',
    name: 'Liga del Pacífico',
    shortName: 'Islas del Pacífico',
    country: 'Oceanía',
    flagCode: 'FJ',
    cupQuota: 4,
    accent: '#22d3ee',
    teams: [
      { name: 'AS Pirae', color1: '#f97316', color2: '#15803d', att: 2, opp: 2, def: 1 },
      { name: 'Rewa FC', color1: '#dc2626', color2: '#facc15', att: 2, opp: 2, def: 1 },
      { name: 'Hekari United', color1: '#dc2626', color2: '#facc15', att: 1, opp: 2, def: 1 },
      { name: 'AS Magenta', color1: '#facc15', color2: '#1d4ed8', att: 1, opp: 2, def: 1 },
      { name: 'Ba FC', color1: '#111827', color2: '#facc15', att: 1, opp: 2, def: 1 },
      { name: 'Lautoka FC', color1: '#1d4ed8', color2: '#ffffff', att: 1, opp: 2, def: 1 },
      { name: 'AS Vénus', color1: '#1d4ed8', color2: '#ffffff', att: 1, opp: 2, def: 1 },
      { name: 'Ifira Black Bird', color1: '#15803d', color2: '#facc15', att: 1, opp: 2, def: 1 }
    ]
  }
];

export const CONFEDERATION_CONFIGS: ConfederationConfig[] = [
  {
    id: 'CONMEBOL',
    name: 'CONMEBOL',
    shortName: 'Sudamérica',
    regionLabel: '10 Ligas · 90 Clubes',
    cupName: 'Copa Libertadores',
    cupShortName: 'Libertadores',
    cupFormat: 'swiss24',
    cupTargetSize: 24,
    accent: '#facc15',
    accentBg: 'from-amber-950/70 to-[#1a1305]/80',
    leagues: CONMEBOL_LEAGUES
  },
  {
    id: 'CONCACAF',
    name: 'CONCACAF',
    shortName: 'Norte, Centro y Caribe',
    regionLabel: '9 Ligas · 106 Clubes',
    cupName: 'Concachampions',
    cupShortName: 'Concachampions',
    cupFormat: 'swiss24',
    cupTargetSize: 24,
    accent: '#34d399',
    accentBg: 'from-emerald-950/70 to-[#06180d]/80',
    leagues: CONCACAF_LEAGUE_CONFIGS.map((lg) => ({
      code: lg.code,
      name: lg.name,
      shortName: lg.shortName,
      country: lg.country,
      flagCode: lg.flagCode,
      cupQuota: lg.concachampionsQuota,
      accent: lg.accent,
      teams: lg.teams
    }))
  },
  {
    id: 'AFC',
    name: 'AFC',
    shortName: 'Asia',
    regionLabel: '6 Ligas · 56 Clubes',
    cupName: 'AFC Champions League',
    cupShortName: 'AFC Champions',
    cupFormat: 'swiss16',
    cupTargetSize: 16,
    accent: '#f472b6',
    accentBg: 'from-fuchsia-950/60 to-[#14071a]/80',
    leagues: AFC_LEAGUES
  },
  {
    id: 'CAF',
    name: 'CAF',
    shortName: 'África',
    regionLabel: '5 Ligas · 42 Clubes',
    cupName: 'CAF Champions League',
    cupShortName: 'CAF Champions',
    cupFormat: 'swiss16',
    cupTargetSize: 16,
    accent: '#fb923c',
    accentBg: 'from-orange-950/65 to-[#1a0d05]/80',
    leagues: CAF_LEAGUES
  },
  {
    id: 'OFC',
    name: 'OFC',
    shortName: 'Oceanía',
    regionLabel: '2 Ligas · 16 Clubes',
    cupName: 'OFC Champions League',
    cupShortName: 'OFC Champions',
    cupFormat: 'ko8',
    cupTargetSize: 8,
    accent: '#38bdf8',
    accentBg: 'from-sky-950/65 to-[#051420]/80',
    leagues: OFC_LEAGUES
  }
];

export const CONFEDERATION_MAP: Record<ConfederationId, ConfederationConfig> =
  CONFEDERATION_CONFIGS.reduce((acc, cfg) => {
    acc[cfg.id] = cfg;
    return acc;
  }, {} as Record<ConfederationId, ConfederationConfig>);

export const ROW_TOTAL_LEAGUES = CONFEDERATION_CONFIGS.reduce((s, c) => s + c.leagues.length, 0);
export const ROW_TOTAL_CLUBS = CONFEDERATION_CONFIGS.reduce(
  (s, c) => s + c.leagues.reduce((ls, l) => ls + l.teams.length, 0),
  0
);

function resetTeamStats(team: RoWTeam): RoWTeam {
  return { ...team, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
}

function applyMatchResultToTeams(
  teams: RoWTeam[],
  homeId: number,
  awayId: number,
  sh: number,
  sa: number
): void {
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

// ============================================================
// Progressive Confederation Nerf System
// NO champion bonus — winning a confederation cup ONLY grants
// qualification to the Mundial de Clubes. Non-UEFA clubs are
// nerfed progressively when leaving their domestic league:
//   domestic -> confederation -> clubWorldCup
// ============================================================
export type StatsContext = 'domestic' | 'confederation' | 'clubWorldCup';

export interface ContextualStatsResult {
  att: number;
  opp: number;
  def: number;
  total: number;
  baseAtt: number;
  baseOpp: number;
  baseDef: number;
  baseTotal: number;
  nerfDelta: number;
  isNerfed: boolean;
  context: StatsContext;
  contextLabel: string;
}

interface StatCapRule {
  att: number;
  opp: number;
  def: number;
  maxTotal: number;
}

const CONFED_CUP_LEAGUE_CAPS: Record<string, StatCapRule> = {
  // CONMEBOL
  BR: { att: 4, opp: 4, def: 4, maxTotal: 12 },
  AR: { att: 4, opp: 4, def: 3, maxTotal: 11 },
  CO: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  UY: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  CL: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  EC: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  PY: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  PE: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  BO: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  VE: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  // CONCACAF
  MX: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  US: { att: 4, opp: 4, def: 2, maxTotal: 10 },
  CR: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  HN: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  GT: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  PA: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  SV: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  NI: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  CB: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  // AFC
  SA: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  JP: { att: 3, opp: 4, def: 3, maxTotal: 10 },
  KR: { att: 3, opp: 4, def: 3, maxTotal: 10 },
  AU: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  CN: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  AS: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  // CAF
  EG: { att: 3, opp: 4, def: 3, maxTotal: 10 },
  MA: { att: 3, opp: 4, def: 3, maxTotal: 10 },
  ZA: { att: 3, opp: 4, def: 3, maxTotal: 10 },
  AF: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  NG: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  // OFC
  NZ: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  OC: { att: 2, opp: 2, def: 1, maxTotal: 5 }
};

const CLUB_WORLD_CUP_LEAGUE_CAPS: Record<string, StatCapRule> = {
  // CONMEBOL — moderate nerf (still competitive vs EU Big 5, below Real Madrid/Barça 14)
  BR: { att: 4, opp: 4, def: 3, maxTotal: 11 },
  AR: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  CO: { att: 3, opp: 4, def: 3, maxTotal: 10 },
  UY: { att: 3, opp: 4, def: 3, maxTotal: 10 },
  CL: { att: 3, opp: 4, def: 3, maxTotal: 9 },
  EC: { att: 3, opp: 4, def: 3, maxTotal: 9 },
  PY: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  PE: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  BO: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  VE: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  // CONCACAF — strong nerf; minor nations strictly below Dep. La Coruña (3/3/3)
  MX: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  US: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  CR: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  HN: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  GT: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  PA: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  SV: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  NI: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  CB: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  // AFC — strong nerf
  SA: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  JP: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  KR: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  AU: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  CN: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  AS: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  // CAF — strong nerf
  EG: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  MA: { att: 3, opp: 4, def: 2, maxTotal: 9 },
  ZA: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  AF: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  NG: { att: 2, opp: 3, def: 2, maxTotal: 7 },
  // OFC — maximum nerf (3ª División EU level)
  NZ: { att: 2, opp: 2, def: 1, maxTotal: 5 },
  OC: { att: 1, opp: 2, def: 1, maxTotal: 4 }
};

const CONFED_FALLBACK_CWC_CAPS: Record<ConfederationId, StatCapRule> = {
  CONMEBOL: { att: 4, opp: 4, def: 3, maxTotal: 10 },
  CONCACAF: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  AFC: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  CAF: { att: 3, opp: 3, def: 2, maxTotal: 8 },
  OFC: { att: 2, opp: 2, def: 1, maxTotal: 5 }
};

function applyCapRule(
  baseAtt: number,
  baseOpp: number,
  baseDef: number,
  rule: StatCapRule
): { att: number; opp: number; def: number } {
  let att = Math.max(1, Math.min(baseAtt, rule.att));
  let opp = Math.max(1, Math.min(baseOpp, rule.opp));
  let def = Math.max(1, Math.min(baseDef, rule.def));

  let safety = 0;
  while (att + opp + def > rule.maxTotal && safety++ < 15) {
    if (def >= att && def >= opp && def > 1) def -= 1;
    else if (att >= opp && att > 1) att -= 1;
    else if (opp > 1) opp -= 1;
    else if (att > 1) att -= 1;
    else if (def > 1) def -= 1;
    else break;
  }

  return { att, opp, def };
}

export function resolveContextualStats(
  team: { att: number; opp: number; def: number; confed?: ConfederationId | 'UEFA'; league?: string },
  context: StatsContext
): ContextualStatsResult {
  const baseAtt = Math.max(1, Math.min(6, Math.round(team.att || 1)));
  const baseOpp = Math.max(1, Math.min(6, Math.round(team.opp || 1)));
  const baseDef = Math.max(1, Math.min(6, Math.round(team.def || 1)));
  const baseTotal = baseAtt + baseOpp + baseDef;

  const contextLabel =
    context === 'domestic'
      ? 'Liga Interna'
      : context === 'confederation'
        ? 'Copa Confederacional'
        : 'Mundial de Clubes';

  // UEFA clubs NEVER get nerfed; domestic context ALWAYS keeps full base stats
  if (context === 'domestic' || team.confed === 'UEFA') {
    return {
      att: baseAtt,
      opp: baseOpp,
      def: baseDef,
      total: baseTotal,
      baseAtt,
      baseOpp,
      baseDef,
      baseTotal,
      nerfDelta: 0,
      isNerfed: false,
      context,
      contextLabel
    };
  }

  const leagueCode = team.league || '';
  const rule =
    context === 'confederation'
      ? CONFED_CUP_LEAGUE_CAPS[leagueCode]
      : CLUB_WORLD_CUP_LEAGUE_CAPS[leagueCode] ||
        (team.confed ? CONFED_FALLBACK_CWC_CAPS[team.confed] : undefined);

  if (!rule) {
    return {
      att: baseAtt,
      opp: baseOpp,
      def: baseDef,
      total: baseTotal,
      baseAtt,
      baseOpp,
      baseDef,
      baseTotal,
      nerfDelta: 0,
      isNerfed: false,
      context,
      contextLabel
    };
  }

  const capped = applyCapRule(baseAtt, baseOpp, baseDef, rule);
  const total = capped.att + capped.opp + capped.def;
  const nerfDelta = total - baseTotal;

  return {
    att: capped.att,
    opp: capped.opp,
    def: capped.def,
    total,
    baseAtt,
    baseOpp,
    baseDef,
    baseTotal,
    nerfDelta,
    isNerfed: nerfDelta < 0,
    context,
    contextLabel
  };
}

export interface RoWClubAnalytics {
  teamId: number;
  form: Array<'W' | 'D' | 'L'>;
  homeW: number;
  homeD: number;
  homeL: number;
  homeGF: number;
  homeGA: number;
  awayW: number;
  awayD: number;
  awayL: number;
  awayGF: number;
  awayGA: number;
  cleanSheets: number;
  streakType: 'W' | 'D' | 'L' | null;
  streakCount: number;
  unbeatenStreak: number;
  biggestWin: { score: string; opponent: string; diff: number } | null;
  recentMatches: Array<{ round: number; isHome: boolean; opponent: string; gf: number; ga: number; outcome: 'W' | 'D' | 'L' }>;
}

export interface RoWLeagueAnalytics {
  byTeamId: Record<number, RoWClubAnalytics>;
  totalMatches: number;
  totalGoals: number;
  avgGoalsPerMatch: number;
  bestAttack: RoWTeam | null;
  bestDefense: RoWTeam | null;
  bestHome: { team: RoWTeam; pts: number; w: number; d: number; l: number } | null;
  bestAway: { team: RoWTeam; pts: number; w: number; d: number; l: number } | null;
  longestUnbeaten: { team: RoWTeam; count: number } | null;
}

export function computeRoWLeagueAnalytics(league: RoWLeagueState): RoWLeagueAnalytics {
  const byTeamId: Record<number, RoWClubAnalytics> = {};
  for (const t of league.teams) {
    byTeamId[t.id] = {
      teamId: t.id,
      form: [],
      homeW: 0, homeD: 0, homeL: 0, homeGF: 0, homeGA: 0,
      awayW: 0, awayD: 0, awayL: 0, awayGF: 0, awayGA: 0,
      cleanSheets: 0,
      streakType: null,
      streakCount: 0,
      unbeatenStreak: 0,
      biggestWin: null,
      recentMatches: []
    };
  }

  // Chronological order (oldest -> newest) for accurate streaks & form
  const chronological = [...league.history].sort((a, b) => a.round - b.round);
  let totalMatches = 0;
  let totalGoals = 0;

  for (const rd of chronological) {
    for (const r of rd.results) {
      totalMatches += 1;
      totalGoals += r.sh + r.sa;
      const hStats = byTeamId[r.homeId];
      const aStats = byTeamId[r.awayId];
      const hOut: 'W' | 'D' | 'L' = r.sh > r.sa ? 'W' : r.sh < r.sa ? 'L' : 'D';
      const aOut: 'W' | 'D' | 'L' = r.sa > r.sh ? 'W' : r.sa < r.sh ? 'L' : 'D';

      if (hStats) {
        hStats.homeGF += r.sh;
        hStats.homeGA += r.sa;
        if (hOut === 'W') hStats.homeW += 1;
        else if (hOut === 'D') hStats.homeD += 1;
        else hStats.homeL += 1;
        if (r.sa === 0) hStats.cleanSheets += 1;
        hStats.form.push(hOut);
        hStats.recentMatches.push({ round: rd.round, isHome: true, opponent: r.awayName, gf: r.sh, ga: r.sa, outcome: hOut });
        if (hOut === 'W') {
          const diff = r.sh - r.sa;
          if (!hStats.biggestWin || diff > hStats.biggestWin.diff || (diff === hStats.biggestWin.diff && r.sh > Number(hStats.biggestWin.score.split('-')[0]))) {
            hStats.biggestWin = { score: `${r.sh}-${r.sa}`, opponent: r.awayName, diff };
          }
        }
      }

      if (aStats) {
        aStats.awayGF += r.sa;
        aStats.awayGA += r.sh;
        if (aOut === 'W') aStats.awayW += 1;
        else if (aOut === 'D') aStats.awayD += 1;
        else aStats.awayL += 1;
        if (r.sh === 0) aStats.cleanSheets += 1;
        aStats.form.push(aOut);
        aStats.recentMatches.push({ round: rd.round, isHome: false, opponent: r.homeName, gf: r.sa, ga: r.sh, outcome: aOut });
        if (aOut === 'W') {
          const diff = r.sa - r.sh;
          if (!aStats.biggestWin || diff > aStats.biggestWin.diff || (diff === aStats.biggestWin.diff && r.sa > Number(aStats.biggestWin.score.split('-')[0]))) {
            aStats.biggestWin = { score: `${r.sa}-${r.sh}`, opponent: r.homeName, diff };
          }
        }
      }
    }
  }

  for (const s of Object.values(byTeamId)) {
    if (s.form.length > 0) {
      const last = s.form[s.form.length - 1];
      s.streakType = last;
      let cnt = 0;
      for (let i = s.form.length - 1; i >= 0 && s.form[i] === last; i--) cnt++;
      s.streakCount = cnt;
      let unb = 0;
      for (let i = s.form.length - 1; i >= 0 && s.form[i] !== 'L'; i--) unb++;
      s.unbeatenStreak = unb;
    }
    s.form = s.form.slice(-5);
    s.recentMatches = s.recentMatches.slice(-8).reverse();
  }

  const playedTeams = league.teams.filter((t) => t.p > 0);
  const bestAttack = playedTeams.length
    ? [...playedTeams].sort((a, b) => b.gf - a.gf || b.pts - a.pts)[0]
    : null;
  const bestDefense = playedTeams.length
    ? [...playedTeams].sort((a, b) => a.ga - b.ga || b.pts - a.pts)[0]
    : null;

  let bestHome: RoWLeagueAnalytics['bestHome'] = null;
  let bestAway: RoWLeagueAnalytics['bestAway'] = null;
  let longestUnbeaten: RoWLeagueAnalytics['longestUnbeaten'] = null;

  for (const t of playedTeams) {
    const s = byTeamId[t.id];
    const hPts = s.homeW * 3 + s.homeD;
    const aPts = s.awayW * 3 + s.awayD;
    if (!bestHome || hPts > bestHome.pts) bestHome = { team: t, pts: hPts, w: s.homeW, d: s.homeD, l: s.homeL };
    if (!bestAway || aPts > bestAway.pts) bestAway = { team: t, pts: aPts, w: s.awayW, d: s.awayD, l: s.awayL };
    if (!longestUnbeaten || s.unbeatenStreak > longestUnbeaten.count) {
      longestUnbeaten = { team: t, count: s.unbeatenStreak };
    }
  }

  return {
    byTeamId,
    totalMatches,
    totalGoals,
    avgGoalsPerMatch: totalMatches > 0 ? totalGoals / totalMatches : 0,
    bestAttack,
    bestDefense,
    bestHome,
    bestAway,
    longestUnbeaten
  };
}

function resolveTie(
  tie: RoWTie,
  teamMap: Map<number, RoWTeam>,
  twoLegged: boolean
): RoWTie {
  if (tie.hId == null || tie.aId == null) return tie;
  const h = teamMap.get(tie.hId);
  const a = teamMap.get(tie.aId);
  if (!h || !a) return tie;

  const hStats = resolveContextualStats(h, 'confederation');
  const aStats = resolveContextualStats(a, 'confederation');

  const leg1 = simMatchGoals(hStats.opp, hStats.att, aStats.def, aStats.opp, aStats.att, hStats.def);
  let sh2: number | null = null;
  let sa2: number | null = null;
  let totalH = leg1.sh;
  let totalA = leg1.sa;

  if (twoLegged) {
    const leg2 = simMatchGoals(aStats.opp, aStats.att, hStats.def, hStats.opp, hStats.att, aStats.def);
    sh2 = leg2.sh;
    sa2 = leg2.sa;
    totalH += leg2.sa;
    totalA += leg2.sh;
  }

  let penH: number | null = null;
  let penA: number | null = null;
  let winnerId = totalH > totalA ? h.id : totalA > totalH ? a.id : null;

  if (winnerId == null) {
    const pens = simPenaltyShootout(hStats.att, aStats.def, aStats.att, hStats.def);
    penH = pens.scoreH;
    penA = pens.scoreA;
    winnerId = penH >= penA ? h.id : a.id;
  }

  return { ...tie, sh: leg1.sh, sa: leg1.sa, sh2, sa2, penH, penA, winnerId };
}

export function buildConfedCupPool(
  confedId: ConfederationId,
  leagues: Record<string, RoWLeagueState>
): { teams: RoWTeam[]; quotasUsed: Record<string, number> } {
  const cfg = CONFEDERATION_MAP[confedId];
  const pool: RoWTeam[] = [];
  const quotasUsed: Record<string, number> = {};

  for (const lgCfg of cfg.leagues) {
    const lg = leagues[lgCfg.code];
    const ranked = lg ? sortStandings(lg.teams) : [];
    const chosen = ranked.slice(0, lgCfg.cupQuota).map((t) => resetTeamStats(t));
    quotasUsed[lgCfg.code] = chosen.length;
    pool.push(...chosen);
  }

  return { teams: pool, quotasUsed };
}

function buildConfedCupState(
  confedId: ConfederationId,
  leagues: Record<string, RoWLeagueState>,
  options: { randomize?: boolean } = {}
): RoWCupState {
  const cfg = CONFEDERATION_MAP[confedId];
  const { teams, quotasUsed } = buildConfedCupPool(confedId, leagues);

  if (cfg.cupFormat === 'ko8') {
    const pool = options.randomize === false
      ? [...teams]
      : [...teams].sort(() => Math.random() - 0.5);
    const cuartos: RoWTie[] = Array.from({ length: 4 }, (_, i) => ({
      id: `Q${i + 1}`,
      hId: pool[i * 2]?.id ?? null,
      aId: pool[i * 2 + 1]?.id ?? null,
      label: `Cuartos ${i + 1}`,
      sh: null,
      sa: null,
      sh2: null,
      sa2: null,
      penH: null,
      penA: null
    }));

    return {
      name: cfg.cupName,
      shortName: cfg.cupShortName,
      format: 'ko8',
      swissRules: null,
      teams,
      pots: [],
      swissSchedule: [],
      matchday: 0,
      history: [],
      phase: 'Cuartos',
      bracket: {
        Dieciseisavos: [],
        Octavos: null,
        Cuartos: cuartos,
        Semis: [
          { id: 'S1', hId: null, aId: null, sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null },
          { id: 'S2', hId: null, aId: null, sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null }
        ],
        TercerPuesto: null,
        Final: [
          { id: 'F1', hId: null, aId: null, sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null }
        ],
        swissDirectPhase: 'Cuartos',
        swissTopSeedIds: []
      },
      champion: null,
      runnerUp: null,
      quotasUsed
    };
  }

  const swissRules: SwissRules = {
    size: cfg.cupTargetSize === 24 ? 24 : 16,
    matchdays: cfg.cupTargetSize === 24 ? 6 : 4,
    twoLegged: true,
    avoidSameCountry: true
  };

  const { pots, schedule } = generateSwissSchedule(teams, swissRules, {
    randomize: options.randomize !== false
  });

  return {
    name: cfg.cupName,
    shortName: cfg.cupShortName,
    format: cfg.cupFormat,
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

function buildConfederationState(
  cfg: ConfederationConfig,
  confedIndex: number,
  options: { randomize?: boolean } = {}
): ConfederationState {
  const leagues: Record<string, RoWLeagueState> = {};
  const leagueOrder: string[] = [];

  cfg.leagues.forEach((lgCfg, lgIdx) => {
    const idOffset = (confedIndex + 1) * 10000 + (lgIdx + 1) * 100;
    const teams: RoWTeam[] = lgCfg.teams.map((seed, tIdx) => ({
      id: idOffset + tIdx + 1,
      name: seed.name,
      confed: cfg.id,
      league: lgCfg.code,
      country: lgCfg.country,
      originCountry: lgCfg.country,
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

    leagues[lgCfg.code] = {
      code: lgCfg.code,
      name: lgCfg.name,
      shortName: lgCfg.shortName,
      country: lgCfg.country,
      flagCode: lgCfg.flagCode,
      cupQuota: lgCfg.cupQuota,
      accent: lgCfg.accent,
      teams,
      schedule: generateLeagueSchedule(teams, true),
      matchday: 0,
      history: [],
      champion: null
    };
    leagueOrder.push(lgCfg.code);
  });

  return {
    id: cfg.id,
    season: 1,
    leagues,
    leagueOrder,
    cup: buildConfedCupState(cfg.id, leagues, options),
    palmares: []
  };
}

export function createDefaultRestOfWorldState(
  options: { randomize?: boolean } = {}
): RestOfWorldState {
  const confederations = {} as Record<ConfederationId, ConfederationState>;
  CONFEDERATION_CONFIGS.forEach((cfg, idx) => {
    confederations[cfg.id] = buildConfederationState(cfg, idx, options);
  });
  return {
    version: 1,
    statsVersion: ROW_STATS_VERSION,
    lastSyncedWeek: 1,
    lastSyncedSeason: 1,
    confederations
  };
}

export function simulateRoWLeagueRound(
  state: RestOfWorldState,
  confedId: ConfederationId,
  leagueCode: string,
  overrideMatch?: { homeId: number; awayId: number; sh: number; sa: number }
): RestOfWorldState {
  const confed = state.confederations[confedId];
  const league = confed?.leagues[leagueCode];
  if (!confed || !league || league.matchday >= league.schedule.length) return state;

  const teams = league.teams.map((t) => ({ ...t }));
  const roundIdx = league.matchday;
  const fixtures = league.schedule[roundIdx] || [];
  const results: RoWMatchResult[] = [];

  for (const fx of fixtures) {
    const h = teams.find((t) => t.id === fx.homeId);
    const a = teams.find((t) => t.id === fx.awayId);
    if (!h || !a) continue;
    const isOverride =
      overrideMatch &&
      overrideMatch.homeId === h.id &&
      overrideMatch.awayId === a.id;
    const { sh, sa } = isOverride
      ? { sh: overrideMatch.sh, sa: overrideMatch.sa }
      : simMatchGoals(h.opp, h.att, a.def, a.opp, a.att, h.def);
    applyMatchResultToTeams(teams, h.id, a.id, sh, sa);
    results.push({ homeId: h.id, awayId: a.id, homeName: h.name, awayName: a.name, sh, sa });
  }

  const nextMatchday = roundIdx + 1;
  const champion =
    nextMatchday >= league.schedule.length ? (sortStandings(teams)[0]?.name ?? null) : null;

  return {
    ...state,
    confederations: {
      ...state.confederations,
      [confedId]: {
        ...confed,
        leagues: {
          ...confed.leagues,
          [leagueCode]: {
            ...league,
            teams,
            matchday: nextMatchday,
            history: [{ round: nextMatchday, results }, ...league.history],
            champion
          }
        }
      }
    }
  };
}

export function simulateRoWLeagueSeason(
  state: RestOfWorldState,
  confedId: ConfederationId,
  leagueCode: string
): RestOfWorldState {
  let next = state;
  let guard = 0;
  while (
    next.confederations[confedId]?.leagues[leagueCode] &&
    next.confederations[confedId].leagues[leagueCode].matchday <
      next.confederations[confedId].leagues[leagueCode].schedule.length &&
    guard++ < 60
  ) {
    next = simulateRoWLeagueRound(next, confedId, leagueCode);
  }
  return next;
}

export function simulateAllConfedLeaguesRound(
  state: RestOfWorldState,
  confedId: ConfederationId
): RestOfWorldState {
  let next = state;
  const confed = state.confederations[confedId];
  if (!confed) return state;
  for (const code of confed.leagueOrder) {
    next = simulateRoWLeagueRound(next, confedId, code);
  }
  return next;
}

export function simulateConfedCupRound(
  state: RestOfWorldState,
  confedId: ConfederationId,
  options: { randomize?: boolean } = {}
): RestOfWorldState {
  const confed = state.confederations[confedId];
  const cup = confed?.cup;
  if (!confed || !cup || cup.phase === 'Terminado') return state;

  const setCup = (nextCup: RoWCupState): RestOfWorldState => ({
    ...state,
    confederations: {
      ...state.confederations,
      [confedId]: { ...confed, cup: nextCup }
    }
  });

  if (cup.phase === 'swiss') {
    if (cup.matchday >= cup.swissSchedule.length) {
      const bracket = generateSwissKnockoutBracket(
        { teams: cup.teams, swissRules: cup.swissRules },
        { randomize: options.randomize !== false }
      ) as RoWCupState['bracket'];
      return setCup({ ...cup, phase: 'Dieciseisavos', bracket });
    }

    const teams = cup.teams.map((t) => ({ ...t }));
    const roundIdx = cup.matchday;
    const fixtures = cup.swissSchedule[roundIdx] || [];
    const results: RoWMatchResult[] = [];

    for (const fx of fixtures) {
      const h = teams.find((t) => t.id === fx.homeId);
      const a = teams.find((t) => t.id === fx.awayId);
      if (!h || !a) continue;
      const hStats = resolveContextualStats(h, 'confederation');
      const aStats = resolveContextualStats(a, 'confederation');
      const { sh, sa } = simMatchGoals(hStats.opp, hStats.att, aStats.def, aStats.opp, aStats.att, hStats.def);
      applyMatchResultToTeams(teams, h.id, a.id, sh, sa);
      results.push({ homeId: h.id, awayId: a.id, homeName: h.name, awayName: a.name, sh, sa });
    }

    const nextMatchday = roundIdx + 1;
    const finishedSwiss = nextMatchday >= cup.swissSchedule.length;
    const bracket = finishedSwiss
      ? (generateSwissKnockoutBracket(
          { teams, swissRules: cup.swissRules },
          { randomize: options.randomize !== false }
        ) as RoWCupState['bracket'])
      : cup.bracket;

    return setCup({
      ...cup,
      teams,
      matchday: nextMatchday,
      history: [{ round: nextMatchday, results }, ...cup.history],
      phase: finishedSwiss ? 'Dieciseisavos' : 'swiss',
      bracket
    });
  }

  if (!cup.bracket) return state;
  const teamMap = new Map<number, RoWTeam>(cup.teams.map((t) => [t.id, t]));

  if (cup.phase === 'Dieciseisavos') {
    const resolved = cup.bracket.Dieciseisavos.map((tie) => resolveTie(tie, teamMap, true));
    const winners = resolved.map((t) => t.winnerId ?? null);
    const { nextMatches } = advanceSwissKnockoutAfterPlayoffs(cup.bracket, winners);
    return setCup({
      ...cup,
      phase: 'Cuartos',
      bracket: {
        ...cup.bracket,
        Dieciseisavos: resolved,
        Cuartos: nextMatches as RoWTie[]
      }
    });
  }

  if (cup.phase === 'Cuartos') {
    const resolved = cup.bracket.Cuartos.map((tie) => resolveTie(tie, teamMap, true));
    const semis: RoWTie[] = [
      { id: 'S1', hId: resolved[0]?.winnerId ?? null, aId: resolved[1]?.winnerId ?? null, sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null },
      { id: 'S2', hId: resolved[2]?.winnerId ?? null, aId: resolved[3]?.winnerId ?? null, sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null }
    ];
    return setCup({
      ...cup,
      phase: 'Semis',
      bracket: { ...cup.bracket, Cuartos: resolved, Semis: semis }
    });
  }

  if (cup.phase === 'Semis') {
    const resolved = cup.bracket.Semis.map((tie) => resolveTie(tie, teamMap, true));
    const finalTie: RoWTie[] = [
      { id: 'F1', hId: resolved[0]?.winnerId ?? null, aId: resolved[1]?.winnerId ?? null, sh: null, sa: null, sh2: null, sa2: null, penH: null, penA: null }
    ];
    return setCup({
      ...cup,
      phase: 'Final',
      bracket: { ...cup.bracket, Semis: resolved, Final: finalTie }
    });
  }

  if (cup.phase === 'Final') {
    const resolved = cup.bracket.Final.map((tie) => resolveTie(tie, teamMap, false));
    const f = resolved[0];
    const winnerId = f?.winnerId ?? null;
    const runnerUpId = winnerId == null ? null : f.hId === winnerId ? f.aId : f.hId;
    return setCup({
      ...cup,
      phase: 'Terminado',
      bracket: { ...cup.bracket, Final: resolved },
      champion: winnerId != null ? (teamMap.get(winnerId)?.name ?? null) : null,
      runnerUp: runnerUpId != null ? (teamMap.get(runnerUpId)?.name ?? null) : null
    });
  }

  return state;
}

export function simulateConfedCupToEnd(
  state: RestOfWorldState,
  confedId: ConfederationId
): RestOfWorldState {
  let next = state;
  let guard = 0;
  while (next.confederations[confedId]?.cup.phase !== 'Terminado' && guard++ < 20) {
    next = simulateConfedCupRound(next, confedId);
  }
  return next;
}

export function resetConfedSeason(
  state: RestOfWorldState,
  confedId: ConfederationId,
  options: { randomize?: boolean } = {}
): RestOfWorldState {
  const confed = state.confederations[confedId];
  if (!confed) return state;

  const leagueChampions: Record<string, string> = {};
  for (const code of confed.leagueOrder) {
    const lg = confed.leagues[code];
    if (!lg) continue;
    leagueChampions[code] = lg.champion || sortStandings(lg.teams)[0]?.name || '';
  }

  const archiveEntry: RoWSeasonArchiveEntry = {
    season: confed.season,
    cupWinner: confed.cup.champion,
    cupRunnerUp: confed.cup.runnerUp,
    leagueChampions
  };

  const nextCup = buildConfedCupState(confedId, confed.leagues, options);
  const nextLeagues: Record<string, RoWLeagueState> = {};
  for (const code of confed.leagueOrder) {
    const lg = confed.leagues[code];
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
    ...state,
    confederations: {
      ...state.confederations,
      [confedId]: {
        ...confed,
        season: confed.season + 1,
        leagues: nextLeagues,
        cup: nextCup,
        palmares: [archiveEntry, ...confed.palmares]
      }
    }
  };
}

// ============================================================
// European Attribute Equivalence (Dice Football Scale)
// European reference from getDefaultComps():
// - Big 5 Div 1 elite (Real Madrid, Arsenal, Bayern, PSG, Roma): 5/5/4 = 14
// - Miscelánea A-D top (Benfica, Porto, Galatasaray): 5/4/4 = 13
// - Big 5 Div 1 mid-table: 9–10 · bottom: 6–8
// - EU Div 2 avg: ~7.0–7.6 · EU Div 3 avg: ~5.2–5.5
// ============================================================
export interface EuropeComparisonMeta {
  total: number;
  tierLabel: string;
  shortLabel: string;
  colorCls: string;
}

export function getEuropeComparisonMeta(att: number, opp: number, def: number): EuropeComparisonMeta {
  const total = att + opp + def;
  if (total >= 11) {
    return {
      total,
      tierLabel: 'Top Big 5 EU',
      shortLabel: 'Top EU',
      colorCls: 'text-amber-200 bg-amber-500/18 border-amber-400/45'
    };
  }
  if (total >= 9) {
    return {
      total,
      tierLabel: 'Big 5 Medio EU',
      shortLabel: 'Big 5',
      colorCls: 'text-emerald-200 bg-emerald-500/18 border-emerald-400/45'
    };
  }
  if (total >= 7) {
    return {
      total,
      tierLabel: 'Div. 2 EU',
      shortLabel: 'Div. 2',
      colorCls: 'text-sky-200 bg-sky-500/18 border-sky-400/45'
    };
  }
  return {
    total,
    tierLabel: 'Div. 3 EU',
    shortLabel: 'Div. 3',
    colorCls: 'text-slate-200 bg-slate-500/20 border-slate-400/35'
  };
}

// ============================================================
// 42-Week Official Calendar Synchronization (Exact European Alignment)
// Official UEFA / League calendar (seasonCalendar.ts):
// - W1: Pretemporada (0 matches)
// - W2: Sorteo UEFA (0 matches)
// - W3 -> W40: Domestic leagues J1 -> J38
// - W7, W9, W11, W14, W16, W18: Continental League Phase
// - W24: Play-offs resolved | W30/W32: Cuartos | W34/W36: Semis
// - W38: UECL / AFC / CAF / OFC Finals | W39: UEL / Libertadores / Concachampions Finals
// - W40: All leagues conclude | W41: UCL Final | W42: World Cup Final & close
// ============================================================
export const ROW_CUP_SCHEDULE_WEEKS: Record<RoWCupState['format'], number[]> = {
  swiss24: [7, 9, 11, 14, 16, 18, 24, 32, 36, 39], // J1-J6 + Play-offs + Cuartos + Semis + Final
  swiss16: [7, 11, 14, 18, 24, 32, 36, 38],        // J1-J4 + Play-offs + Cuartos + Semis + Final
  ko8: [30, 34, 38]                                // Cuartos + Semis + Final
};

const ROW_CUP_STEP_LABELS: Record<RoWCupState['format'], string[]> = {
  swiss24: ['J1', 'J2', 'J3', 'J4', 'J5', 'J6 (Cierre)', 'Play-offs', 'Cuartos', 'Semis', 'Gran Final'],
  swiss16: ['J1', 'J2', 'J3', 'J4 (Cierre)', 'Play-offs', 'Cuartos', 'Semis', 'Gran Final'],
  ko8: ['Cuartos', 'Semis', 'Gran Final']
};

export function getCompletedCalendarWeek(rawCurrentWeek: number, isSeasonOver = false): number {
  if (isSeasonOver || rawCurrentWeek >= 43) return 42;
  return Math.min(42, Math.max(0, Math.floor(rawCurrentWeek || 1) - 1));
}

export function getLeagueExpectedRoundForWeek(totalRounds: number, completedWeek: number): number {
  if (totalRounds <= 0 || completedWeek <= 2) return 0;
  if (completedWeek >= 40) return totalRounds;
  return Math.min(totalRounds, Math.max(0, Math.round(((completedWeek - 2) / 38) * totalRounds)));
}

export function getLeagueNextScheduledWeek(league: RoWLeagueState): number | null {
  const total = league.schedule.length;
  if (total <= 0 || league.matchday >= total) return null;
  const nextRound = league.matchday + 1;
  for (let w = 3; w <= 40; w++) {
    if (getLeagueExpectedRoundForWeek(total, w) >= nextRound) return w;
  }
  return 40;
}

export function getCupExpectedStepForWeek(format: RoWCupState['format'], completedWeek: number): number {
  const schedule = ROW_CUP_SCHEDULE_WEEKS[format] || [];
  let steps = 0;
  for (const w of schedule) {
    if (completedWeek >= w) steps += 1;
  }
  return steps;
}

export function getCupCompletedSteps(cup: RoWCupState): number {
  if (cup.format === 'ko8') {
    if (cup.phase === 'Cuartos') return 0;
    if (cup.phase === 'Semis') return 1;
    if (cup.phase === 'Final') return 2;
    return 3;
  }
  const swissRounds = cup.swissSchedule.length;
  if (cup.phase === 'swiss') return Math.min(cup.matchday, swissRounds);
  if (cup.phase === 'Dieciseisavos') return swissRounds;
  if (cup.phase === 'Cuartos') return swissRounds + 1;
  if (cup.phase === 'Semis') return swissRounds + 2;
  if (cup.phase === 'Final') return swissRounds + 3;
  return swissRounds + 4;
}

export function getCupNextScheduledWeek(cup: RoWCupState): number | null {
  if (cup.phase === 'Terminado') return null;
  const schedule = ROW_CUP_SCHEDULE_WEEKS[cup.format] || [];
  const step = getCupCompletedSteps(cup);
  return schedule[step] ?? null;
}

export interface RoWWeekEventCup {
  confedId: ConfederationId;
  confedName: string;
  cupShortName: string;
  stepLabel: string;
}

export interface RoWWeekEvents {
  hasLeagueMatchday: boolean;
  activeCups: RoWWeekEventCup[];
}

export function getRoWWeekEvents(weekIndex: number): RoWWeekEvents {
  const w = Math.floor(weekIndex || 1);
  const hasLeagueMatchday = w >= 3 && w <= 40;
  const activeCups: RoWWeekEventCup[] = [];
  for (const cfg of CONFEDERATION_CONFIGS) {
    const schedule = ROW_CUP_SCHEDULE_WEEKS[cfg.cupFormat] || [];
    const idx = schedule.indexOf(w);
    if (idx !== -1) {
      activeCups.push({
        confedId: cfg.id,
        confedName: cfg.name,
        cupShortName: cfg.cupShortName,
        stepLabel: ROW_CUP_STEP_LABELS[cfg.cupFormat][idx] || `Fecha ${idx + 1}`
      });
    }
  }
  return { hasLeagueMatchday, activeCups };
}

export function isRoWStateSyncedToCalendar(
  state: RestOfWorldState,
  rawCurrentWeek: number,
  seasonNumber: number,
  isSeasonOver = false
): boolean {
  const targetSeason = Math.max(1, Math.floor(seasonNumber || 1));
  const completedWeek = getCompletedCalendarWeek(rawCurrentWeek, isSeasonOver);

  for (const confedId of CONFEDERATION_ORDER) {
    const confed = state.confederations[confedId];
    if (!confed) return false;
    if ((confed.season || 1) !== targetSeason) return false;

    for (const code of confed.leagueOrder) {
      const lg = confed.leagues[code];
      const expected = getLeagueExpectedRoundForWeek(lg.schedule.length, completedWeek);
      if (lg.matchday !== expected) return false;
    }

    const expectedCup = getCupExpectedStepForWeek(confed.cup.format, completedWeek);
    if (getCupCompletedSteps(confed.cup) !== expectedCup) return false;
  }
  return true;
}

export function isRoWStateAheadOfCalendar(
  state: RestOfWorldState,
  rawCurrentWeek: number,
  seasonNumber: number,
  isSeasonOver = false
): boolean {
  const targetSeason = Math.max(1, Math.floor(seasonNumber || 1));
  const completedWeek = getCompletedCalendarWeek(rawCurrentWeek, isSeasonOver);

  for (const confedId of CONFEDERATION_ORDER) {
    const confed = state.confederations[confedId];
    if (!confed) continue;
    if ((confed.season || 1) > targetSeason) return true;
    if ((confed.season || 1) === targetSeason) {
      for (const code of confed.leagueOrder) {
        const lg = confed.leagues[code];
        if (lg.matchday > getLeagueExpectedRoundForWeek(lg.schedule.length, completedWeek)) {
          return true;
        }
      }
      if (getCupCompletedSteps(confed.cup) > getCupExpectedStepForWeek(confed.cup.format, completedWeek)) {
        return true;
      }
    }
  }
  return false;
}

export function resetAllRoWToCalendar(
  rawCurrentWeek: number,
  seasonNumber: number,
  options: { randomize?: boolean; isSeasonOver?: boolean } = {}
): RestOfWorldState {
  const fresh = createDefaultRestOfWorldState({ randomize: options.randomize });
  const targetSeason = Math.max(1, Math.floor(seasonNumber || 1));
  const adjustedConfeds = { ...fresh.confederations };
  for (const id of CONFEDERATION_ORDER) {
    adjustedConfeds[id] = { ...adjustedConfeds[id], season: targetSeason };
  }
  return syncRestOfWorldToWeek(
    { ...fresh, confederations: adjustedConfeds, lastSyncedSeason: targetSeason },
    rawCurrentWeek,
    targetSeason,
    options
  ).state;
}

export function syncRestOfWorldToWeek(
  state: RestOfWorldState,
  rawCurrentWeek: number,
  seasonNumber: number,
  options: { randomize?: boolean; isSeasonOver?: boolean } = {}
): { state: RestOfWorldState; changed: boolean } {
  const targetSeason = Math.max(1, Math.floor(seasonNumber || 1));
  const completedWeek = getCompletedCalendarWeek(rawCurrentWeek, options.isSeasonOver);
  const displayWeek = Math.min(42, Math.max(1, Math.floor(rawCurrentWeek || 1)));

  let next = state;
  let changed = false;

  // Roll season forward for any confederation lagging behind the global calendar season
  for (const confedId of CONFEDERATION_ORDER) {
    let guard = 0;
    while ((next.confederations[confedId]?.season || 1) < targetSeason && guard++ < 25) {
      // Complete pending matches of the finishing season so palmares captures true champions
      const cState = next.confederations[confedId];
      for (const code of cState.leagueOrder) {
        if (cState.leagues[code].matchday < cState.leagues[code].schedule.length) {
          next = simulateRoWLeagueSeason(next, confedId, code);
        }
      }
      if (next.confederations[confedId].cup.phase !== 'Terminado') {
        next = simulateConfedCupToEnd(next, confedId);
      }
      next = resetConfedSeason(next, confedId, options);
      changed = true;
    }
  }

  // Advance every league & cup to match the completed official calendar week
  for (const confedId of CONFEDERATION_ORDER) {
    const confed = next.confederations[confedId];
    if (!confed) continue;

    for (const code of confed.leagueOrder) {
      const lg = next.confederations[confedId].leagues[code];
      const expectedRound = getLeagueExpectedRoundForWeek(lg.schedule.length, completedWeek);
      let guard = 0;
      while (
        next.confederations[confedId].leagues[code].matchday < expectedRound &&
        next.confederations[confedId].leagues[code].matchday < lg.schedule.length &&
        guard++ < 60
      ) {
        next = simulateRoWLeagueRound(next, confedId, code);
        changed = true;
      }
    }

    const cupFormat = next.confederations[confedId].cup.format;
    const expectedCupStep = getCupExpectedStepForWeek(cupFormat, completedWeek);
    let cupGuard = 0;
    while (
      next.confederations[confedId].cup.phase !== 'Terminado' &&
      getCupCompletedSteps(next.confederations[confedId].cup) < expectedCupStep &&
      cupGuard++ < 15
    ) {
      next = simulateConfedCupRound(next, confedId, options);
      changed = true;
    }
  }

  if (
    changed ||
    next.lastSyncedWeek !== displayWeek ||
    next.lastSyncedSeason !== targetSeason ||
    next.statsVersion !== ROW_STATS_VERSION
  ) {
    next = {
      ...next,
      statsVersion: ROW_STATS_VERSION,
      lastSyncedWeek: displayWeek,
      lastSyncedSeason: targetSeason
    };
    changed = true;
  }

  return { state: next, changed };
}

function buildSeedLookup(): Map<string, { att: number; opp: number; def: number }> {
  const map = new Map<string, { att: number; opp: number; def: number }>();
  for (const cfg of CONFEDERATION_CONFIGS) {
    for (const lg of cfg.leagues) {
      for (const team of lg.teams) {
        map.set(team.name, { att: team.att, opp: team.opp, def: team.def });
      }
    }
  }
  return map;
}

function applyCalibratedStatsIfNeeded(state: RestOfWorldState): RestOfWorldState {
  if (state.statsVersion === ROW_STATS_VERSION) return state;
  const seedMap = buildSeedLookup();
  const nextConfeds = { ...state.confederations };

  for (const confedId of CONFEDERATION_ORDER) {
    const confed = state.confederations[confedId];
    if (!confed) continue;
    const nextLeagues: Record<string, RoWLeagueState> = {};
    for (const code of confed.leagueOrder) {
      const lg = confed.leagues[code];
      nextLeagues[code] = {
        ...lg,
        teams: lg.teams.map((t) => {
          const calibrated = seedMap.get(t.name);
          return calibrated ? { ...t, ...calibrated } : t;
        })
      };
    }
    const nextCup: RoWCupState = {
      ...confed.cup,
      teams: confed.cup.teams.map((t) => {
        const calibrated = seedMap.get(t.name);
        return calibrated ? { ...t, ...calibrated } : t;
      })
    };
    nextConfeds[confedId] = { ...confed, leagues: nextLeagues, cup: nextCup };
  }

  return {
    ...state,
    statsVersion: ROW_STATS_VERSION,
    confederations: nextConfeds
  };
}

export function saveRestOfWorldState(state: RestOfWorldState): void {
  persistJsonHybrid(REST_OF_WORLD_STORAGE_KEY, state, {
    mirrorToLocalStorage: true
  });
}

function isValidRestOfWorldState(raw: any): raw is RestOfWorldState {
  return Boolean(
    raw &&
      typeof raw === 'object' &&
      raw.confederations &&
      CONFEDERATION_ORDER.every(
        (id) =>
          raw.confederations[id] &&
          raw.confederations[id].leagues &&
          raw.confederations[id].cup &&
          Array.isArray(raw.confederations[id].cup.teams)
      )
  );
}

export function loadRestOfWorldStateSync(): RestOfWorldState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(REST_OF_WORLD_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidRestOfWorldState(parsed)) return applyCalibratedStatsIfNeeded(parsed);
      }
    }
  } catch {
    // Fallback to default
  }
  return createDefaultRestOfWorldState();
}

export async function loadRestOfWorldStateAsync(): Promise<RestOfWorldState> {
  try {
    const idbRaw = await idbGet<string>(REST_OF_WORLD_STORAGE_KEY);
    if (idbRaw) {
      const parsed = JSON.parse(idbRaw);
      if (isValidRestOfWorldState(parsed)) return applyCalibratedStatsIfNeeded(parsed);
    }
  } catch {
    // Fallback to sync / legacy migration
  }
  const fresh = loadRestOfWorldStateSync();
  // Seamless migration if user already played the standalone CONCACAF save
  try {
    const legacyRaw = await idbGet<string>(CONCACAF_STORAGE_KEY);
    if (legacyRaw && !fresh.confederations.CONCACAF.palmares.length) {
      const legacy = JSON.parse(legacyRaw);
      if (legacy?.leagues?.NI?.teams && legacy?.concachampions?.teams) {
        const prevConcacaf = fresh.confederations.CONCACAF;
        if (prevConcacaf.leagues.NI.matchday === 0 && (legacy.leagues.NI.matchday > 0 || legacy.concachampions.matchday > 0)) {
          // Keep fresh normalized IDs while carrying over archived history if present
          if (Array.isArray(legacy.palmares) && legacy.palmares.length > 0) {
            fresh.confederations.CONCACAF.palmares = legacy.palmares.map((p: any) => ({
              season: p.season,
              cupWinner: p.concachampionsWinner ?? null,
              cupRunnerUp: p.concachampionsRunnerUp ?? null,
              leagueChampions: p.leagueChampions ?? {}
            }));
          }
        }
      }
    }
  } catch {
    // Ignore legacy migration errors
  }
  return fresh;
}
