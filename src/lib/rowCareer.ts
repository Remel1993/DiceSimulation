// Standalone Career Mode engine for Rest of the World (32 leagues, 310 clubs)
// Lets players manage ANY club across CONMEBOL, CONCACAF, AFC, CAF, and OFC
// with PE training upgrades, morale, objectives, interactive 1D6 match play,
// progressive confederation/CWC nerfs, trophy cabinet, and job offers.
// Persisted separately under `${APP_ID}_row_career` so European careers are untouched.

import { APP_ID, sortStandings } from './leagueEngine';
import { idbGet, persistJsonHybrid } from './idbStorage';
import {
  CONFEDERATION_MAP,
  CONFEDERATION_ORDER,
  resolveContextualStats,
  type ConfederationId,
  type RestOfWorldState,
  type RoWTeam
} from './restOfWorld';

export const ROW_CAREER_STORAGE_KEY = `${APP_ID}_row_career`;

export interface RoWCareerTrophy {
  season: number;
  title: string;
  scope: 'league' | 'cup' | 'cwc';
  clubName: string;
}

export interface RoWCareerMatchLog {
  id: string;
  season: number;
  compLabel: string;
  scope: 'league' | 'cup' | 'cwc';
  roundLabel: string;
  isHome: boolean;
  opponentName: string;
  gf: number;
  ga: number;
  outcome: 'W' | 'D' | 'L';
  peEarned: number;
  repEarned?: number;
  opponentId?: number;
  opponentColor1?: string;
  opponentColor2?: string;
  moraleRerollUsed?: boolean;
  moraleRerollSavedGoal?: boolean;
}

export interface RoWCareerState {
  version: 1;
  managerName: string;
  confedId: ConfederationId;
  leagueCode: string;
  teamId: number;
  teamName: string;
  color1: string;
  color2: string;
  season: number;
  reputation: number; // 0..100
  morale: number; // 10..100
  pe: number; // Puntos de Entrenamiento
  // Upgrades purchased in career (added to domestic base, then still subject to nerf outside league!)
  upgrades: {
    att: number;
    opp: number;
    def: number;
  };
  objective: {
    label: string;
    targetPos: number;
  };
  careerStats: {
    p: number;
    w: number;
    d: number;
    l: number;
    gf: number;
    ga: number;
  };
  trophies: RoWCareerTrophy[];
  matchLog: RoWCareerMatchLog[];
  lastSeasonCompleted: number;
  // Parity fields for real Career Mode sub-windows (optional for backwards compat)
  tactic?: { att: number; opp: number; def: number } | null;
  fatigue?: number;
  fatigueRotationActive?: boolean;
  lastFatigueEvent?: { reason?: string; delta?: number } | null;
  lastTrainedMatchday?: number;
  medicalImmunityWeeks?: number;
  activeInjury?: { attr?: 'att' | 'opp' | 'def'; label?: string; penalty?: number; weeks?: number } | null;
  boardStrictness?: 'normal' | 'exigente' | 'implacable';
  moraleTalkCooldown?: number;
  lastTalkOutcome?: string | null;
  ultimoAlientoCooldown?: number;
  traits?: string[];
  seasonHistory?: Array<{
    season: number;
    club: string;
    comp: string;
    position: number;
    pts: number;
    trophies: number;
  }>;
}

export function getRoWUpgradeCost(currentLevel: number): number {
  if (currentLevel >= 5) return 999;
  return 18 + Math.max(0, currentLevel - 1) * 14;
}

export function computeRoWObjective(leagueTeams: RoWTeam[], teamId: number): { label: string; targetPos: number } {
  const sorted = [...leagueTeams].sort((a, b) => (b.att + b.opp + b.def) - (a.att + a.opp + a.def));
  const rank = Math.max(1, sorted.findIndex((t) => t.id === teamId) + 1);
  const ratio = rank / Math.max(1, sorted.length);
  if (ratio <= 0.2) return { label: 'Ganar el título o clasificar líder', targetPos: Math.min(2, sorted.length) };
  if (ratio <= 0.45) return { label: 'Clasificar a Copa Confederacional', targetPos: Math.max(2, Math.round(sorted.length * 0.35)) };
  if (ratio <= 0.75) return { label: 'Terminar en la mitad superior', targetPos: Math.max(3, Math.ceil(sorted.length / 2)) };
  return { label: 'Evitar el fondo de la tabla', targetPos: Math.max(4, sorted.length - 2) };
}

export function createRoWCareer(params: {
  managerName: string;
  rowState: RestOfWorldState;
  confedId: ConfederationId;
  leagueCode: string;
  teamId: number;
  season?: number;
}): RoWCareerState | null {
  const league = params.rowState.confederations[params.confedId]?.leagues[params.leagueCode];
  const team = league?.teams.find((t) => t.id === params.teamId);
  if (!league || !team) return null;

  return {
    version: 1,
    managerName: params.managerName.trim() || 'Míster',
    confedId: params.confedId,
    leagueCode: params.leagueCode,
    teamId: team.id,
    teamName: team.name,
    color1: team.color1,
    color2: team.color2,
    season: params.season ?? params.rowState.confederations[params.confedId].season,
    reputation: 35,
    morale: 75,
    pe: 20, // Starting training points for first tactical boost
    upgrades: { att: 0, opp: 0, def: 0 },
    objective: computeRoWObjective(league.teams, team.id),
    careerStats: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 },
    trophies: [],
    matchLog: [],
    lastSeasonCompleted: 0
  };
}

export function getRoWCareerEffectiveStats(
  career: RoWCareerState,
  baseTeam: { att: number; opp: number; def: number; confed: ConfederationId; league: string },
  context: 'domestic' | 'confederation' | 'clubWorldCup'
) {
  const rawAtt = Math.min(5, baseTeam.att + career.upgrades.att);
  const rawOpp = Math.min(5, baseTeam.opp + career.upgrades.opp);
  const rawDef = Math.min(4, baseTeam.def + career.upgrades.def);
  const baseSum = rawAtt + rawOpp + rawDef;

  let att = rawAtt;
  let opp = rawOpp;
  let def = rawDef;

  // Apply custom tactical distribution if it matches the club's current total strength
  if (career.tactic && (career.tactic.att + career.tactic.opp + career.tactic.def) === baseSum) {
    att = Math.max(1, Math.min(5, career.tactic.att));
    opp = Math.max(1, Math.min(5, career.tactic.opp));
    def = Math.max(1, Math.min(4, career.tactic.def));
  }

  // Rotation (-1 ATT) and active injury penalty apply on domestic pitch
  if (context === 'domestic') {
    if (career.fatigueRotationActive) {
      att = Math.max(1, att - 1);
    }
    if (career.activeInjury?.attr && (career.activeInjury.penalty || 0) > 0) {
      const k = career.activeInjury.attr;
      if (k === 'att') att = Math.max(1, att - (career.activeInjury.penalty || 1));
      if (k === 'opp') opp = Math.max(1, opp - (career.activeInjury.penalty || 1));
      if (k === 'def') def = Math.max(1, def - (career.activeInjury.penalty || 1));
    }
    if ((career.fatigue ?? 0) >= 85) {
      att = Math.max(1, att - 1);
    }
  }

  const boosted = {
    att,
    opp,
    def,
    confed: baseTeam.confed,
    league: baseTeam.league
  };
  return resolveContextualStats(boosted, context);
}

export function applyRoWCareerUpgrade(
  career: RoWCareerState,
  baseTeam: RoWTeam,
  attr: 'att' | 'opp' | 'def'
): RoWCareerState | null {
  const maxCap = attr === 'def' ? 4 : 5;
  const current = baseTeam[attr] + career.upgrades[attr];
  if (current >= maxCap) return null;
  const cost = getRoWUpgradeCost(current);
  if (career.pe < cost) return null;
  return {
    ...career,
    pe: career.pe - cost,
    upgrades: {
      ...career.upgrades,
      [attr]: career.upgrades[attr] + 1
    }
  };
}

export function recordRoWCareerMatch(
  career: RoWCareerState,
  params: {
    compLabel: string;
    scope: 'league' | 'cup' | 'cwc';
    roundLabel: string;
    isHome: boolean;
    opponentName: string;
    gf: number;
    ga: number;
    opponentId?: number;
    opponentColor1?: string;
    opponentColor2?: string;
    moraleRerollUsed?: boolean;
    moraleRerollSavedGoal?: boolean;
  }
): RoWCareerState {
  const outcome: 'W' | 'D' | 'L' = params.gf > params.ga ? 'W' : params.gf < params.ga ? 'L' : 'D';
  const peEarned =
    outcome === 'W'
      ? params.scope === 'cwc' ? 14 : params.scope === 'cup' ? 10 : 6
      : outcome === 'D'
        ? params.scope === 'cwc' ? 8 : 4
        : 2;
  const moraleDelta = outcome === 'W' ? 6 : outcome === 'D' ? 1 : -5;
  const repDelta = outcome === 'W' ? (params.scope === 'cwc' ? 6 : params.scope === 'cup' ? 3 : 1) : outcome === 'L' ? -1 : 0;

  const entry: RoWCareerMatchLog = {
    id: `${career.season}_${params.scope}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    season: career.season,
    compLabel: params.compLabel,
    scope: params.scope,
    roundLabel: params.roundLabel,
    isHome: params.isHome,
    opponentName: params.opponentName,
    opponentId: params.opponentId,
    opponentColor1: params.opponentColor1,
    opponentColor2: params.opponentColor2,
    gf: params.gf,
    ga: params.ga,
    outcome,
    peEarned,
    repEarned: repDelta,
    moraleRerollUsed: Boolean(params.moraleRerollUsed),
    moraleRerollSavedGoal: Boolean(params.moraleRerollSavedGoal)
  };

  return {
    ...career,
    pe: career.pe + peEarned,
    morale: Math.max(15, Math.min(100, career.morale + moraleDelta)),
    reputation: Math.max(5, Math.min(100, career.reputation + repDelta)),
    careerStats: {
      p: career.careerStats.p + 1,
      w: career.careerStats.w + (outcome === 'W' ? 1 : 0),
      d: career.careerStats.d + (outcome === 'D' ? 1 : 0),
      l: career.careerStats.l + (outcome === 'L' ? 1 : 0),
      gf: career.careerStats.gf + params.gf,
      ga: career.careerStats.ga + params.ga
    },
    matchLog: [entry, ...career.matchLog].slice(0, 60)
  };
}

export function awardRoWCareerTrophyIfEligible(
  career: RoWCareerState,
  title: string,
  scope: 'league' | 'cup' | 'cwc'
): RoWCareerState {
  if (career.trophies.some((t) => t.season === career.season && t.scope === scope && t.title === title)) {
    return career;
  }
  return {
    ...career,
    reputation: Math.min(100, career.reputation + (scope === 'cwc' ? 15 : scope === 'cup' ? 10 : 6)),
    pe: career.pe + (scope === 'cwc' ? 30 : scope === 'cup' ? 20 : 12),
    trophies: [{ season: career.season, title, scope, clubName: career.teamName }, ...career.trophies]
  };
}

export interface RoWJobOffer {
  confedId: ConfederationId;
  confedName: string;
  leagueCode: string;
  leagueName: string;
  team: RoWTeam;
  tierDelta: number;
}

export function generateRoWJobOffers(
  career: RoWCareerState,
  rowState: RestOfWorldState
): RoWJobOffer[] {
  const offers: RoWJobOffer[] = [];
  const targetMin = 5 + Math.floor(career.reputation / 20); // higher rep -> stronger offers
  const targetMax = Math.min(12, targetMin + 3);

  for (const cid of CONFEDERATION_ORDER) {
    const confed = rowState.confederations[cid];
    if (!confed) continue;
    for (const code of confed.leagueOrder) {
      const lg = confed.leagues[code];
      if (!lg) continue;
      for (const t of lg.teams) {
        if (t.id === career.teamId) continue;
        const ovr = t.att + t.opp + t.def;
        if (ovr >= targetMin && ovr <= targetMax) {
          offers.push({
            confedId: cid,
            confedName: CONFEDERATION_MAP[cid].name,
            leagueCode: code,
            leagueName: lg.name,
            team: t,
            tierDelta: ovr - targetMin
          });
        }
      }
    }
  }

  return offers.sort(() => Math.random() - 0.5).slice(0, 4);
}

export interface EuropeanBridgeOffer {
  compId: string;
  leagueName: string;
  div: 2 | 3;
  teamId: number | string;
  teamName: string;
  color1: string;
  color2: string;
  att: number;
  opp: number;
  def: number;
  tierLabel: string;
  reason: string;
  minRep: number;
}

export function generateEuropeanBridgeOffers(
  career: RoWCareerState,
  europeanComps: any
): {
  unlocked: boolean;
  progressLabel: string;
  repPct: number;
  winsNeeded: number;
  repNeeded: number;
  offers: EuropeanBridgeOffer[];
} {
  const repNeeded = 45;
  const winsNeeded = 4;
  const winRate = career.careerStats.p > 0 ? career.careerStats.w / career.careerStats.p : 0;
  const hasTrophy = career.trophies.length >= 1;
  const unlocked =
    career.reputation >= repNeeded ||
    hasTrophy ||
    career.careerStats.w >= winsNeeded ||
    (career.careerStats.p >= 4 && winRate >= 0.55);

  const repPct = Math.min(100, Math.round((career.reputation / repNeeded) * 100));
  const progressLabel = unlocked
    ? '¡Ojeadores europeos siguiendo tu trabajo!'
    : `Rep. ${career.reputation}/${repNeeded} · Victorias ${career.careerStats.w}/${winsNeeded} · Trofeos ${career.trophies.length}/1`;

  if (!unlocked || !europeanComps || typeof europeanComps !== 'object') {
    return { unlocked, progressLabel, repPct, winsNeeded, repNeeded, offers: [] };
  }

  const allowDiv2 = career.reputation >= 58 || hasTrophy || career.trophies.length >= 2;
  const candidates: EuropeanBridgeOffer[] = [];
  const leagueIds = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'];

  for (const cid of leagueIds) {
    const lg = europeanComps[cid];
    if (!lg || lg.type !== 'league') continue;

    // 3ª División europea (equivalente real de salto desde ligas menores del mundo)
    if (Array.isArray(lg.teams3) && lg.teams3.length > 0) {
      for (const t of lg.teams3) {
        if (!t || !t.name) continue;
        candidates.push({
          compId: cid,
          leagueName: lg.name || cid,
          div: 3,
          teamId: t.id,
          teamName: t.name,
          color1: t.color1 || '#10b981',
          color2: t.color2 || '#047857',
          att: Number(t.att) || 2,
          opp: Number(t.opp) || 2,
          def: Number(t.def) || 2,
          tierLabel: '3ª Div Europea',
          reason: hasTrophy
            ? 'Tu título continental/local llamó la atención en Europa.'
            : 'Tu rendimiento regular te abre la puerta al fútbol europeo.',
          minRep: repNeeded
        });
      }
    }

    // 2ª División europea (cuando demuestras nivel con título o alta reputación)
    if (allowDiv2 && Array.isArray(lg.teams2) && lg.teams2.length > 0) {
      for (const t of lg.teams2) {
        if (!t || !t.name) continue;
        const ovr = (Number(t.att) || 2) + (Number(t.opp) || 2) + (Number(t.def) || 2);
        // Keep realistic equivalent (no direct giant club jump straight from a minor league)
        if (ovr > (career.reputation >= 72 ? 10 : 8)) continue;
        candidates.push({
          compId: cid,
          leagueName: lg.name || cid,
          div: 2,
          teamId: t.id,
          teamName: t.name,
          color1: t.color1 || '#38bdf8',
          color2: t.color2 || '#0369a1',
          att: Number(t.att) || 2,
          opp: Number(t.opp) || 3,
          def: Number(t.def) || 2,
          tierLabel: '2ª Div Europea',
          reason: hasTrophy
            ? 'Campeón en Resto del Mundo: oferta directa en 2ª División.'
            : 'Alta reputación internacional: proyecto en ascenso.',
          minRep: 58
        });
      }
    }
  }

  const div3Pool = candidates.filter((c) => c.div === 3).sort(() => Math.random() - 0.5);
  const div2Pool = candidates.filter((c) => c.div === 2).sort(() => Math.random() - 0.5);
  const picked: EuropeanBridgeOffer[] = [];
  if (allowDiv2 && div2Pool.length > 0) picked.push(div2Pool[0]);
  for (const c of div3Pool) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.teamName === c.teamName)) picked.push(c);
  }
  for (const c of div2Pool.slice(1)) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.teamName === c.teamName)) picked.push(c);
  }

  return { unlocked, progressLabel, repPct, winsNeeded, repNeeded, offers: picked };
}

export function drawRandomRoWClub(
  rowState: RestOfWorldState,
  filter?: { confedId?: ConfederationId; onlyMinor?: boolean }
): { confedId: ConfederationId; leagueCode: string; team: RoWTeam } | null {
  const pool: Array<{ confedId: ConfederationId; leagueCode: string; team: RoWTeam }> = [];
  for (const cid of CONFEDERATION_ORDER) {
    if (filter?.confedId && cid !== filter.confedId) continue;
    const confed = rowState.confederations[cid];
    for (const code of confed.leagueOrder) {
      const lg = confed.leagues[code];
      for (const t of lg.teams) {
        const ovr = t.att + t.opp + t.def;
        if (filter?.onlyMinor && ovr > 7) continue;
        pool.push({ confedId: cid, leagueCode: code, team: t });
      }
    }
  }
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getNextRoWLeagueFixture(rowState: RestOfWorldState, career: RoWCareerState) {
  const league = rowState.confederations[career.confedId]?.leagues[career.leagueCode];
  if (!league || league.matchday >= league.schedule.length) return null;
  const roundFixtures = league.schedule[league.matchday] || [];
  const fx = roundFixtures.find((f) => f.homeId === career.teamId || f.awayId === career.teamId);
  if (!fx) return null;
  const isHome = fx.homeId === career.teamId;
  const opponentId = isHome ? fx.awayId : fx.homeId;
  const opponent = league.teams.find((t) => t.id === opponentId);
  if (!opponent) return null;
  const myTeam = league.teams.find((t) => t.id === career.teamId);
  if (!myTeam) return null;
  return {
    league,
    round: league.matchday + 1,
    isHome,
    myTeam,
    opponent
  };
}

export function getRoWCareerPosition(rowState: RestOfWorldState, career: RoWCareerState): number | null {
  const league = rowState.confederations[career.confedId]?.leagues[career.leagueCode];
  if (!league) return null;
  const ranked = sortStandings(league.teams);
  const idx = ranked.findIndex((t) => t.id === career.teamId);
  return idx >= 0 ? idx + 1 : null;
}

export function saveRoWCareer(career: RoWCareerState | null): void {
  if (!career) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(ROW_CAREER_STORAGE_KEY);
      }
    } catch {}
    persistJsonHybrid(ROW_CAREER_STORAGE_KEY, null, { mirrorToLocalStorage: true });
    return;
  }
  persistJsonHybrid(ROW_CAREER_STORAGE_KEY, career, { mirrorToLocalStorage: true });
}

export function loadRoWCareerSync(): RoWCareerState | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(ROW_CAREER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && parsed.teamId && parsed.confedId && parsed.leagueCode) {
          return parsed as RoWCareerState;
        }
      }
    }
  } catch {}
  return null;
}

export async function loadRoWCareerAsync(): Promise<RoWCareerState | null> {
  try {
    const raw = await idbGet<string>(ROW_CAREER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.teamId && parsed.confedId && parsed.leagueCode) {
        return parsed as RoWCareerState;
      }
    }
  } catch {}
  return loadRoWCareerSync();
}
