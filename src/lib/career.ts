/**
 * MODO CARRERA — lógica pura basada en el GDD DiceLeague (V8 + V11 ampliado). Offline-ready.
 * Sin dependencias de React: sólo cálculo de tiers, PE, reputación,
 * objetivos, expectativas, contratos, Champions y mercado de entrenadores.
 */

import { isTransferMarketOpen, isWorldCupSeason } from './seasonCalendar';
import { LEAGUE_IDS, sortStandings } from './leagueEngine';
import { ALL_WORLD_CUP_TEAMS, type WorldCupPlayoffState } from './worldCup';
import {
  NATIONAL_CUP_CONFIGS,
  getNationalCupIdForLeague,
  hasNationalCupPrelimRound,
  ncPhaseLabel
} from './nationalCups';
import type { H2HRecord } from './h2h';
import { EUROPEAN_LEAGUE_CONFIGS, getEuropeanQuotas, getEuropeanCompetitionForRank } from './europeanQuotas';
export { generateLeagueSchedule } from './leagueEngine';
export { EUROPEAN_LEAGUE_CONFIGS, getEuropeanQuotas, getEuropeanCompetitionForRank };

export const CAREER_LEAGUE_ID = 'L7'; // Miscelánea Europea
export const CAREER_DIV = 3; // Tercera División

// Duración máxima de un contrato: al terminar hay que renovar o cambiar de aires
export const CONTRACT_SEASONS = 3;

// Plazas de clasificación europea en 1ª División (fuente única: 36 UCL + 36 UEL + 36 UECL)
export const CL_SPOTS = 4;
export const getClSpots = (compId?: string | null) => getEuropeanQuotas(compId).clQuota;
export const getUelSpots = (compId?: string | null) => getEuropeanQuotas(compId).uelQuota;
export const getUeclSpots = (compId?: string | null) => getEuropeanQuotas(compId).ueclQuota;

// Clases de liga (GDD §4)
export const LEAGUE_CLASS = {
  L1: 'A', L2: 'A', L3: 'A', L4: 'A', // Élite
  L6: 'B', L5: 'B',                   // Estratégica / consolidación
  L7: 'C', L8: 'C', L9: 'C', L10: 'C'  // Desarrollo
};

export const CLASS_INFO = {
  A: { label: 'Élite', repMult: 1.0, maxTier: 4 },
  B: { label: 'Estratégica', repMult: 0.75, maxTier: 3 },
  C: { label: 'Desarrollo', repMult: 0.5, maxTier: 2 }
};

// Tiers de clubes (GDD §5) — techos generales y filosofía
export const TIERS = {
  1: { name: 'Fondo de Tercera', caps: { att: 5, opp: 5, def: 4 }, philosophy: 'Sobrevivir, desarrollar y ascender' },
  2: { name: 'Cima de Segunda', caps: { att: 5, opp: 5, def: 4 }, philosophy: 'Luchar por ascenso y consolidarse' },
  3: { name: 'Media de Primera', caps: { att: 5, opp: 5, def: 4 }, philosophy: 'Consolidarse y competir arriba' },
  4: { name: 'Gigante de Primera', caps: { att: 5, opp: 5, def: 4 }, philosophy: 'Gestionar resultados; exigencia máxima' }
};

export const getTierDisplayName = (tier: number = 1, div: number = 3): string => {
  const t = Math.max(1, Math.min(4, Number(tier) || 1));
  if (div === 1) {
    if (t === 1) return 'Recién Ascendido';
    if (t === 2) return 'Base de Primera';
    if (t === 3) return 'Media de Primera';
    return 'Gigante de Primera';
  }
  if (div === 3) {
    if (t === 1) return 'Fondo de Tercera';
    if (t === 2) return 'Cima de Tercera';
    if (t === 3) return 'Candidato al Ascenso';
    return 'Gigante en Tercera';
  }
  if (t === 1) return 'Fondo de Segunda';
  if (t === 2) return 'Cima de Segunda';
  if (t === 3) return 'Candidato al Ascenso';
  return 'Gigante en Segunda';
};

// Costos de evolución con PE: costo del salto hacia el nivel destino (1->2: 15, 2->3: 35, 3->4: 70, 4->5: 120)
export const PE_COST = { 2: 15, 3: 35, 4: 70, 5: 120 };

export const peCostFor = (currentValue) => PE_COST[currentValue + 1] ?? 999;

export const tierOf = (team) => {
  const total = (team?.att || 0) + (team?.opp || 0) + (team?.def || 0);
  if (total >= 14) return 4;
  if (total >= 13) return 3;
  if (total >= 11) return 2;
  return 1;
};

// Límites absolutos estándar: ATT máx 5, OPP máx 5, DEF máx 4
export const MAX_SQUAD_CAPS = { att: 5, opp: 5, def: 4 };

export const tierCaps = (_tier) => MAX_SQUAD_CAPS;

export const classOf = (compId) => LEAGUE_CLASS[compId] || 'C';

export const strengthOf = (t) => (t?.att || 0) + (t?.opp || 0) + (t?.def || 0);

/** El club llegó a su techo absoluto (5-5-4): los atributos ya no pueden subir más. */
export const isSquadMaxed = (team, _tier) => {
  if (!team) return false;
  return (team.att || 0) >= MAX_SQUAD_CAPS.att &&
         (team.opp || 0) >= MAX_SQUAD_CAPS.opp &&
         (team.def || 0) >= MAX_SQUAD_CAPS.def;
};

/**
 * Costo restante para alcanzar el máximo absoluto 5-5-4
 */
export const remainingUpgradeCost = (team, _tier) => {
  if (!team) return 0;
  let total = 0;
  ['att', 'opp', 'def'].forEach(attr => {
    for (let v = team[attr] || 0; v < MAX_SQUAD_CAPS[attr]; v++) total += peCostFor(v);
  });
  return total;
};

/**
 * Acumulación libre de PE sin tope artificial restrictivo
 */
export const capPE = (pe, _team, _tier) => Math.max(0, pe);

/**
 * Plus de reputación al firmar por un club mayor: el mercado premia dar el
 * salto, no saltar de banquillo en banquillo. Máximo 15 puntos.
 */
export const signingRepBonus = ({ fromTier = 1, toTier = 1, fromStrength = 0, toStrength = 0 } = {}) => {
  const tierStep = (toTier || 1) - (fromTier || 1);
  if (tierStep <= 0) return 0;
  const strengthStep = Math.max(0, (toStrength || 0) - (fromStrength || 0));
  const bonus = tierStep * 8 + Math.min(6, strengthStep * 1.5);
  return clampRep(Math.min(15, bonus));
};


// Bandas de reputación (GDD §26)
export const REPUTATION_BANDS = [
  { min: 0, max: 20, nextMin: 20, label: 'Desconocido', desc: 'Clubes Tier 1 y proyectos modestos' },
  { min: 20, max: 40, nextMin: 40, label: 'Prometedor', desc: 'Clubes Tier 1 y Tier 2 de clase C/B' },
  { min: 40, max: 60, nextMin: 60, label: 'Consolidado', desc: 'Tier 2 y Tier 3 de clase B' },
  { min: 60, max: 70, nextMin: 70, label: 'Reconocido', desc: 'Clase A media y Tier 3' },
  { min: 70, max: 100, nextMin: 100, label: 'Élite mundial', desc: 'Clase A y gigantes Tier 4' }
];

export const repBand = (rep: number = 0) => {
  const r = typeof rep === 'number' ? rep : 0;
  if (r >= 70) return REPUTATION_BANDS[4];
  if (r >= 60) return REPUTATION_BANDS[3];
  if (r >= 40) return REPUTATION_BANDS[2];
  if (r >= 20) return REPUTATION_BANDS[1];
  return REPUTATION_BANDS[0];
};

export const clampRep = (v) => Math.max(0, Math.min(100, Math.round(v * 10) / 10));

// Distribuciones tácticas permitidas (GDD §6): mismo total, techos del tier
export const tacticalOptions = (base, tier) => {
  const total = (base?.att || 0) + (base?.opp || 0) + (base?.def || 0);
  const caps = tierCaps(tier);
  const min = 1;
  const out = [];
  for (let att = min; att <= caps.att; att++) {
    for (let opp = min; opp <= caps.opp; opp++) {
      const def = total - att - opp;
      if (def < min || def > caps.def) continue;
      out.push({ att, opp, def });
    }
  }
  return out.sort((a, b) => b.att - a.att || b.opp - a.opp);
};

export const sameDist = (a, b) => !!a && !!b && a.att === b.att && a.opp === b.opp && a.def === b.def;

// PE por resultado (escalado por fuerza propia y del rival para frenar acumulación en equipos élite)
export const peForResult = (result: string, ownStrength?: number, rivalStrength?: number): number => {
  if (result !== 'W' && result !== 'D') return 0;
  if (typeof ownStrength !== 'number' || !Number.isFinite(ownStrength) || ownStrength <= 0) {
    return result === 'W' ? 3 : 1;
  }
  const hasRival = typeof rivalStrength === 'number' && Number.isFinite(rivalStrength) && rivalStrength > 0;
  const gap = hasRival ? rivalStrength - ownStrength : 0;

  if (ownStrength <= 9) {
    return result === 'W' ? 3 : 1;
  }
  if (ownStrength <= 11) {
    if (result === 'W') return gap >= 1 ? 3 : 2;
    return 1;
  }
  if (ownStrength === 12) {
    if (result === 'W') return gap >= 0 ? 2 : 1;
    return gap >= 1 ? 1 : 0;
  }
  if (ownStrength === 13) {
    if (result === 'W') return gap >= 0 ? 2 : 1;
    return 0;
  }
  // Fuerza >= 14 (plantilla al máximo 5-5-4): +1 PE sólo al ganar ante rivales fuertes (>= 12)
  if (result === 'W') return hasRival && rivalStrength >= 12 ? 1 : 0;
  return 0;
};

// PE obtenido en entrenamiento semanal 1D6 escalado por fuerza del plantel
export const trainingDrillPeForStrength = (die: number, ownStrength?: number): number => {
  const s = typeof ownStrength === 'number' && Number.isFinite(ownStrength) && ownStrength > 0 ? ownStrength : 0;
  if (s >= 14) return 0;
  if (s >= 12) return die === 1 ? 1 : 0;
  if (s === 11) return die === 1 ? 2 : 0;
  return die === 1 ? 2 : die === 2 ? 1 : 0;
};

// Escala de premios de PE al cierre de temporada según fuerza del plantel
export const scaleSeasonPeByStrength = (basePe: number, ownStrength?: number): number => {
  if (!basePe || basePe <= 0) return 0;
  if (typeof ownStrength !== 'number' || !Number.isFinite(ownStrength) || ownStrength <= 0) return basePe;
  if (ownStrength >= 14) return 0;
  if (ownStrength === 13) return Math.round(basePe * 0.5);
  if (ownStrength === 12) return Math.round(basePe * 0.75);
  return basePe;
};

// Reputación por partido con contexto de rival y exigencia progresiva
export const repForMatch = (result, ownStrength, rivalStrength, coachRep = 10) => {
  const gap = (rivalStrength || 0) - (ownStrength || 0); // >0 rival superior, <0 rival inferior
  const roundRep = (v: number) => Math.round(v * 10) / 10;

  // 1. Exigencia de Élite (85-100 de reputación)
  if (coachRep >= 85) {
    if (result === 'W') {
      return gap >= 2 ? 0.5 : gap > 0 ? 0.3 : 0.15;
    }
    if (result === 'D') {
      if (gap >= 2) return 0.1;
      if (gap >= 0) return -0.8;
      return roundRep(Math.max(-2.5, -1.0 + gap * 0.4));
    }
    if (gap >= 2) return -1.4;
    if (gap >= 0) return -2.4;
    return roundRep(Math.max(-5.0, -3.2 + gap * 0.5));
  }

  // 2. Exigencia Alta (60-84 de reputación)
  if (coachRep >= 60) {
    if (result === 'W') {
      return roundRep(0.45 + Math.max(0, Math.min(0.55, gap * 0.15)));
    }
    if (result === 'D') {
      if (gap >= 2) return 0.25;
      if (gap >= 0) return 0;
      return roundRep(Math.max(-1.6, -0.4 + gap * 0.3));
    }
    if (gap >= 2) return -0.7;
    if (gap >= 0) return -1.5;
    return roundRep(Math.max(-3.6, -1.8 + gap * 0.45));
  }

  // 3. Comportamiento estándar (0-59 de reputación) con castigo claro ante tropiezos inesperados
  if (result === 'W') {
    return roundRep(0.55 + Math.max(0, Math.min(0.65, gap * 0.15)));
  }
  if (result === 'D') {
    if (gap >= 1) return roundRep(Math.min(0.4, 0.2 + gap * 0.05));
    if (gap === 0) return 0.05;
    return roundRep(Math.max(-1.2, -0.3 + gap * 0.25));
  }
  if (gap >= 2) return -0.5;
  if (gap >= 0) return -1.1;
  return roundRep(Math.max(-3.0, -1.3 + gap * 0.4));
};

// Objetivos por Tier (GDD §12) — evaluados sobre 20 equipos (3 ascensos / 3 descensos)
const OBJECTIVES = {
  1: [
    { from: 1, to: 3, rep: 25, pe: 60, note: 'Ascenso directo a Tier 2 / 1ª División', promote: true },
    { from: 4, to: 10, rep: 10, pe: 30, note: 'Temporada notable' },
    { from: 11, to: 15, rep: 3, pe: 15, note: 'Objetivo cumplido' },
    { from: 16, to: 17, rep: -12, pe: 5, note: 'Temporada preocupante; directiva inquieta', riskFire: true },
    { from: 18, to: 20, rep: -24, pe: 0, note: 'Zona de descenso; despido seguro', fire: true }
  ],
  2: [
    { from: 1, to: 3, rep: 25, pe: 60, note: 'Ascenso directo a 1ª División (Top 3)', promote: true },
    { from: 4, to: 10, rep: 5, pe: 20, note: 'Objetivo cumplido' },
    { from: 11, to: 14, rep: -8, pe: 5, note: 'Temporada por debajo de lo esperado' },
    { from: 15, to: 17, rep: -16, pe: 0, note: 'Temporada decepcionante; puesto en riesgo', riskFire: true },
    { from: 18, to: 20, rep: -26, pe: 0, note: 'Zona de descenso; despido seguro', fire: true }
  ],
  3: [
    { from: 1, to: 4, rep: 20, pe: 50, note: 'Gran temporada (Puestos Champions)', promote: true },
    { from: 5, to: 11, rep: 5, pe: 20, note: 'Objetivo cumplido' },
    { from: 12, to: 17, rep: -18, pe: 0, note: 'Temporada preocupante; directiva exige resultados', riskFire: true },
    { from: 18, to: 20, rep: -30, pe: 0, note: 'Descenso a 2ª División; despido seguro', fire: true }
  ],
  4: [
    { from: 1, to: 1, rep: 25, pe: 0, note: 'Campeón: exigencia cumplida' },
    { from: 2, to: 4, rep: 3, pe: 0, note: 'Aceptable (Zona Champions)' },
    { from: 5, to: 8, rep: -20, pe: 0, note: 'Crisis deportiva; despido probable', riskFire: true },
    { from: 9, to: 20, rep: -32, pe: 0, note: 'Fracaso rotundo en club gigante; despido seguro', fire: true }
  ]
};

export const objectiveFor = (
  tier: number,
  position: number,
  context?: { div?: number; expected?: number; totalTeams?: number }
) => {
  const safeTier = tier || 1;
  const totalTeams = context?.totalTeams || 20;
  const relegationStart = Math.max(2, totalTeams - 2);
  const isFirstDiv = context?.div === 1;
  const expected = context?.expected;

  // Estilo Football Manager: en 1ª División (o con expectativa baja), salvar el descenso (15º-17º) con un Tier 1 es objetivo cumplido, no riesgo de despido
  if (safeTier === 1 && position >= 15 && position < relegationStart && (isFirstDiv || (typeof expected === 'number' && expected >= 14))) {
    return {
      from: 15,
      to: relegationStart - 1,
      rep: 4,
      pe: 15,
      note: 'Permanencia conseguida en la categoría'
    };
  }

  // En Tier 2 con expectativa baja/media-baja en 1ª División, cumplir cerca de la expectativa no activa riesgo automático
  if (safeTier === 2 && isFirstDiv && position >= 15 && position < relegationStart && typeof expected === 'number' && expected >= 13 && position <= expected + 1) {
    return {
      from: 15,
      to: relegationStart - 1,
      rep: -2,
      pe: 10,
      note: 'Permanencia ajustada dentro de lo esperado'
    };
  }

  const table = OBJECTIVES[safeTier] || OBJECTIVES[1];
  return table.find(r => position >= r.from && position <= r.to) || table[table.length - 1];
};

// Posición esperada (GDD §17): prestigio del club dentro de su división
export const expectedPosition = (teams, teamId) => {
  const ranked = [...(teams || [])].sort((a, b) => {
    const diff = strengthOf(b) - strengthOf(a);
    if (diff !== 0) return diff;
    const idA = Number(a?.id);
    const idB = Number(b?.id);
    if (Number.isFinite(idA) && Number.isFinite(idB) && idA !== idB) return idA - idB;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });
  const idx = ranked.findIndex(t => t.id === teamId);
  return idx < 0 ? Math.ceil((teams?.length || 20) / 2) : idx + 1;
};

// Detección de rendimiento inesperado (GDD §16)
export const readPerformance = (position, expected) => {
  const diff = expected - position; // >0 mejor de lo esperado
  if (diff >= 8) return { key: 'milagro', label: 'Sorpresa mayúscula', detail: 'Muy por encima de lo esperado', score: 3 };
  if (diff >= 4) return { key: 'sobresaliente', label: 'Rendimiento sobresaliente', detail: 'Por encima de lo esperado', score: 2 };
  if (diff >= 2) return { key: 'destacado', label: 'Actuación destacada', detail: 'Ligeramente por encima', score: 1 };
  if (diff <= -8) return { key: 'crisis', label: 'Crisis deportiva', detail: 'Muy por debajo de lo esperado', score: -3 };
  if (diff <= -4) return { key: 'decepcion', label: 'Temporada decepcionante', detail: 'Por debajo de lo esperado', score: -2 };
  if (diff <= -2) return { key: 'flojo', label: 'Rendimiento flojo', detail: 'Ligeramente por debajo', score: -1 };
  return { key: 'normal', label: 'Rendimiento esperado', detail: 'Dentro de lo previsto', score: 0 };
};

/* ============================ OBJETIVOS DE TEMPORADA ============================
 * Tres objetivos aterrizados a la realidad del club: se calculan desde la posición
 * esperada por presupuesto, los partidos realmente jugados y la reputación actual.
 * Si el club puede pelear Champions, se añade un objetivo extra.
 */
/* ============================ OBJETIVOS DE TEMPORADA ============================
 * Objetivos de temporada estilo FIFA / PES:
 * 1) Éxito Nacional (Posición de Liga adaptada a Tier, División y Expectativa)
 * 2) Rendimiento y Victorias (Ritmo de victorias exigido por la directiva)
 * 3) Desarrollo de Plantilla (Entrenamiento, evolución de atributos y acumulación de PEs)
 * 4) Prestigio del Mánager (Reputación técnica y confianza institucional)
 * 5) Éxito Continental (Si disputa la UEFA Champions League global)
 */

export interface SeasonObjectiveItem {
  key: string;
  category: 'Éxito Nacional' | 'Copa Nacional' | 'Rendimiento' | 'Desarrollo' | 'Prestigio' | 'Continental';
  priority: 'Crítica' | 'Muy Alta' | 'Alta' | 'Media';
  label: string;
  detail: string;
  done: boolean;
  progress: number; // 0 - 100
  currentValue: string | number;
  targetValue: string | number;
  status: 'completed' | 'on_track' | 'at_risk' | 'failed';
  statusLabel: string;
  extra?: boolean;
  rewardPe?: number;
  rewardRep?: number;
}

/** Calcula los 3 a 5 objetivos exigidos por un club al firmar contrato */
export const getContractObjectivesForTeam = ({
  team,
  div = 1,
  tier = 1,
  totalTeams = 20,
  coachRep = 10,
  totalRounds = 38,
  compId = null
}: {
  team?: any;
  div?: number;
  tier?: number;
  totalTeams?: number;
  coachRep?: number;
  totalRounds?: number;
  compId?: string | null;
}) => {
  const size = totalTeams || 20;
  const tTier = tier || (team ? tierOf(team) : 1);
  const rounds = totalRounds || (size - 1) * 2;

  // 1. Objetivo de Liga
  let leagueLabel = 'Asegurar la permanencia en la categoría';
  let leaguePriority: 'Crítica' | 'Muy Alta' | 'Alta' | 'Media' = 'Alta';
  let leagueTargetPos = size - 3; // 17º

  if (div === 2 || div === 3) {
    const nextDivName = div === 3 ? '2ª División' : '1ª División';
    if (tTier >= 2) {
      leagueLabel = `Lograr el ascenso directo a ${nextDivName} (Top 3)`;
      leaguePriority = 'Crítica';
      leagueTargetPos = 3;
    } else {
      leagueLabel = 'Finalizar en la mitad superior de la tabla (Top 10)';
      leaguePriority = 'Alta';
      leagueTargetPos = Math.min(10, Math.ceil(size / 2));
    }
  } else {
    if (tTier >= 4) {
      leagueLabel = 'Conquistar el título de Campeón de Liga (1º)';
      leaguePriority = 'Crítica';
      leagueTargetPos = 1;
    } else if (tTier === 3) {
      leagueLabel = 'Clasificar a la UEFA Champions League (Top 4)';
      leaguePriority = 'Muy Alta';
      leagueTargetPos = 4;
    } else if (tTier === 2) {
      leagueLabel = 'Pelear puestos europeos / Mitad alta (Top 6)';
      leaguePriority = 'Alta';
      leagueTargetPos = 6;
    } else {
      leagueLabel = 'Evitar el descenso y consolidar la permanencia (17º o mejor)';
      leaguePriority = 'Crítica';
      leagueTargetPos = size - 3;
    }
  }

  // 2. Objetivo de Victorias
  const winRate = leagueTargetPos <= 1 ? 0.62 : leagueTargetPos <= 4 ? 0.50 : leagueTargetPos <= 8 ? 0.38 : 0.28;
  const winTarget = Math.max(4, Math.round(rounds * winRate));

  // 3. Objetivo de Desarrollo (PEs / Entrenamiento ajustado por fuerza del tier)
  const peTarget = tTier >= 4 ? 8 : tTier === 3 ? 14 : tTier === 2 ? 15 : 12;

  // 4. Objetivo de Reputación
  const isCeilingRep = (coachRep || 10) >= 96;
  const repTarget = isCeilingRep
    ? 95
    : clampRep(Math.min(100, Math.max((coachRep || 10) + (tTier >= 3 ? 4 : 6), tTier * 20)));

  const resolvedNcId = compId && compId !== 'C2' ? getNationalCupIdForLeague(compId) : null;
  const ncContractObj = resolvedNcId
    ? (() => {
        const ncTarget = getNationalCupObjectiveTarget({ tier: tTier, div, ncId: resolvedNcId });
        return {
          key: 'nationalCup',
          category: 'Copa Nacional',
          priority: ncTarget.priority,
          label: ncTarget.label,
          detail: ncTarget.detail,
          targetValue: ncTarget.targetValue,
          done: false
        };
      })()
    : null;

  return [
    {
      key: 'position',
      category: 'Éxito Nacional',
      priority: leaguePriority,
      label: leagueLabel,
      detail: `Exigencia de la directiva: puesto ${leagueTargetPos}º o superior`,
      targetValue: `${leagueTargetPos}º`,
      done: false
    },
    ...(ncContractObj ? [ncContractObj] : []),
    {
      key: 'wins',
      category: 'Rendimiento',
      priority: 'Alta',
      label: `Alcanzar ${winTarget} victorias en la liga`,
      detail: `Promedio mínimo de victorias en ${rounds} jornadas`,
      targetValue: `${winTarget} triunfos`,
      done: false
    },
    {
      key: 'development',
      category: 'Desarrollo',
      priority: 'Media',
      label: tTier >= 4
        ? `Gestión de plantilla (generar ${peTarget} PE)`
        : `Evolucionar la plantilla (generar ${peTarget} PE)`,
      detail: 'Mejora y gestión mediante entrenamientos y partidos de la temporada',
      targetValue: `${peTarget} PE`,
      done: false
    },
    {
      key: 'reputation',
      category: 'Prestigio',
      priority: 'Alta',
      label: isCeilingRep
        ? `Mantener estatus de élite (${repTarget}+ pts)`
        : `Alcanzar ${repTarget} pts de reputación de mánager`,
      detail: 'Consolidar la jerarquía técnica en el banquillo',
      targetValue: isCeilingRep ? `${repTarget}+ pts` : `${repTarget} pts`,
      done: false
    }
  ];
};

export const seasonObjectives = ({
  tier = 1, div = 1, position = null, expected = 10, wins = 0, draws = 0, played = 0, totalRounds = 0,
  reputation = 10, pe = 0, total = 20,
  clQualified = false, clPhase = null, clChampion = false, clEliminated = false,
  droppedToUel = false, uelQualified = false, uelPhase = null, uelChampion = false, uelEliminated = false,
  ueclQualified = false, ueclPhase = null, ueclChampion = false, ueclEliminated = false,
  ncInfo = null,
  career = null, compId = null
}: any = {}) => {
  const size = total || 20;
  const exp = Math.max(1, Math.min(size, expected || Math.ceil(size / 2)));
  const rounds = totalRounds || Math.max(played, (size - 1) * 2);

  // Derivaciones seguras para UEL/UECL/Champions
  const isDroppedToUel = droppedToUel ?? career?.droppedToUel ?? false;
  const isUelQualified = uelQualified ?? career?.uelQualified ?? false;
  const currentUelPhase = uelPhase ?? career?.uelPhase ?? null;
  const isUelChampion = uelChampion ?? career?.uelChampion ?? false;
  const isUelEliminated = uelEliminated ?? career?.uelEliminated ?? false;
  const isUeclQualified = ueclQualified ?? career?.ueclQualified ?? false;
  const currentUeclPhase = ueclPhase ?? career?.ueclPhase ?? null;
  const isUeclChampion = ueclChampion ?? career?.ueclChampion ?? false;
  const isUeclEliminated = ueclEliminated ?? career?.ueclEliminated ?? false;

  // 1) Posición de liga: adaptada a la realidad del club
  let posTarget: number;
  let posPriority: 'Crítica' | 'Muy Alta' | 'Alta' | 'Media' = 'Alta';
  let posLabel = '';

  if (div === 2 || div === 3) {
    const nextDivName = div === 3 ? '2ª División' : '1ª División';
    if (tier >= 2) {
      posTarget = 3;
      posPriority = 'Crítica';
      posLabel = `Lograr el ascenso directo a ${nextDivName} (Top 3)`;
    } else {
      posTarget = Math.max(1, Math.min(10, exp - 1));
      posPriority = 'Alta';
      posLabel = `Terminar entre los ${posTarget} primeros`;
    }
  } else {
    if (tier >= 4) {
      posTarget = 1;
      posPriority = 'Crítica';
      posLabel = 'Conquistar el título de Campeón de Liga (1º)';
    } else if (tier === 3) {
      posTarget = 4;
      posPriority = 'Muy Alta';
      posLabel = 'Clasificar a la UEFA Champions League (Top 4)';
    } else if (tier === 2) {
      posTarget = exp >= 13
        ? Math.min(size - 3, Math.max(10, exp - 1))
        : Math.max(4, Math.min(9, exp - 1));
      posPriority = exp >= 13 ? 'Alta' : 'Alta';
      posLabel = posTarget <= 7
        ? `Pelear puestos europeos / Mitad alta (Top ${posTarget})`
        : posTarget <= 12
          ? `Consolidar mitad de tabla (Top ${posTarget})`
          : `Asegurar la permanencia con margen (${posTarget}º o mejor)`;
    } else {
      posTarget = Math.min(size - 3, Math.max(13, exp));
      posPriority = 'Crítica';
      posLabel = `Evitar el descenso y lograr la permanencia (${posTarget}º o mejor)`;
    }
  }

  // Progreso y estado de Liga
  const isPosDone = played > 0 && !!position && position <= posTarget;
  let posStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
  let posStatusLabel = 'En Camino';

  if (!played) {
    posStatus = 'on_track';
    posStatusLabel = 'Por Iniciar';
  } else if (isPosDone) {
    posStatus = played >= rounds ? 'completed' : 'on_track';
    posStatusLabel = played >= rounds ? 'Cumplido' : 'En Puestos';
  } else {
    const diff = position - posTarget;
    if (played >= rounds) {
      posStatus = 'failed';
      posStatusLabel = 'No Cumplido';
    } else if (diff <= 2) {
      posStatus = 'at_risk';
      posStatusLabel = 'A tiro';
    } else {
      posStatus = 'at_risk';
      posStatusLabel = 'En Riesgo';
    }
  }

  const posProgress = !played || !position
    ? 50
    : Math.max(0, Math.min(100, Math.round(((size - position + 1) / (size - posTarget + 1)) * 100)));

  // 2) Victorias: ritmo exigido por la directiva (proporcional al objetivo real)
  const winRate = posTarget <= 1 ? 0.62 : posTarget <= 4 ? 0.50 : posTarget <= 8 ? 0.38 : posTarget <= 12 ? 0.32 : 0.25;
  const winTarget = Math.max(4, Math.round(rounds * winRate));
  const isWinDone = wins >= winTarget;
  const winProgress = Math.min(100, Math.round((wins / winTarget) * 100));

  let winStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
  let winStatusLabel = 'En Progreso';
  if (isWinDone) {
    winStatus = 'completed';
    winStatusLabel = 'Cumplido';
  } else if (played >= rounds) {
    winStatus = 'failed';
    winStatusLabel = 'No Alcanzado';
  } else {
    const projectedWins = played > 0 ? (wins / played) * rounds : 0;
    if (played < 6 || projectedWins >= winTarget) {
      winStatus = 'on_track';
      winStatusLabel = `${wins}/${winTarget} W`;
    } else {
      winStatus = 'at_risk';
      winStatusLabel = 'Ritmo Bajo';
    }
  }

  // 3) Desarrollo de Plantilla (PE generados exclusivamente en la temporada en curso, sin arrastrar saldo previo)
  const ownStrengthEst = career?.baseDist
    ? (career.baseDist.att || 0) + (career.baseDist.opp || 0) + (career.baseDist.def || 0)
    : (tier >= 4 ? 14 : tier === 3 ? 13 : tier === 2 ? 11 : 9);
  const peTarget = ownStrengthEst >= 14 ? 6 : tier >= 4 ? 12 : tier === 3 ? 14 : tier === 2 ? 15 : 10;
  const seasonLogPe = Array.isArray(career?.seasonLog)
    ? career.seasonLog.reduce((acc: number, entry: any) => acc + Math.max(0, Number(entry?.pe) || 0), 0)
    : 0;
  const hasExplicitSeasonPe = typeof career?.seasonPeEarned === 'number' && Number.isFinite(career.seasonPeEarned);
  const hasSeasonLog = Array.isArray(career?.seasonLog) && career.seasonLog.length > 0;
  const estimatedSeasonPE = hasExplicitSeasonPe
    ? Math.max(0, career.seasonPeEarned, seasonLogPe)
    : hasSeasonLog
      ? seasonLogPe
      : played === 0
        ? 0
        : Math.max(0, wins * peForResult('W', ownStrengthEst) + draws * peForResult('D', ownStrengthEst));
  const isPeDone = estimatedSeasonPE >= peTarget;
  const peProgress = Math.min(100, Math.round((estimatedSeasonPE / Math.max(1, peTarget)) * 100));

  let peStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
  let peStatusLabel = 'En Progreso';
  if (isPeDone) {
    peStatus = 'completed';
    peStatusLabel = 'Cumplido';
  } else if (played >= rounds && estimatedSeasonPE < peTarget) {
    peStatus = 'failed';
    peStatusLabel = 'Insuficiente';
  } else {
    const expectedPePace = rounds > 0 ? (played / rounds) * peTarget * 0.75 : 0;
    peStatus = (played < 10 || estimatedSeasonPE >= Math.min(peTarget * 0.5, expectedPePace)) ? 'on_track' : 'at_risk';
    peStatusLabel = `${estimatedSeasonPE}/${peTarget} PE`;
  }

  // 4) Reputación del Mánager: se ancla a la reputación inicial; en techo (96+) exige sostener prestigio hasta el cierre
  const baseRep = career?.seasonStartReputation ?? Math.max(10, (reputation || 10) - Math.round(wins * 0.3));
  const isCeilingRep = baseRep >= 96;
  const repIncrement = tier >= 3 ? 4 : 6;
  const repMaintainFloor = 95;
  const repTarget = isCeilingRep ? repMaintainFloor : clampRep(Math.min(100, baseRep + repIncrement));
  const isRepDone = isCeilingRep
    ? (played >= rounds && (reputation || 0) >= repMaintainFloor)
    : (reputation || 0) >= repTarget;
  const repProgress = isCeilingRep
    ? ((reputation || 0) >= repMaintainFloor
        ? (played >= rounds ? 100 : Math.min(95, Math.max(50, Math.round((played / Math.max(1, rounds)) * 95))))
        : Math.max(10, Math.round(((reputation || 10) / repMaintainFloor) * 90)))
    : Math.min(100, Math.max(10, Math.round(((reputation || 10) / Math.max(1, repTarget)) * 100)));

  let repStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
  let repStatusLabel = 'En Progreso';
  if (isRepDone) {
    repStatus = 'completed';
    repStatusLabel = 'Cumplido';
  } else if (played >= rounds) {
    repStatus = 'failed';
    repStatusLabel = `${reputation || 0}/${repTarget} pts`;
  } else if (isCeilingRep) {
    repStatus = (reputation || 0) >= repMaintainFloor ? 'on_track' : 'at_risk';
    repStatusLabel = (reputation || 0) >= repMaintainFloor ? 'Élite Sostenida' : `${reputation || 0}/${repMaintainFloor} pts`;
  } else {
    const midSeasonMark = Math.max(12, Math.round(rounds * 0.45));
    repStatus = ((reputation || 0) >= repTarget - 2 || (played < midSeasonMark && (reputation || 0) >= baseRep - 1))
      ? 'on_track'
      : 'at_risk';
    repStatusLabel = `${reputation || 0}/${repTarget} pts`;
  }

  const items: SeasonObjectiveItem[] = [
    {
      key: 'position',
      category: 'Éxito Nacional',
      priority: posPriority,
      label: posLabel,
      detail: played && position ? `Marchas ${position}º de ${size} (Objetivo: ${posTarget}º o mejor)` : `Objetivo inicial: ${posTarget}º de ${size}`,
      done: isPosDone,
      progress: posProgress,
      currentValue: played && position ? `${position}º` : '—',
      targetValue: `${posTarget}º`,
      status: posStatus,
      statusLabel: posStatusLabel
    },
    {
      key: 'wins',
      category: 'Rendimiento',
      priority: 'Alta',
      label: `Ganar al menos ${winTarget} partidos de liga`,
      detail: `Llevas ${wins} victorias de ${winTarget} exigidas en ${played}/${rounds} jornadas`,
      done: isWinDone,
      progress: winProgress,
      currentValue: `${wins} W`,
      targetValue: `${winTarget} W`,
      status: winStatus,
      statusLabel: winStatusLabel
    },
    {
      key: 'development',
      category: 'Desarrollo',
      priority: 'Media',
      label: ownStrengthEst >= 14
        ? `Gestión de plantilla: generar ${peTarget} PE`
        : `Desarrollo de plantilla: generar ${peTarget} PE`,
      detail: `Llevas ${estimatedSeasonPE} PE generados esta temporada`,
      done: isPeDone,
      progress: peProgress,
      currentValue: `${estimatedSeasonPE} PE`,
      targetValue: `${peTarget} PE`,
      status: peStatus,
      statusLabel: peStatusLabel
    },
    {
      key: 'reputation',
      category: 'Prestigio',
      priority: 'Alta',
      label: isCeilingRep
        ? `Mantener estatus de élite (${repMaintainFloor}+ pts)`
        : `Elevar la reputación técnica a ${repTarget} pts`,
      detail: isCeilingRep
        ? `Reputación actual: ${reputation} pts (Exigencia de cierre: ${repMaintainFloor}+ pts)`
        : `Reputación actual del mánager: ${reputation} pts (Meta: ${repTarget} pts)`,
      done: isRepDone,
      progress: repProgress,
      currentValue: `${reputation} pts`,
      targetValue: isCeilingRep ? `${repMaintainFloor}+ pts` : `${repTarget} pts`,
      status: repStatus,
      statusLabel: repStatusLabel
    }
  ];

  // 5) Objetivo Continental (UEFA Champions League o reclasificación a UEFA Europa League)
  if (clQualified && !isDroppedToUel) {
    const clTarget = getChampionsObjectiveTarget(tier);
    const targetRank = CL_PHASE_ORDER.indexOf(clTarget.targetPhase);
    const currentRank = CL_PHASE_ORDER.indexOf(clPhase || 'groups');

    let clDone = false;
    let clProgress = 20;
    let clStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
    let clStatusLabel = 'En Carrera';

    if (clChampion) {
      clDone = true;
      clProgress = 100;
      clStatus = 'completed';
      clStatusLabel = '🏆 ¡Campeón de Europa!';
    } else if (clEliminated) {
      if (currentRank >= targetRank) {
        clDone = true;
        clProgress = 100;
        clStatus = 'completed';
        clStatusLabel = 'Objetivo Cumplido';
      } else {
        clDone = false;
        clProgress = Math.max(10, Math.round((currentRank / (targetRank || 1)) * 80));
        clStatus = 'failed';
        clStatusLabel = '❌ Eliminado';
      }
    } else {
      // Sigue vivo en competición
      if (currentRank >= targetRank) {
        clDone = true;
        clProgress = 100;
        clStatus = 'completed';
        clStatusLabel = 'Objetivo Alcanzado';
      } else {
        clDone = false;
        clProgress = Math.max(20, Math.min(90, Math.round(((currentRank + 1) / (targetRank + 1)) * 90)));
        clStatus = 'on_track';
        clStatusLabel = `En ${clPhaseLabel(clPhase)}`;
      }
    }

    items.push({
      key: 'champions',
      category: 'Continental',
      priority: tier >= 4 ? 'Crítica' : 'Muy Alta',
      extra: false,
      label: clTarget.label,
      detail: clChampion
        ? '🏆 ¡Hito histórico: Campeón de la UEFA Champions League!'
        : clEliminated
          ? `Eliminado en ${clPhaseLabel(clPhase)} (Exigencia: ${clTarget.targetValue})`
          : `${clTarget.detail} · Fase actual: ${clPhaseLabel(clPhase)}`,
      done: clDone,
      progress: clProgress,
      currentValue: clChampion ? 'Campeón' : clEliminated ? `Eliminado (${clPhaseLabel(clPhase)})` : clPhaseLabel(clPhase),
      targetValue: clTarget.targetValue,
      status: clStatus,
      statusLabel: clStatusLabel,
      rewardPe: clTarget.pe,
      rewardRep: clTarget.rep
    });
  } else if (isDroppedToUel || (isUelQualified && !clQualified)) {
    const uelTarget = getEuropaLeagueObjectiveTarget(tier, isDroppedToUel);
    const targetRank = UEL_PHASE_ORDER.indexOf(uelTarget.targetPhase);
    const currentRank = UEL_PHASE_ORDER.indexOf(currentUelPhase || 'Dieciseisavos');

    let uelDone = false;
    let uelProgress = 25;
    let uelStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
    let uelStatusLabel = 'En Carrera (UEL)';

    if (isUelChampion) {
      uelDone = true;
      uelProgress = 100;
      uelStatus = 'completed';
      uelStatusLabel = '🏆 ¡Campeón de Europa League!';
    } else if (isUelEliminated) {
      if (currentRank >= targetRank) {
        uelDone = true;
        uelProgress = 100;
        uelStatus = 'completed';
        uelStatusLabel = 'Objetivo Cumplido';
      } else {
        uelDone = false;
        uelProgress = Math.max(15, Math.round((currentRank / (targetRank || 1)) * 80));
        uelStatus = 'failed';
        uelStatusLabel = '❌ Eliminado en UEL';
      }
    } else {
      if (currentRank >= targetRank) {
        uelDone = true;
        uelProgress = 100;
        uelStatus = 'completed';
        uelStatusLabel = 'Objetivo Alcanzado';
      } else {
        uelDone = false;
        uelProgress = Math.max(25, Math.min(90, Math.round(((currentRank + 1) / (targetRank + 1)) * 90)));
        uelStatus = 'on_track';
        uelStatusLabel = `En ${uelPhaseLabel(currentUelPhase)}`;
      }
    }

    items.push({
      key: isDroppedToUel ? 'europaLeagueRepescado' : 'europaLeague',
      category: 'Continental',
      priority: tier >= 4 ? 'Muy Alta' : 'Alta',
      extra: false,
      label: uelTarget.label,
      detail: isUelChampion
        ? '🏆 ¡Hito continental: Campeón de la UEFA Europa League!'
        : isUelEliminated
          ? `Eliminado en ${uelPhaseLabel(currentUelPhase)} (Exigencia: ${uelTarget.targetValue})`
          : `${uelTarget.detail} · Fase actual: ${uelPhaseLabel(currentUelPhase)}`,
      done: uelDone,
      progress: uelProgress,
      currentValue: isUelChampion ? 'Campeón UEL' : isUelEliminated ? `Eliminado (${uelPhaseLabel(currentUelPhase)})` : uelPhaseLabel(currentUelPhase),
      targetValue: uelTarget.targetValue,
      status: uelStatus,
      statusLabel: uelStatusLabel,
      rewardPe: uelTarget.pe,
      rewardRep: uelTarget.rep
    });
  } else if (isUeclQualified && !clQualified && !isUelQualified) {
    const ueclTarget = getConferenceLeagueObjectiveTarget(tier);
    const targetRank = UECL_PHASE_ORDER.indexOf(ueclTarget.targetPhase);
    const currentRank = Math.max(0, UECL_PHASE_ORDER.indexOf(currentUeclPhase || 'swiss'));

    let ueclDone = false;
    let ueclProgress = 25;
    let ueclStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
    let ueclStatusLabel = 'En Carrera (UECL)';

    if (isUeclChampion) {
      ueclDone = true;
      ueclProgress = 100;
      ueclStatus = 'completed';
      ueclStatusLabel = '🏆 ¡Campeón de Conference League!';
    } else if (isUeclEliminated) {
      if (currentRank >= targetRank) {
        ueclDone = true;
        ueclProgress = 100;
        ueclStatus = 'completed';
        ueclStatusLabel = 'Objetivo Cumplido';
      } else {
        ueclDone = false;
        ueclProgress = Math.max(15, Math.round((currentRank / (targetRank || 1)) * 80));
        ueclStatus = 'failed';
        ueclStatusLabel = '❌ Eliminado en UECL';
      }
    } else {
      if (currentRank >= targetRank) {
        ueclDone = true;
        ueclProgress = 100;
        ueclStatus = 'completed';
        ueclStatusLabel = 'Objetivo Alcanzado';
      } else {
        ueclDone = false;
        ueclProgress = Math.max(25, Math.min(90, Math.round(((currentRank + 1) / (targetRank + 1)) * 90)));
        ueclStatus = 'on_track';
        ueclStatusLabel = `En ${ueclPhaseLabel(currentUeclPhase)}`;
      }
    }

    items.push({
      key: 'conferenceLeague',
      category: 'Continental',
      priority: tier >= 4 ? 'Muy Alta' : 'Alta',
      extra: false,
      label: ueclTarget.label,
      detail: isUeclChampion
        ? '🏆 ¡Hito continental: Campeón de la UEFA Conference League!'
        : isUeclEliminated
          ? `Eliminado en ${ueclPhaseLabel(currentUeclPhase)} (Exigencia: ${ueclTarget.targetValue})`
          : `${ueclTarget.detail} · Fase actual: ${ueclPhaseLabel(currentUeclPhase)}`,
      done: ueclDone,
      progress: ueclProgress,
      currentValue: isUeclChampion ? 'Campeón UECL' : isUeclEliminated ? `Eliminado (${ueclPhaseLabel(currentUeclPhase)})` : ueclPhaseLabel(currentUeclPhase),
      targetValue: ueclTarget.targetValue,
      status: ueclStatus,
      statusLabel: ueclStatusLabel,
      rewardPe: ueclTarget.pe,
      rewardRep: ueclTarget.rep
    });
  } else if (div === 1 && tier >= 3) {
    const spots = getClSpots(compId || career?.compId);
    const isClSpot = played > 0 && !!position && position <= spots;
    const isFailed = played >= rounds && !isClSpot;
    items.push({
      key: 'championsSpot',
      category: 'Continental',
      priority: 'Muy Alta',
      extra: true,
      label: `Clasificar a UEFA Champions League (Top ${spots})`,
      detail: played && position ? `Marchas ${position}º (Plazas Champions: 1º al ${spots}º)` : `Exigencia: Top ${spots} de la liga`,
      done: isClSpot,
      progress: !played || !position ? 40 : Math.max(0, Math.min(100, Math.round(((size - position + 1) / (size - spots + 1)) * 100))),
      currentValue: played && position ? `${position}º` : '—',
      targetValue: `Top ${spots}`,
      status: isClSpot ? 'on_track' : isFailed ? 'failed' : 'at_risk',
      statusLabel: isClSpot ? 'En Champions' : isFailed ? 'No Clasificado' : 'Fuera de Zona'
    });
  }

  // 6) Objetivo de Copa Nacional (si el club participa en la copa doméstica de su país)
  const effectiveCompId = compId || career?.compId || null;
  if (effectiveCompId !== 'C2' && ncInfo && !ncInfo.notQualified) {
    const resolvedNcId = getNationalCupIdForLeague(effectiveCompId);
    const ncTarget = getNationalCupObjectiveTarget({
      tier,
      div,
      compName: ncInfo.compName,
      ncId: resolvedNcId
    });
    const targetRank = NC_PHASE_ORDER.indexOf(ncTarget.targetPhase);
    const resolveNcPhaseKey = (phaseOrLabel?: string | null): string => {
      if (!phaseOrLabel) return 'PrimeraRonda';
      if (NC_PHASE_ORDER.includes(phaseOrLabel)) return phaseOrLabel;
      const normalized = phaseOrLabel.toLowerCase();
      if (normalized.includes('prelim')) return 'RondaPreliminar';
      if (normalized.includes('primera')) return 'PrimeraRonda';
      if (normalized.includes('dieciseis')) return 'Dieciseisavos';
      if (normalized.includes('octav')) return 'Octavos';
      if (normalized.includes('cuart')) return 'Cuartos';
      if (normalized.includes('semi')) return 'Semis';
      if (normalized.includes('final')) return 'Final';
      return 'PrimeraRonda';
    };
    const isChamp = Boolean(ncInfo.champion);
    const isRunnerUp = Boolean(ncInfo.runnerUp);
    const isElim = Boolean(ncInfo.eliminated) && !isChamp;
    const hasBye = Boolean(ncInfo.hasByeThisRound);
    const activePhaseKey = isElim
      ? (ncInfo.eliminatedPhaseKey || (ncInfo.eliminatedPhase ? resolveNcPhaseKey(ncInfo.eliminatedPhase) : (ncInfo.phase === 'Terminado' ? 'PrimeraRonda' : (ncInfo.phase || 'PrimeraRonda'))))
      : hasBye
        ? (ncInfo.phase || 'PrimeraRonda')
        : (ncInfo.phase || ncInfo.exemptUntilPhase || 'PrimeraRonda');
    const currentRank = Math.max(0, NC_PHASE_ORDER.indexOf(activePhaseKey));
    const phaseText = ncInfo.phaseLabel || ncPhaseLabel(activePhaseKey);
    const elimPhaseText = ncInfo.eliminatedPhase || phaseText;

    let ncDone = false;
    let ncProgress = 25;
    let ncStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = 'on_track';
    let ncStatusLabel = 'En Carrera';

    if (isChamp) {
      ncDone = true;
      ncProgress = 100;
      ncStatus = 'completed';
      ncStatusLabel = '🏆 ¡Campeón!';
    } else if (isElim) {
      if (!ncTarget.requireTitle && currentRank >= targetRank) {
        ncDone = true;
        ncProgress = 100;
        ncStatus = 'completed';
        ncStatusLabel = 'Objetivo Cumplido';
      } else {
        ncDone = false;
        ncProgress = isRunnerUp
          ? 85
          : Math.max(10, Math.round((currentRank / Math.max(1, targetRank)) * 80));
        ncStatus = 'failed';
        ncStatusLabel = isRunnerUp ? '🥈 Subcampeón' : '❌ Eliminado';
      }
    } else if (!ncTarget.requireTitle && !hasBye && currentRank >= targetRank) {
      ncDone = true;
      ncProgress = 100;
      ncStatus = 'completed';
      ncStatusLabel = 'Objetivo Alcanzado';
    } else {
      ncDone = false;
      ncProgress = hasBye
        ? 30
        : Math.max(20, Math.min(90, Math.round(((currentRank + 1) / Math.max(1, targetRank + 1)) * 90)));
      ncStatus = 'on_track';
      ncStatusLabel = hasBye
        ? `Exento → ${ncPhaseLabel(ncInfo.exemptUntilPhase || 'Dieciseisavos')}`
        : `En ${phaseText}`;
    }

    items.push({
      key: 'nationalCup',
      category: 'Copa Nacional',
      priority: ncTarget.priority,
      extra: false,
      label: ncTarget.label,
      detail: isChamp
        ? `🏆 ¡Hito histórico: Campeón de ${ncTarget.cupName}!`
        : isElim
          ? `${isRunnerUp ? 'Subcampeón en la Gran Final' : `Eliminado en ${elimPhaseText}`} (Meta: ${ncTarget.targetValue})`
          : hasBye
            ? `${ncTarget.detail} · Debutas en ${ncPhaseLabel(ncInfo.exemptUntilPhase || 'Dieciseisavos')}`
            : `${ncTarget.detail} · Ronda actual: ${phaseText}`,
      done: ncDone,
      progress: ncProgress,
      currentValue: isChamp
        ? 'Campeón'
        : isRunnerUp
          ? 'Subcampeón'
          : isElim
            ? `Eliminado (${elimPhaseText})`
            : hasBye
              ? `Exento (${ncPhaseLabel(ncInfo.exemptUntilPhase || 'Dieciseisavos')})`
              : phaseText,
      targetValue: ncTarget.targetValue,
      status: ncStatus,
      statusLabel: ncStatusLabel,
      rewardPe: ncTarget.pe,
      rewardRep: ncTarget.rep
    });
  }

  return items;
};

export type BoardStrictness = 'normal' | 'exigente' | 'implacable';

export interface ActiveBoardUltimatum {
  id: string;
  issuedAtMatchday: number;
  matchesTotal: number;
  matchesLeft: number;
  targetPoints: number;
  pointsEarned: number;
  startConfidence: number;
  reason: string;
  results: ('W' | 'D' | 'L')[];
}

export interface UltimatumModalData {
  id: string;
  kind: 'issued' | 'passed';
  season: number;
  matchday: number;
  teamName: string;
  compName?: string;
  div?: number;
  tier?: number;
  color1?: string;
  color2?: string;
  isFlag?: boolean;
  position: number;
  expected?: number;
  boardConfidenceScore: number;
  previousBoardConfidenceScore?: number;
  matchesTotal: number;
  targetPoints: number;
  pointsEarned: number;
  results?: ('W' | 'D' | 'L')[];
  reason: string;
}

export const BOARD_STRICTNESS_OPTIONS: {
  id: BoardStrictness;
  label: string;
  shortDesc: string;
}[] = [
  { id: 'normal', label: 'Normal', shortDesc: 'Paciente · Más margen inicial y ultimátums de 4 partidos' },
  { id: 'exigente', label: 'Exigente', shortDesc: 'Estilo Football Manager · Evalúa tier, expectativa y racha real' },
  { id: 'implacable', label: 'Implacable', shortDesc: 'Paciencia mínima · Exigencia máxima ante tropiezos' }
];

export const getBoardStrictnessProfile = (strictness?: string | null) => {
  if (strictness === 'normal') {
    return {
      id: 'normal' as BoardStrictness,
      penaltyScale: 0.72,
      minMatchesForUltimatum: 8,
      minMatchesForDirectFire: 11,
      ultimatumThreshold: 30,
      collapseThreshold: 12,
      lossStreakFire: 7,
      lossStreakMaxConf: 34,
      winlessUltimatum: 8,
      ultimatumMatches: 4,
      targetPointsByTier: [3, 4, 5, 6],
      fireChanceOffset: -0.18,
      repCushionScale: 1.25,
      earlyAtRiskScale: 0.25
    };
  }
  if (strictness === 'implacable') {
    return {
      id: 'implacable' as BoardStrictness,
      penaltyScale: 1.22,
      minMatchesForUltimatum: 6,
      minMatchesForDirectFire: 8,
      ultimatumThreshold: 44,
      collapseThreshold: 24,
      lossStreakFire: 4,
      lossStreakMaxConf: 48,
      winlessUltimatum: 5,
      ultimatumMatches: 3,
      targetPointsByTier: [4, 5, 6, 7],
      fireChanceOffset: 0.15,
      repCushionScale: 0.5,
      earlyAtRiskScale: 0.75
    };
  }
  return {
    id: 'exigente' as BoardStrictness,
    penaltyScale: 0.92,
    minMatchesForUltimatum: 6,
    minMatchesForDirectFire: 8,
    ultimatumThreshold: 35,
    collapseThreshold: 16,
    lossStreakFire: 5,
    lossStreakMaxConf: 40,
    winlessUltimatum: 6,
    ultimatumMatches: 3,
    targetPointsByTier: [3, 4, 5, 6],
    fireChanceOffset: 0,
    repCushionScale: 1.0,
    earlyAtRiskScale: 0.4
  };
};

export const getMatchesManagedAtClub = (career: any, played: number = 0, season?: number): number => {
  const safePlayed = Math.max(0, Number(played) || 0);
  if (!career) return safePlayed;
  const joinedMatchday = typeof career.joinedMatchday === 'number' ? career.joinedMatchday : null;
  const joinedSeason = typeof career.joinedSeason === 'number' ? career.joinedSeason : null;
  const sameSeason = joinedSeason == null || season == null || joinedSeason === season;
  if (joinedMatchday !== null && joinedMatchday > 0 && sameSeason) {
    return Math.max(0, safePlayed - joinedMatchday);
  }
  if (season != null && career.transferredInSeason === season && Array.isArray(career.seasonLog)) {
    const leagueEntries = career.seasonLog.filter((l: any) => l && !l.isChampions && !l.isEuropaLeague && !l.isUel && !l.isNationalCup && !l.isNc && !l.isWorldCup);
    return Math.min(safePlayed, leagueEntries.length);
  }
  return safePlayed;
};


export const describeBoardConfidenceScore = (
  rawScore: number,
  completedCount: number = 0,
  totalCount: number = 1
) => {
  const score = Math.max(5, Math.min(99, Math.round(rawScore)));
  let label = 'Estable';
  let color = 'emerald';
  let badge = 'Confianza Plena';

  if (score >= 85) {
    label = 'Excelente';
    color = 'emerald';
    badge = 'Muy Satisfecha';
  } else if (score >= 70) {
    label = 'Buena';
    color = 'sky';
    badge = 'Satisfecha';
  } else if (score >= 50) {
    label = 'Aceptable';
    color = 'amber';
    badge = 'Bajo Observación';
  } else if (score >= 30) {
    label = 'En Peligro';
    color = 'red';
    badge = 'Puesto en Riesgo';
  } else {
    label = 'Crítica';
    color = 'red';
    badge = 'Al Borde del Cese';
  }

  return {
    score,
    label,
    color,
    badge,
    completedCount,
    totalCount
  };
};

/** Calcula la Confianza de la Directiva (5% a 99%) estilo Football Manager según tier, expectativa, reputación y racha */
export const calculateBoardConfidence = ({
  objectives = [],
  performanceScore = 0,
  badStreak = 0,
  reputation = 10,
  tier = 1,
  seasonLog = [],
  position = null,
  expected = null,
  totalTeams = 20,
  played = 0,
  matchesManaged,
  boardStrictness = 'exigente',
  ultimatumCooldownUntilMatchday = 0,
  morale = 60,
  boardMoraleMomentum = 0,
  totalRounds = 38
}: {
  objectives?: any[];
  performanceScore?: number;
  badStreak?: number;
  reputation?: number;
  tier?: number;
  seasonLog?: any[];
  position?: number | null;
  expected?: number | null;
  totalTeams?: number;
  played?: number;
  matchesManaged?: number;
  boardStrictness?: BoardStrictness | string;
  ultimatumCooldownUntilMatchday?: number;
  morale?: number;
  boardMoraleMomentum?: number;
  totalRounds?: number;
}) => {
  const profile = getBoardStrictnessProfile(boardStrictness);
  const scalePenalty = (val: number) => Math.round(val * profile.penaltyScale);
  const roundsRef = Math.max(18, totalRounds || ((totalTeams || 20) - 1) * 2);
  const seasonProgress = Math.max(0, Math.min(1, (played || 0) / roundsRef));

  const hasMidSeasonSettlingIn = typeof matchesManaged === 'number' && played > 0 && matchesManaged < played;
  const isSettlingIn = hasMidSeasonSettlingIn && matchesManaged < 6;
  const inheritedWeight = !hasMidSeasonSettlingIn
    ? 1
    : matchesManaged < 6
    ? 0
    : matchesManaged < 10
    ? (matchesManaged - 5) / 5
    : 1;

  let baseScore = 68;

  // Rendimiento de objetivos (en FM, los objetivos secundarios/largo plazo no hunden la confianza en el arranque)
  const coreObjs = objectives.filter(o => !o.extra);
  const total = coreObjs.length || 1;
  const completed = coreObjs.filter(o => o.done || o.status === 'completed').length;
  const onTrack = coreObjs.filter(o => o.status === 'on_track').length;
  const isPrimaryObj = (o: any) => o.key === 'position' || o.key === 'league' || o.key === 'wc_phase' || o.key === 'cl' || o.key === 'uel';
  const primaryAtRisk = coreObjs.filter(o => o.status === 'at_risk' && isPrimaryObj(o)).length;
  const secondaryAtRisk = coreObjs.filter(o => o.status === 'at_risk' && !isPrimaryObj(o)).length;
  const failed = coreObjs.filter(o => o.status === 'failed').length;

  const primaryRiskWeight = (played > 0 && played < 9 && profile.id !== 'implacable') ? 0.6 : 1;
  const secondaryRiskWeight = played === 0 || seasonProgress < 0.34
    ? profile.earlyAtRiskScale
    : seasonProgress < 0.65
      ? Math.max(profile.earlyAtRiskScale, 0.72)
      : 1;

  const objPenalty = (primaryAtRisk * 7 * primaryRiskWeight) + (secondaryAtRisk * 5 * secondaryRiskWeight) + (failed * 16);
  baseScore += (completed * 8) + (onTrack * 2) - Math.round(scalePenalty(objPenalty) * inheritedWeight);

  // Rendimiento respecto a expectativa de plantilla
  baseScore += performanceScore >= 0
    ? (performanceScore * 6)
    : Math.round(scalePenalty(performanceScore * 6) * inheritedWeight);

  // Contexto FM: cumplir o superar la expectativa de plantilla protege al técnico incluso en ligas difíciles
  const relegationStart = Math.max(2, (totalTeams || 20) - 2);
  const isMeetingExpectation = typeof position === 'number' && typeof expected === 'number' && position <= expected && played >= 4;
  const isSurvivalClub = tier === 1 || (typeof expected === 'number' && expected >= relegationStart - 2);
  if (isMeetingExpectation) {
    baseScore += tier <= 2 ? 3 : 2;
  }

  // Crédito por reputación del mánager respecto al prestigio/tier del club (FM Boardroom Credibility)
  const tierRepBaseline = tier >= 4 ? 75 : tier === 3 ? 55 : tier === 2 ? 35 : 15;
  const repSurplus = (reputation || 10) - tierRepBaseline;
  if (repSurplus >= 15) {
    const repBonus = repSurplus >= 30 ? 5 : 3;
    baseScore += Math.round(repBonus * profile.repCushionScale);
  } else if (tier >= 3 && repSurplus <= -20 && performanceScore < 0) {
    baseScore -= Math.round(scalePenalty(3) * inheritedWeight);
  }

  // Racha histórica de malas temporadas
  if (badStreak >= 3) baseScore -= Math.round(scalePenalty(20) * inheritedWeight);
  else if (badStreak >= 2) baseScore -= Math.round(scalePenalty(12) * inheritedWeight);
  else if (badStreak === 1) baseScore -= Math.round(scalePenalty(5) * inheritedWeight);

  // Racha en vivo de partidos de liga (derrotas consecutivas y partidos sin ganar)
  const leagueLog = Array.isArray(seasonLog)
    ? seasonLog.filter((l: any) => l && !l.isChampions && !l.isEuropaLeague && !l.isUel && !l.isNationalCup && !l.isNc && !l.isWorldCup)
    : [];
  let consecutiveLosses = 0;
  let consecutiveWinless = 0;
  for (const item of leagueLog) {
    if (item.result === 'L') consecutiveLosses += 1;
    else break;
  }
  for (const item of leagueLog) {
    if (item.result === 'L' || item.result === 'D') consecutiveWinless += 1;
    else break;
  }
  const recentSix = leagueLog.slice(0, 6);
  const recentWins = recentSix.filter((l: any) => l.result === 'W').length;

  // En clubes humildes que cumplen o superan expectativa fuera del descenso, la junta amortigua la racha negativa
  const streakDampener = (isSurvivalClub && isMeetingExpectation && (typeof position !== 'number' || position < relegationStart))
    ? 0.65
    : 1;

  if (consecutiveLosses >= 5) baseScore -= Math.round(scalePenalty(26) * streakDampener);
  else if (consecutiveLosses >= 4) baseScore -= Math.round(scalePenalty(18) * streakDampener);
  else if (consecutiveLosses >= 3) baseScore -= Math.round(scalePenalty(11) * streakDampener);
  else if (consecutiveLosses === 2) baseScore -= Math.round(scalePenalty(5) * streakDampener);

  // Castigar rachas largas sin ganar aunque se intercalen empates
  if (consecutiveWinless >= 8) baseScore -= Math.round(scalePenalty(18) * streakDampener);
  else if (consecutiveWinless >= 6) baseScore -= Math.round(scalePenalty(13) * streakDampener);
  else if (consecutiveWinless >= 4 && consecutiveLosses < 4) baseScore -= Math.round(scalePenalty(7) * streakDampener);

  if (leagueLog.length >= 6 && recentWins === 0 && consecutiveWinless < 6) {
    baseScore -= Math.round(scalePenalty(6) * streakDampener);
  }
  if (recentWins >= 3 && consecutiveLosses === 0) baseScore += 4;

  // Presión por zona de descenso o desvío severo en tabla tras arranque de temporada (ajustado por expectativa real)
  if (played >= 6 && typeof position === 'number' && inheritedWeight > 0) {
    if (position >= relegationStart) {
      const expectedInDanger = typeof expected === 'number' && expected >= relegationStart - 1;
      const relPen = expectedInDanger ? 4 : 14;
      baseScore -= Math.round(scalePenalty(relPen) * inheritedWeight);
    }
    if (typeof expected === 'number' && position - expected >= 5) {
      baseScore -= Math.round(scalePenalty(10) * inheritedWeight);
    } else if (typeof expected === 'number' && position - expected >= 3 && played >= 10) {
      baseScore -= Math.round(scalePenalty(5) * inheritedWeight);
    }
  }

  // Exigencia adicional por jerarquía del club
  if (tier >= 4 && performanceScore < 0) baseScore -= Math.round(scalePenalty(12) * inheritedWeight);
  else if (tier === 3 && performanceScore <= -2) baseScore -= Math.round(scalePenalty(8) * inheritedWeight);
  if (tier >= 4 && played >= 6 && typeof position === 'number' && position >= 5 && inheritedWeight > 0) {
    baseScore -= Math.round(scalePenalty(position >= 8 ? 10 : 6) * inheritedWeight);
  }

  // Respaldo institucional tras superar un ultimátum (reflejado de forma idéntica en panel y modal)
  if (played > 0 && ultimatumCooldownUntilMatchday > 0 && played <= ultimatumCooldownUntilMatchday) {
    baseScore += 6;
  }

  // Pulso del vestuario (euforia sostenida >=90% da +4; moral alta +2; crisis presiona a la junta)
  if (typeof morale === 'number') {
    if (morale >= 90) baseScore += 4;
    else if (morale >= 65) baseScore += 2;
    else if (morale < 20) baseScore -= scalePenalty(4);
  }
  if (typeof boardMoraleMomentum === 'number' && boardMoraleMomentum !== 0) {
    baseScore += Math.max(-4, Math.min(4, Math.round(boardMoraleMomentum)));
  }

  const minScore = isSettlingIn ? 55 : 5;
  const score = Math.max(minScore, Math.min(99, Math.round(baseScore)));

  return describeBoardConfidenceScore(score, completed, total);
};

/**
 * Fuente única de verdad para Objetivos y Confianza de la Directiva (Panel, Ultimátum, Despido y Balance).
 * Garantiza paridad exacta entre la interfaz del club y cualquier aviso oficial de la junta.
 */
export const resolveCareerBoardState = ({
  career,
  teams = [],
  team = null,
  position,
  expected,
  reputation,
  pe,
  seasonLog,
  played,
  totalRounds,
  season,
  clInfo = null,
  uelInfo = null,
  ueclInfo = null,
  ncInfo = null,
  wcInfo = null,
  clQualified,
  uelQualified,
  ueclQualified,
  ultimatumCooldownUntilMatchday,
  respectFrozenDismissal = false
}: {
  career: any;
  teams?: any[];
  team?: any;
  position?: number | null;
  expected?: number;
  reputation?: number;
  pe?: number;
  seasonLog?: any[];
  played?: number;
  totalRounds?: number;
  season?: number;
  clInfo?: any;
  uelInfo?: any;
  ueclInfo?: any;
  ncInfo?: any;
  wcInfo?: any;
  clQualified?: boolean;
  uelQualified?: boolean;
  ueclQualified?: boolean;
  ultimatumCooldownUntilMatchday?: number;
  respectFrozenDismissal?: boolean;
}) => {
  const resolvedTeam = team || (teams || []).find((t: any) => t?.id === career?.teamId) || null;
  const totalTeams = teams?.length || 20;
  const resolvedExpected = typeof expected === 'number' ? expected : expectedPosition(teams, resolvedTeam?.id ?? career?.teamId);
  const resolvedPosition = (typeof position === 'number' && position > 0) ? position : resolvedExpected;
  const resolvedLog = seasonLog ?? career?.seasonLog ?? [];
  const leagueOnlyLog = Array.isArray(resolvedLog)
    ? resolvedLog.filter((l: any) => l && !l.isChampions && !l.isEuropaLeague && !l.isUel && !l.isConferenceLeague && !l.isUecl && !l.isNationalCup && !l.isNc && !l.isWorldCup)
    : [];
  const resolvedPlayed = typeof played === 'number' ? played : (resolvedTeam?.p ?? leagueOnlyLog.length);
  const resolvedWins = resolvedTeam?.w ?? leagueOnlyLog.filter((l: any) => l.result === 'W').length;
  const resolvedDraws = resolvedTeam?.d ?? leagueOnlyLog.filter((l: any) => l.result === 'D').length;
  const resolvedRounds = (typeof totalRounds === 'number' && totalRounds > 0)
    ? totalRounds
    : Math.max(0, (totalTeams - 1) * 2);
  const resolvedTier = career?.tier || 1;
  const resolvedRep = reputation ?? career?.reputation ?? 10;
  const resolvedPe = pe ?? career?.pe ?? 0;
  const resolvedStrictness = (career?.boardStrictness || 'exigente') as BoardStrictness;
  const resolvedCooldown = ultimatumCooldownUntilMatchday ?? career?.ultimatumCooldownUntilMatchday ?? 0;

  if (career?.compId === 'C2') {
    const activeWcInfo = wcInfo ?? clInfo;
    const wcOnlyLog = Array.isArray(resolvedLog)
      ? resolvedLog.filter((l: any) => l && l.isWorldCup)
      : [];
    const wcMatchesPlayed = resolvedTeam?.p ?? wcOnlyLog.length;
    const wcWins = resolvedTeam?.w ?? wcOnlyLog.filter((l: any) => l.result === 'W').length;
    const wcDraws = resolvedTeam?.d ?? wcOnlyLog.filter((l: any) => l.result === 'D').length;
    const wcLosses = resolvedTeam?.l ?? wcOnlyLog.filter((l: any) => l.result === 'L').length;

    const wcOrder = ['groups', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'];
    const isWcChampion = Boolean(activeWcInfo?.champion);
    const isWcEliminated = Boolean(activeWcInfo?.eliminated) && !isWcChampion;
    const reachedPhase = isWcChampion ? 'Final' : (activeWcInfo?.phase || 'groups');
    const reachedRank = Math.max(0, wcOrder.indexOf(reachedPhase));
    const targetRank = resolvedTier >= 4 ? 3 : resolvedTier === 3 ? 2 : resolvedTier === 2 ? 1 : 0;

    const targetLabel = resolvedTier >= 4
      ? 'Alcanzar Semifinales / Título Mundial'
      : resolvedTier === 3
        ? 'Alcanzar Cuartos de Final del Mundial'
        : resolvedTier === 2
          ? 'Superar la Fase de Grupos (Octavos)'
          : 'Competir y sumar puntos en Fase de Grupos';
    const winGoal = resolvedTier >= 4 ? 4 : resolvedTier === 3 ? 3 : resolvedTier === 2 ? 2 : 1;
    const baseWcRep = career?.seasonStartReputation ?? resolvedRep;
    const isWcCeilingRep = baseWcRep >= 96;
    const repGoal = isWcCeilingRep ? 95 : clampRep(Math.min(100, baseWcRep + 4));

    const phaseObjDone = isWcChampion || (resolvedTier >= 2
      ? reachedRank >= targetRank
      : (reachedRank >= 1 || wcWins >= 1));
    const phaseProgress = phaseObjDone
      ? 100
      : isWcEliminated
        ? Math.max(10, Math.round((reachedRank / Math.max(1, targetRank)) * 75))
        : targetRank > 0
          ? Math.max(15, Math.min(90, Math.round(((reachedRank + 0.5) / (targetRank + 0.5)) * 85)))
          : (wcMatchesPlayed > 0 ? Math.min(85, wcMatchesPlayed * 25) : 15);
    const phaseStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = phaseObjDone
      ? 'completed'
      : isWcEliminated
        ? 'failed'
        : 'on_track';
    const currentPhaseText = activeWcInfo?.phaseLabel || wcPhaseLabel(reachedPhase);
    const phaseStatusLabel = isWcChampion
      ? 'Campeón'
      : phaseObjDone
        ? 'Objetivo Cumplido'
        : isWcEliminated
          ? 'Eliminado'
          : (wcMatchesPlayed > 0 || reachedRank > 0 ? currentPhaseText : 'En Torneo');

    const winsDone = wcWins >= winGoal;
    const winsStatus: 'completed' | 'on_track' | 'at_risk' | 'failed' = winsDone
      ? 'completed'
      : isWcEliminated
        ? 'failed'
        : 'on_track';
    const winsStatusLabel = winsDone
      ? 'Cumplido'
      : isWcEliminated
        ? 'No Alcanzado'
        : `${wcWins}/${winGoal} W`;

    const repDone = isWcCeilingRep
      ? ((isWcChampion || isWcEliminated || wcMatchesPlayed >= 3) && resolvedRep >= repGoal)
      : resolvedRep >= repGoal;

    const wcObjectives: any[] = [
      {
        key: 'wc_phase',
        category: 'Éxito Nacional',
        priority: 'Crítica',
        label: targetLabel,
        detail: `Selección Tier ${resolvedTier} en la Copa del Mundo`,
        done: phaseObjDone,
        progress: phaseProgress,
        currentValue: isWcChampion ? 'Campeón' : isWcEliminated ? `Eliminado (${currentPhaseText})` : currentPhaseText,
        targetValue: resolvedTier >= 4 ? 'Semis+' : resolvedTier === 3 ? 'Cuartos' : resolvedTier === 2 ? 'Octavos' : 'Grupos',
        status: phaseStatus,
        statusLabel: phaseStatusLabel
      },
      {
        key: 'wins',
        category: 'Rendimiento',
        priority: 'Alta',
        label: `Lograr al menos ${winGoal} victoria(s) en el Mundial`,
        detail: `Llevas ${wcWins} victoria(s) en ${wcMatchesPlayed} partidos`,
        done: winsDone,
        progress: Math.min(100, Math.round((wcWins / winGoal) * 100)),
        currentValue: `${wcWins} W`,
        targetValue: `${winGoal} W`,
        status: winsStatus,
        statusLabel: winsStatusLabel
      },
      {
        key: 'reputation',
        category: 'Prestigio',
        priority: 'Media',
        label: isWcCeilingRep
          ? `Mantener estatus mundial de élite (${repGoal}+ pts)`
          : `Elevar reputación de seleccionador a ${repGoal} pts`,
        detail: `Reputación actual: ${resolvedRep} pts`,
        done: repDone,
        progress: Math.min(100, Math.round((resolvedRep / Math.max(1, repGoal)) * 100)),
        currentValue: `${resolvedRep} pts`,
        targetValue: isWcCeilingRep ? `${repGoal}+ pts` : `${repGoal} pts`,
        status: repDone ? 'completed' : isWcEliminated && !isWcCeilingRep ? 'failed' : (resolvedRep >= repGoal || !isWcCeilingRep ? 'on_track' : 'at_risk'),
        statusLabel: repDone ? 'Cumplido' : isWcCeilingRep ? (resolvedRep >= repGoal ? 'Élite Sostenida' : `${resolvedRep}/${repGoal}`) : `${resolvedRep}/${repGoal}`
      }
    ];
    const coreWc = wcObjectives;
    const metWc = coreWc.filter((o) => o.done).length;
    const perfWc = readPerformance(resolvedPosition, resolvedExpected);
    const objWc = objectiveFor(resolvedTier, resolvedPosition);

    const frozenWcConfidence = (respectFrozenDismissal && career?.fired && typeof career?.dismissalBoardConfidence === 'number')
      ? career.dismissalBoardConfidence
      : null;

    let confScore: number;
    if (frozenWcConfidence !== null) {
      confScore = frozenWcConfidence;
    } else {
      const strictnessProfile = getBoardStrictnessProfile(resolvedStrictness);
      const scalePen = (v: number) => Math.round(v * strictnessProfile.penaltyScale);
      let rawConf = 72;
      rawConf += metWc * 6;
      rawConf += wcWins * 4 + wcDraws * 1;
      rawConf -= scalePen(wcLosses * (resolvedTier >= 4 ? 7 : resolvedTier === 3 ? 5 : 3));

      if (isWcChampion) {
        rawConf += 20;
      } else if (reachedRank > targetRank) {
        rawConf += Math.min(14, (reachedRank - targetRank) * 6);
      } else if (isWcEliminated) {
        rawConf -= 12;
        const phaseGap = Math.max(0, targetRank - reachedRank);
        if (phaseGap > 0) {
          rawConf -= scalePen(phaseGap * (resolvedTier >= 4 ? 10 : resolvedTier === 3 ? 7 : 5));
        }
      }

      if (resolvedTier >= 4 && wcMatchesPlayed >= 2 && wcWins === 0) {
        rawConf -= scalePen(10);
      }

      if (typeof career?.morale === 'number') {
        if (career.morale >= 90) rawConf += 4;
        else if (career.morale >= 65) rawConf += 2;
        else if (career.morale < 20) rawConf -= scalePen(4);
      }
      if (typeof career?.boardMoraleMomentum === 'number' && career.boardMoraleMomentum !== 0) {
        rawConf += Math.max(-4, Math.min(4, Math.round(career.boardMoraleMomentum)));
      }

      const minWcConf = wcMatchesPlayed === 0 && !isWcEliminated ? 55 : 5;
      confScore = Math.max(minWcConf, Math.min(99, Math.round(rawConf)));
    }

    return {
      objectives: wcObjectives,
      coreObjectives: coreWc,
      objectivesMet: metWc,
      performance: perfWc,
      objective: objWc,
      expected: resolvedExpected,
      position: resolvedPosition,
      matchesManaged: wcMatchesPlayed,
      boardConfidence: describeBoardConfidenceScore(confScore, metWc, coreWc.length)
    };
  }

  const isClQualified = clInfo ? !clInfo.notQualified : Boolean(clQualified);
  const isUelQualified = uelInfo ? !uelInfo.notQualified : Boolean(uelQualified);
  const isUeclQualified = ueclInfo ? !ueclInfo.notQualified : Boolean(ueclQualified);
  const isDroppedToUel = Boolean(clInfo?.eliminated && isUelQualified);

  const objectives = seasonObjectives({
    tier: resolvedTier,
    div: career?.div,
    position: resolvedPosition,
    expected: resolvedExpected,
    wins: resolvedWins,
    draws: resolvedDraws,
    played: resolvedPlayed,
    totalRounds: resolvedRounds,
    reputation: resolvedRep,
    pe: resolvedPe,
    total: totalTeams,
    career,
    compId: career?.compId,
    clQualified: isClQualified,
    clPhase: clInfo?.phase,
    clChampion: Boolean(clInfo?.champion),
    clEliminated: Boolean(clInfo?.eliminated),
    uelQualified: isUelQualified,
    uelPhase: uelInfo?.phase,
    uelChampion: Boolean(uelInfo?.champion),
    uelEliminated: Boolean(uelInfo?.eliminated),
    ueclQualified: isUeclQualified,
    ueclPhase: ueclInfo?.phase,
    ueclChampion: Boolean(ueclInfo?.champion),
    ueclEliminated: Boolean(ueclInfo?.eliminated),
    droppedToUel: isDroppedToUel,
    ncInfo
  });

  const coreObjectives = objectives.filter((o: any) => !o.extra);
  const objectivesMet = coreObjectives.filter((o: any) => o.done || o.status === 'completed').length;
  const performance = readPerformance(resolvedPosition, resolvedExpected);
  const objective = objectiveFor(resolvedTier, resolvedPosition, {
    div: career?.div,
    expected: resolvedExpected,
    totalTeams
  });
  const matchesManaged = getMatchesManagedAtClub(career, resolvedPlayed, season);

  const frozenDismissalScore = (respectFrozenDismissal && career?.fired)
    ? (typeof career?.dismissalBoardConfidence === 'number'
        ? career.dismissalBoardConfidence
        : typeof career?.pendingDismissalModal?.boardConfidenceScore === 'number'
          ? career.pendingDismissalModal.boardConfidenceScore
          : null)
    : (respectFrozenDismissal && !career?.fired && career?.pendingUltimatumModal && typeof career.pendingUltimatumModal.boardConfidenceScore === 'number')
      ? career.pendingUltimatumModal.boardConfidenceScore
      : null;

  const boardConfidence = frozenDismissalScore !== null
    ? describeBoardConfidenceScore(frozenDismissalScore, objectivesMet, coreObjectives.length || 1)
    : calculateBoardConfidence({
        objectives,
        performanceScore: performance.score,
        badStreak: career?.badStreak || 0,
        reputation: resolvedRep,
        tier: resolvedTier,
        seasonLog: resolvedLog,
        position: resolvedPosition,
        expected: resolvedExpected,
        totalTeams,
        played: resolvedPlayed,
        matchesManaged,
        boardStrictness: resolvedStrictness,
        ultimatumCooldownUntilMatchday: resolvedCooldown,
        morale: career?.morale ?? 60,
        boardMoraleMomentum: career?.boardMoraleMomentum ?? 0,
        totalRounds: resolvedRounds
      });

  return {
    objectives,
    coreObjectives,
    objectivesMet,
    performance,
    objective,
    expected: resolvedExpected,
    position: resolvedPosition,
    matchesManaged,
    boardConfidence
  };
};

/* ================================= CHAMPIONS =================================
 * NO existe una Champions propia del modo carrera: el técnico juega la MISMA
 * Champions League de la temporada global (competición 'C1'), con sus 32
 * participantes, su fase de grupos y sus eliminatorias. Aquí sólo viven las
 * utilidades de lectura de ese torneo.
 */
export const CL_PHASE_ORDER = ['groups', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final', 'Terminado'];

export const clPhaseLabel = (phase?: string | null) => ({
  groups: 'Fase de grupos',
  Dieciseisavos: 'Dieciseisavos (Playoff)',
  Octavos: 'Octavos de final',
  Cuartos: 'Cuartos de final',
  Semis: 'Semifinales',
  Final: 'Gran Final',
  Terminado: 'Torneo terminado'
}[phase || ''] || 'Fase de grupos');

/** Determina el objetivo de Champions League según el Tier y fuerza del club */
export const getChampionsObjectiveTarget = (tier: number = 1) => {
  if (tier >= 4) {
    return {
      targetPhase: 'Final',
      label: 'Conquistar la UEFA Champions League',
      detail: 'La junta directiva exige coronarse Campeón de Europa',
      targetValue: '🏆 Campeón',
      pe: 10,
      rep: 8.0
    };
  }
  if (tier === 3) {
    return {
      targetPhase: 'Semis',
      label: 'Alcanzar Semifinales de Champions',
      detail: 'Exigencia continental: alcanzar como mínimo las Semifinales',
      targetValue: 'Semifinales',
      pe: 8,
      rep: 5.0
    };
  }
  if (tier === 2) {
    return {
      targetPhase: 'Cuartos',
      label: 'Alcanzar Cuartos de Final de Champions',
      detail: 'Objetivo europeo: superar la fase de grupos y los Octavos',
      targetValue: 'Cuartos de Final',
      pe: 6,
      rep: 4.0
    };
  }
  return {
    targetPhase: 'Octavos',
    label: 'Superar la Fase de Grupos de Champions',
    detail: 'Hazaña europea: clasificar a Octavos (Top 2 del grupo)',
    targetValue: 'Octavos de Final',
    pe: 5,
    rep: 3.0
  };
};

/** Reputación por el recorrido europeo del club en la Champions global. */
export const clProgressRep = ({ champion = false, phaseReached = null, played = false }: { champion?: boolean; phaseReached?: string | null; played?: boolean } = {}) => {
  if (champion) return 8;
  if (!played) return 0;
  const idx = CL_PHASE_ORDER.indexOf(phaseReached || 'groups');
  if (idx >= 4) return 5; // llegó a la Final
  if (idx === 3) return 3.5; // Semifinales
  if (idx === 2) return 2.5; // Cuartos
  if (idx === 1) return 1.5; // Octavos
  return 0.5; // sólo grupos
};

/* ============================== EUROPA LEAGUE ==============================
 * Funciones de apoyo para la UEFA Europa League (competición 'C3').
 */
export const UEL_PHASE_ORDER = ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final', 'Terminado'];

export const uelPhaseLabel = (phase?: string | null) => ({
  Dieciseisavos: 'Dieciseisavos de final',
  Octavos: 'Octavos de final',
  Cuartos: 'Cuartos de final',
  Semis: 'Semifinales',
  Final: 'Gran Final',
  Terminado: 'Torneo terminado'
}[phase || ''] || phase || 'Dieciseisavos');

/** Determina el objetivo de Europa League según el Tier y si proviene de Champions */
export const getEuropaLeagueObjectiveTarget = (tier: number = 1, droppedFromCl: boolean = false) => {
  if (tier >= 4) {
    return {
      targetPhase: 'Final',
      label: droppedFromCl ? 'Conquistar la UEFA Europa League (Reclasificado)' : 'Conquistar la UEFA Europa League',
      detail: 'La junta directiva exige proclamarse Campeón de la UEFA Europa League',
      targetValue: '🏆 Campeón UEL',
      pe: 8,
      rep: 6.0
    };
  }
  if (tier === 3) {
    return {
      targetPhase: 'Semis',
      label: droppedFromCl ? 'Alcanzar Semifinales de Europa League' : 'Alcanzar Semifinales de UEL',
      detail: 'Exigencia continental: pelear por el trofeo y alcanzar como mínimo las Semifinales',
      targetValue: 'Semifinales',
      pe: 6,
      rep: 4.5
    };
  }
  if (tier === 2) {
    return {
      targetPhase: 'Cuartos',
      label: 'Alcanzar Cuartos de Final de Europa League',
      detail: 'Objetivo continental: avanzar con solidez a los Cuartos de Final',
      targetValue: 'Cuartos de Final',
      pe: 5,
      rep: 3.5
    };
  }
  return {
    targetPhase: 'Octavos',
    label: 'Superar Dieciseisavos de Europa League',
    detail: 'Hazaña europea: avanzar a Octavos de Final de la Europa League',
    targetValue: 'Octavos de Final',
    pe: 4,
    rep: 2.5
  };
};

/** Reputación por el recorrido europeo en la UEFA Europa League. */
export const uelProgressRep = ({ champion = false, phaseReached = null, played = false }: { champion?: boolean; phaseReached?: string | null; played?: boolean } = {}) => {
  if (champion) return 6;
  if (!played) return 0;
  const idx = UEL_PHASE_ORDER.indexOf(phaseReached || 'Dieciseisavos');
  if (idx >= 4) return 4; // llegó a la Final
  if (idx === 3) return 3; // Semifinales
  if (idx === 2) return 2; // Cuartos
  if (idx === 1) return 1; // Octavos
  return 0.5; // Fase de Liga o Play-offs
};

/* ============================ CONFERENCE LEAGUE ============================
 * Funciones de apoyo para la UEFA Conference League (competición 'C4').
 */
export const UECL_PHASE_ORDER = ['swiss', 'Dieciseisavos', 'Octavos', 'Cuartos', 'Semis', 'Final', 'Terminado'];

export const ueclPhaseLabel = (phase?: string | null) => ({
  swiss: 'Fase de Liga (J1–J6)',
  Dieciseisavos: 'Play-offs (1/16)',
  Octavos: 'Octavos de final',
  Cuartos: 'Cuartos de final',
  Semis: 'Semifinales',
  Final: 'Gran Final',
  Terminado: 'Torneo terminado'
}[phase || ''] || phase || 'Fase de Liga');

/** Determina el objetivo de Conference League según el Tier del club */
export const getConferenceLeagueObjectiveTarget = (tier: number = 1) => {
  if (tier >= 4) {
    return {
      targetPhase: 'Final',
      label: 'Conquistar la UEFA Conference League',
      detail: 'La junta directiva exige proclamarse Campeón de la UEFA Conference League',
      targetValue: '🏆 Campeón UECL',
      pe: 6,
      rep: 5.0
    };
  }
  if (tier === 3) {
    return {
      targetPhase: 'Semis',
      label: 'Alcanzar Semifinales de Conference League',
      detail: 'Exigencia continental: pelear por el trofeo y llegar al menos a Semifinales',
      targetValue: 'Semifinales',
      pe: 5,
      rep: 3.5
    };
  }
  if (tier === 2) {
    return {
      targetPhase: 'Cuartos',
      label: 'Alcanzar Cuartos de Final de Conference League',
      detail: 'Objetivo continental: superar la Fase de Liga y llegar a Cuartos de Final',
      targetValue: 'Cuartos de Final',
      pe: 4,
      rep: 2.5
    };
  }
  return {
    targetPhase: 'Octavos',
    label: 'Avanzar a Octavos de Conference League',
    detail: 'Hazaña europea: superar la Fase de Liga / Play-offs de la Conference League',
    targetValue: 'Octavos de Final',
    pe: 3,
    rep: 2.0
  };
};

/** Reputación por el recorrido europeo en la UEFA Conference League. */
export const ueclProgressRep = ({ champion = false, phaseReached = null, played = false }: { champion?: boolean; phaseReached?: string | null; played?: boolean } = {}) => {
  if (champion) return 4.5;
  if (!played) return 0;
  const idx = UECL_PHASE_ORDER.indexOf(phaseReached || 'swiss');
  if (idx >= 5) return 3.2; // Final
  if (idx === 4) return 2.2; // Semifinales
  if (idx === 3) return 1.5; // Cuartos
  if (idx === 2) return 0.9; // Octavos
  if (idx === 1) return 0.5; // Play-offs
  return 0.3; // Fase de Liga
};

/* ============================= COPA NACIONAL ===============================
 * Objetivos y evaluación de la copa doméstica (Copa del Rey, FA Cup, etc.).
 */
export const NC_PHASE_ORDER = [
  'RondaPreliminar',
  'PrimeraRonda',
  'Dieciseisavos',
  'Octavos',
  'Cuartos',
  'Semis',
  'Final',
  'Terminado'
];

export const getNationalCupObjectiveTarget = ({
  tier = 1,
  div = 1,
  compName = null,
  ncId = null
}: {
  tier?: number;
  div?: number;
  compName?: string | null;
  ncId?: string | null;
} = {}) => {
  const cupName = compName || (ncId ? NATIONAL_CUP_CONFIGS[ncId]?.name : null) || 'Copa Nacional';
  const hasPrelim = ncId ? hasNationalCupPrelimRound(ncId) : false;

  if (div === 1 && tier >= 4) {
    return {
      cupName,
      targetPhase: 'Final',
      requireTitle: true,
      priority: 'Muy Alta' as const,
      label: `Conquistar la ${cupName}`,
      detail: `Exigencia copera: levantar el trofeo de ${cupName}`,
      targetValue: '🏆 Campeón',
      pe: 5,
      rep: 4.0
    };
  }
  if (div === 1 && tier === 3) {
    return {
      cupName,
      targetPhase: 'Semis',
      requireTitle: false,
      priority: 'Alta' as const,
      label: `Alcanzar Semifinales de ${cupName}`,
      detail: `Objetivo doméstico: llegar como mínimo a Semifinales de ${cupName}`,
      targetValue: 'Semifinales',
      pe: 4,
      rep: 2.5
    };
  }
  if (div === 1 && tier === 2) {
    return {
      cupName,
      targetPhase: 'Cuartos',
      requireTitle: false,
      priority: 'Alta' as const,
      label: `Alcanzar Cuartos de Final de ${cupName}`,
      detail: `Objetivo copero: superar los Octavos y plantarse en Cuartos`,
      targetValue: 'Cuartos',
      pe: 3,
      rep: 1.5
    };
  }
  if (div === 1) {
    return {
      cupName,
      targetPhase: 'Octavos',
      requireTitle: false,
      priority: 'Media' as const,
      label: `Alcanzar Octavos de Final de ${cupName}`,
      detail: `Competición copera: clasificar a Octavos de Final`,
      targetValue: 'Octavos',
      pe: 2,
      rep: 1.0
    };
  }
  if (div === 2 && tier >= 2) {
    return {
      cupName,
      targetPhase: 'Octavos',
      requireTitle: false,
      priority: 'Media' as const,
      label: `Alcanzar Octavos de Final de ${cupName}`,
      detail: `Objetivo copero: superar Dieciseisavos y llegar a Octavos`,
      targetValue: 'Octavos',
      pe: 3,
      rep: 1.5
    };
  }
  if (div === 2) {
    return {
      cupName,
      targetPhase: 'Dieciseisavos',
      requireTitle: false,
      priority: 'Media' as const,
      label: `Alcanzar Dieciseisavos de ${cupName}`,
      detail: `Superar la ronda inicial y avanzar a 1/16 de final`,
      targetValue: '1/16 Final',
      pe: 2,
      rep: 1.0
    };
  }
  if (tier >= 2) {
    return {
      cupName,
      targetPhase: 'Dieciseisavos',
      requireTitle: false,
      priority: 'Media' as const,
      label: `Alcanzar Dieciseisavos de ${cupName}`,
      detail: `Hazaña copera: avanzar hasta Dieciseisavos de final`,
      targetValue: '1/16 Final',
      pe: 2,
      rep: 1.0
    };
  }
  const firstStepPhase = hasPrelim ? 'PrimeraRonda' : 'Dieciseisavos';
  return {
    cupName,
    targetPhase: firstStepPhase,
    requireTitle: false,
    priority: 'Media' as const,
    label: `Superar la 1ª eliminatoria de ${cupName}`,
    detail: hasPrelim
      ? 'Superar la Ronda Preliminar y acceder a 1ª Ronda'
      : 'Ganar el debut copero y avanzar a Dieciseisavos',
    targetValue: hasPrelim ? '1ª Ronda' : '1/16 Final',
    pe: 2,
    rep: 1.0
  };
};

/* ======================== MERCADO DE ENTRENADORES ==========================
 * (GDD §18-20) La progresión es coherente: nadie salta de Tier 1 a un gigante.
 * - Buen año (objetivos cumplidos + rendimiento sobre lo esperado) → puedes
 *   subir COMO MÁXIMO un Tier respecto al club que dirigías.
 * - Fin de contrato sin brillar → clubes de tu mismo nivel o por debajo.
 * - Despido → el mercado castiga: sólo proyectos de menor Tier, pocas ofertas
 *   y, con mala reputación, ninguna.
 * La reputación es un filtro DURO: sin ella no hay club grande posible.
 */
const MIN_REP_FOR_CLASS = { C: 0, B: 35, A: 60 };
const MIN_REP_FOR_TIER = { 1: 0, 2: 20, 3: 45, 4: 70 };

/** Cuántas ofertas puede recibir el técnico según su situación, reputación y cierre de temporada. */
export const offerCountFor = ({
  kind,
  reputation = 0,
  objectivesMet = 0,
  score = 0,
  isSeasonEnd = false,
  isChampion = false,
  isPromoted = false
}: {
  kind?: string;
  reputation?: number;
  objectivesMet?: number;
  score?: number;
  isSeasonEnd?: boolean;
  isChampion?: boolean;
  isPromoted?: boolean;
}) => {
  if (kind === 'fired') {
    // Al ser despedido, SIEMPRE se garantizan equipos de rescate (entre 2 y 3 opciones)
    return reputation >= 40 ? 3 : 2;
  }
  if (kind === 'renewal') {
    return reputation >= 45 || objectivesMet >= 2 || isChampion || isPromoted ? 4 : 3;
  }
  if (isSeasonEnd) {
    if (isChampion || isPromoted || (score >= 2 && objectivesMet >= 2)) {
      return reputation >= 55 || isChampion ? 4 : 3;
    }
    if (objectivesMet >= 1 || score >= 0) return 3;
    return 2;
  }
  // Interés puntual fuera de cierre de temporada
  if (score >= 3 && objectivesMet >= 2) return 3;
  if (score >= 2 || objectivesMet >= 2) return 2;
  return 1;
};

/**
 * Devuelve ofertas realistas estilo EA Sports FIFA al finalizar la temporada o tras un despido:
 * escaladas por reputación, títulos, ascensos y objetivos, con diversidad de ligas y respaldo garantizado.
 */
export const buildOffers = ({
  comps,
  career = {},
  performance,
  reputation = 10,
  season,
  currentWeek = null,
  gameMode = 'technical',
  leagueNames,
  kind = 'performance',
  objectivesMet = 0,
  count = null,
  isSeasonEnd = false,
  isChampion = false,
  isPromoted = false,
  clChampion = false,
  uelChampion = false,
  ueclChampion = false,
  objective = null,
  currentTeamStrength = null
}: any) => {
  if (!comps) return [];
  const score = performance?.score ?? 0;
  const currentTier = career?.tier || 1;
  const currentDiv = career?.div || 1;
  const currentCls = classOf(career?.compId);
  const CLASS_RANK: Record<string, number> = { C: 1, B: 2, A: 3 };
  const currentClsRank = CLASS_RANK[currentCls] || 1;
  const wonMajorTitle = Boolean(
    (isChampion && (currentDiv === 1 || career?.compId === 'C2')) ||
    clChampion ||
    uelChampion ||
    ueclChampion
  );
  const wonDiv2Title = Boolean(isChampion && currentDiv === 2);
  const hasNegativeObjective = Boolean(
    objective?.fire ||
    objective?.riskFire ||
    (typeof objective?.rep === 'number' && objective.rep < 0)
  );
  const strongSeason = Boolean(
    !hasNegativeObjective &&
    kind !== 'fired' &&
    (
      wonMajorTitle ||
      wonDiv2Title ||
      isPromoted ||
      (objectivesMet >= 2 && score >= 1) ||
      (objectivesMet >= 3 && score >= 0)
    )
  );
  const goodVerdict = Boolean(
    kind !== 'fired' &&
    !hasNegativeObjective &&
    (
      wonMajorTitle ||
      wonDiv2Title ||
      isPromoted ||
      (score >= 0 && objectivesMet >= 1) ||
      (objectivesMet >= 2 && score >= -1)
    )
  );
  const badVerdict = !goodVerdict;
  const solidSeason = Boolean(goodVerdict);
  const shouldGuaranteeOffers = Boolean(isSeasonEnd || kind === 'fired' || kind === 'renewal');

  // Fuera del cierre de temporada, sin buen rendimiento no hay clubes llamando
  if (!shouldGuaranteeOffers && kind === 'performance' && !strongSeason) return [];

  const wanted = count ?? offerCountFor({
    kind,
    reputation,
    objectivesMet,
    score,
    isSeasonEnd,
    isChampion: wonMajorTitle,
    isPromoted
  });
  if (wanted <= 0) return [];

  const effectiveRep = (reputation || 0) + (wonMajorTitle ? 12 : wonDiv2Title ? 6 : 0) + (isPromoted ? 8 : 0);

  // Techo y suelo de nivel según lo ocurrido en la temporada (progresión realista)
  let maxTier: number;
  let minTier: number;
  const severeBadVerdict = Boolean(kind === 'fired' || score <= -2 || objective?.fire || objective?.riskFire);
  const canStepUpOnRenewal = Boolean(
    kind === 'renewal' &&
    goodVerdict &&
    (strongSeason || ((score >= 1 || objectivesMet >= 2) && effectiveRep >= (MIN_REP_FOR_TIER[Math.min(4, currentTier + 1)] || 0)))
  );

  if (kind === 'fired') {
    maxTier = Math.max(1, currentTier <= 1 ? 1 : currentTier - 1);
    minTier = 1;
  } else if (badVerdict) {
    // Sin buen veredicto jamás se ofertan clubes por encima del tier actual
    maxTier = severeBadVerdict ? Math.max(1, currentTier - 1) : currentTier;
    minTier = 1;
  } else if (strongSeason || canStepUpOnRenewal) {
    maxTier = Math.min(4, currentTier + 1);
    minTier = Math.max(1, currentTier - 1);
  } else if (solidSeason) {
    maxTier = currentTier;
    minTier = Math.max(1, currentTier - 1);
  } else {
    maxTier = currentTier;
    minTier = 1;
  }

  // Resolver fortaleza real de referencia del club actual (comps + argumento explícito + baseDist)
  let clubFromCompsStrength = 0;
  if (career?.compId && career?.teamId) {
    const curComp = comps[career.compId];
    const curList = career.compId === 'C2'
      ? curComp?.teams
      : (currentDiv === 3 ? curComp?.teams3 : currentDiv === 2 ? curComp?.teams2 : curComp?.teams);
    const curTeam = (curList || []).find(
      (t: any) => t.id === career.teamId || (career?.teamName && t.name === career.teamName)
    );
    if (curTeam) clubFromCompsStrength = strengthOf(curTeam);
  }
  const passedStrength = typeof currentTeamStrength === 'number' && currentTeamStrength > 0 ? currentTeamStrength : 0;
  const baseDistStrength = career?.baseDist
    ? (career.baseDist.att || 0) + (career.baseDist.opp || 0) + (career.baseDist.def || 0)
    : 0;
  const resolvedCurrentStrength = Math.max(clubFromCompsStrength, passedStrength, baseDistStrength);

  // Tope realista de salto de fuerza (evita que un club de fuerza 5-8 reciba gigantes de fuerza 11-14)
  const getMaxStrengthAllowed = (isFallback = false) => {
    if (resolvedCurrentStrength <= 0) return 99;
    if (kind === 'fired') {
      return resolvedCurrentStrength + (isFallback ? 1 : 0);
    }
    if (badVerdict) {
      return resolvedCurrentStrength + 1;
    }
    if (currentTier >= 4 || wonMajorTitle) {
      return Math.max(resolvedCurrentStrength + 4, 14);
    }
    if (strongSeason) {
      const jump = effectiveRep >= 60 ? 4 : 3;
      let cap = resolvedCurrentStrength + jump;
      if (resolvedCurrentStrength <= 7 && effectiveRep < 45) {
        cap = Math.min(cap, 9);
      } else if (resolvedCurrentStrength <= 9 && effectiveRep < 55) {
        cap = Math.min(cap, 11);
      }
      return cap + (isFallback ? 1 : 0);
    }
    // Temporada normal / sólida sin gesta: salto máximo moderado (+2, y clubes modestos ≤ 7 no saltan más allá de 8)
    let cap = resolvedCurrentStrength + 2;
    if (resolvedCurrentStrength <= 7 && effectiveRep < 40) {
      cap = Math.min(cap, 8);
    } else if (resolvedCurrentStrength <= 9 && effectiveRep < 50) {
      cap = Math.min(cap, 10);
    }
    return cap + (isFallback ? 1 : 0);
  };

  const maxStrengthAllowed = getMaxStrengthAllowed(false);

  // Tope realista de salto entre clases de liga y divisiones
  const isClassAndDivAllowed = (clsRank: number, div: number) => {
    if (!career?.compId) return true;
    if (badVerdict) {
      if (clsRank > currentClsRank) return false;
      if (div < currentDiv) return false;
      return true;
    }
    if (currentClsRank === 1) {
      if (clsRank === 1) return true;
      if (clsRank === 2) {
        if (div === 3) return true;
        if (div === 2) return currentDiv <= 2 || strongSeason || effectiveRep >= 24;
        return strongSeason || effectiveRep >= 32 || currentDiv === 1;
      }
      // De Clase C hacia Clase A: nunca directo a 1ª Div sin prestigio consolidado o título mayor
      if (div === 3) {
        return strongSeason || effectiveRep >= 20 || currentDiv <= 2;
      }
      if (div === 2) {
        return strongSeason || effectiveRep >= 28 || currentDiv === 1;
      }
      return wonMajorTitle || (effectiveRep >= 45 && (strongSeason || currentDiv === 1));
    }
    if (currentClsRank === 2) {
      if (clsRank <= 2) return true;
      if (div >= 2) return true;
      return wonMajorTitle || (strongSeason && effectiveRep >= 38) || effectiveRep >= 50;
    }
    return true;
  };

  const candidates: any[] = [];
  // Solo ligas de clubes (L1 a L7/L8), excluyendo competiciones de copa o selecciones como Copa del Mundo
  const allCompIds = Object.keys(comps || {}).filter(id => id.startsWith('L') && comps[id]?.type === 'league' && id !== 'C2' && id !== 'WC');

  const isEligibleClub = (compId: string, div: number, team: any) => {
    if (!team || team.isFlag || team.region || (team as any).wcOrigin) return false;
    if (compId === career.compId && div === career.div && team.id === career.teamId) return false;
    return true;
  };

  const getClubStanding = (compId: string, div: number, teamId: any) => {
    const comp = comps[compId];
    const teamsList = div === 3 ? comp?.teams3 : div === 2 ? comp?.teams2 : comp?.teams;
    const sorted = sortStandings(teamsList || []);
    const idx = sorted.findIndex((t: any) => t.id === teamId);
    const totalTeams = sorted.length || 20;
    const clubPos = idx >= 0 ? idx + 1 : Math.ceil(totalTeams / 2);
    const clubPts = idx >= 0 ? (sorted[idx].pts || 0) : 0;
    return { clubPos, clubPts, totalTeams };
  };

  const isClubOverachievingOrTop = (div: number, clubPos: number, totalTeams: number) => {
    if (div === 1) {
      // Lucha por el título, Champions (1-4) o Zona Europea (5-6)
      return clubPos <= 6;
    }
    // En 2ª y 3ª División: zona de ascenso directo (1-3)
    return clubPos <= 3 && totalTeams >= 6;
  };

  allCompIds.forEach(compId => {
    const comp = comps[compId];
    if (!comp || comp.type !== 'league' || compId === 'C2' || compId === 'WC') return;
    [1, 2, 3].forEach(div => {
      const teams = div === 3 ? comp.teams3 : div === 2 ? comp.teams2 : comp.teams;
      (teams || []).forEach((team: any) => {
        if (!isEligibleClub(compId, div, team)) return;
        const tier = tierOf(team);
        const cls = classOf(compId);
        const clsRank = CLASS_RANK[cls] || 1;
        const teamStr = strengthOf(team);
        if (tier > (CLASS_INFO[cls]?.maxTier || 4)) return;
        if (tier > maxTier || tier < minTier) return;
        if (teamStr > maxStrengthAllowed) return;
        if (!isClassAndDivAllowed(clsRank, div)) return;

        const { clubPos, totalTeams } = getClubStanding(compId, div, team.id);

        if (badVerdict) {
          // 1. Por historia/jerarquía del club: bloquear ligas de clase superior o saltos de división hacia arriba
          if (career?.compId && clsRank > currentClsRank) return;
          if (div < currentDiv && tier >= currentTier) return;
          if (resolvedCurrentStrength > 0 && teamStr > resolvedCurrentStrength + (tier === currentTier ? 1 : 0)) return;
          // 2. Por momento deportivo actual: clubes arriba en la tabla (título, Europa o ascenso) no llaman tras un mal veredicto
          if (isClubOverachievingOrTop(div, clubPos, totalTeams)) return;
        }

        // Filtro de reputación escalonado (respetando MIN_REP_FOR_TIER como techo real)
        if (kind !== 'fired') {
          if (tier > currentTier) {
            const stepReq = MIN_REP_FOR_TIER[tier] || 0;
            if (!wonMajorTitle && effectiveRep < stepReq) return;
            if (cls === 'A' && tier >= 3 && effectiveRep < 55 && !wonMajorTitle) return;
          } else if (tier >= 3 && effectiveRep < Math.max(30, (MIN_REP_FOR_TIER[tier] || 0) - 10)) {
            return;
          }
        } else {
          // Si es despido, solo se restringe si el club supera Tier 2
          if (tier > 2 && reputation < (MIN_REP_FOR_TIER[tier] || 20)) return;
        }

        const repFitPenalty = effectiveRep < (MIN_REP_FOR_CLASS[cls] || 0) ? -1.5 : 0;
        const abroadBonus = compId !== career.compId ? 0.6 : 0;
        const strengthGap = resolvedCurrentStrength > 0 ? teamStr - resolvedCurrentStrength : 0;
        const isStepUpCandidate = Boolean(
          strongSeason &&
          kind !== 'fired' &&
          !badVerdict &&
          (tier > currentTier || div < currentDiv || strengthGap >= 1)
        );
        const strengthGapPenalty = resolvedCurrentStrength > 0
          ? (isStepUpCandidate
              ? Math.min(strengthGap, 3) * 0.25
              : -Math.max(0, strengthGap) * 0.35)
          : 0;
        const divisionStepBonus = isStepUpCandidate && div < currentDiv
          ? Math.min(2, currentDiv - div) * 0.45
          : 0;
        const appeal = score * 2 + effectiveRep / 20 - (tier - currentTier) * 1.2 + repFitPenalty + abroadBonus + strengthGapPenalty + divisionStepBonus;
        candidates.push({
          compId, compName: leagueNames?.[compId] || comp.name, div, team, tier, cls,
          appeal, strength: teamStr
        });
      });
    });
  });

  // Añadir Selecciones Nacionales de la Copa del Mundo ('C2') únicamente cuando sea jugable de inicio:
  // - Al cierre de temporada (o recta final Sem. 30+) si la Temporada S+1 tiene Mundial (o modo standalone WC), como precontrato para Semana 1.
  // - Antes de arrancar el Mundial en Temp. S (Sem. <= 4 y C2 aún en J0) para asumir de inmediato todo el torneo.
  // Nunca ofrecer selecciones en mitad/final de un Mundial ya en curso ni cuando el torneo va a quedar inactivo al curso siguiente.
  const curSeasonNum = Number(season) || 1;
  const nextSeasonNum = curSeasonNum + 1;
  const wcComp = comps['C2'];
  const wcAlreadyStarted = Boolean(
    wcComp && ((wcComp.matchday || 0) > 0 || (wcComp.phase && wcComp.phase !== 'groups') || wcComp.showWinner)
  );
  const currentSeasonHasWc = gameMode === 'worldcup' || isWorldCupSeason(curSeasonNum);
  const nextSeasonHasWc = gameMode === 'worldcup' || isWorldCupSeason(nextSeasonNum);
  const wkNum = typeof currentWeek === 'number' && currentWeek > 0 ? currentWeek : null;
  const allowWcForNextSeason = Boolean(
    nextSeasonHasWc && (isSeasonEnd || (wkNum !== null && wkNum >= 30))
  );
  const allowWcForCurrentSeason = Boolean(
    !isSeasonEnd &&
    currentSeasonHasWc &&
    !wcComp?.inactiveForSeason &&
    !wcAlreadyStarted &&
    (wkNum === null || wkNum <= 4)
  );
  const allowWcOffers = allowWcForNextSeason || allowWcForCurrentSeason;
  const wcTeams: any[] = allowWcOffers
    ? (!allowWcForNextSeason && Array.isArray(wcComp?.teams) && wcComp.teams.length > 0
        ? wcComp.teams
        : (wcComp ? ALL_WORLD_CUP_TEAMS.map((t: any, i: number) => ({ ...t, id: i + 1 })) : []))
    : [];
  const isEligibleCountry = (team: any) => {
    if (!team || !team.name) return false;
    if (career?.compId === 'C2' && (team.id === career.teamId || team.name === career.teamName)) return false;
    return true;
  };
  const wcClassForTier = (t: number) => (t >= 4 ? 'A' : t === 3 ? 'B' : 'C');

  wcTeams.forEach((team: any) => {
    if (!isEligibleCountry(team)) return;
    const tier = tierOf(team);
    const cls = wcClassForTier(tier);
    const clsRank = CLASS_RANK[cls] || 1;
    const teamStr = strengthOf(team);
    if (tier > maxTier || tier < minTier) return;
    if (teamStr > maxStrengthAllowed) return;
    if (!isClassAndDivAllowed(clsRank, 1)) return;

    if (badVerdict) {
      if (career?.compId && clsRank > currentClsRank) return;
      if (currentDiv >= 2 && tier >= currentTier) return;
      if (resolvedCurrentStrength > 0 && teamStr > resolvedCurrentStrength + (tier === currentTier ? 1 : 0)) return;
    }

    if (kind !== 'fired') {
      if (tier > currentTier) {
        const stepReq = MIN_REP_FOR_TIER[tier] || 0;
        if (!wonMajorTitle && effectiveRep < stepReq) return;
        if (tier >= 3 && effectiveRep < 55 && !wonMajorTitle) return;
      } else if (tier >= 3 && effectiveRep < Math.max(30, (MIN_REP_FOR_TIER[tier] || 0) - 10)) {
        return;
      }
      if (tier >= 4 && reputation < 65 && !wonMajorTitle) return;
    } else {
      if (tier > 2 && reputation < (MIN_REP_FOR_TIER[tier] || 20)) return;
    }

    const repFitPenalty = effectiveRep < (MIN_REP_FOR_CLASS[cls] || 0) ? -1.5 : 0;
    const strengthGapPenalty = resolvedCurrentStrength > 0
      ? -Math.max(0, teamStr - resolvedCurrentStrength) * 0.35
      : 0;
    const appeal = score * 2 + effectiveRep / 20 - (tier - currentTier) * 1.2 + repFitPenalty + 0.55 + strengthGapPenalty;
    candidates.push({
      compId: 'C2',
      compName: wcComp?.name || 'Copa del Mundo',
      div: 1,
      team,
      tier,
      cls,
      appeal,
      strength: teamStr,
      isNationalTeam: true
    });
  });

  // Garantía de ofertas al final de temporada o tras despido: relajar solo filtros secundarios de reputación sin violar topes de tier, fuerza ni salto irreal de categoría
  if (shouldGuaranteeOffers && candidates.length < wanted) {
    const fallbackTierCap = badVerdict ? currentTier : maxTier;
    const fallbackStrengthCap = getMaxStrengthAllowed(true);
    allCompIds.forEach(compId => {
      const comp = comps[compId];
      if (!comp || comp.type !== 'league' || compId === 'C2' || compId === 'WC') return;
      [3, 2, 1].forEach(div => {
        const teams = div === 3 ? comp.teams3 : div === 2 ? comp.teams2 : comp.teams;
        (teams || []).forEach((team: any) => {
          if (!isEligibleClub(compId, div, team)) return;
          if (candidates.some(c => c.compId === compId && c.div === div && c.team.id === team.id)) return;
          const tier = tierOf(team);
          const cls = classOf(compId);
          const clsRank = CLASS_RANK[cls] || 1;
          const teamStr = strengthOf(team);
          if (tier > fallbackTierCap) return;
          if (teamStr > fallbackStrengthCap) return;
          if (!isClassAndDivAllowed(clsRank, div)) return;
          if (badVerdict) {
            if (career?.compId && clsRank > currentClsRank) return;
            if (div < currentDiv && tier >= currentTier) return;
            const { clubPos, totalTeams } = getClubStanding(compId, div, team.id);
            if (isClubOverachievingOrTop(div, clubPos, totalTeams)) return;
          }
          candidates.push({
            compId, compName: leagueNames?.[compId] || comp.name, div, team, tier,
            cls, appeal: 0.5 - Math.abs(tier - currentTier) - Math.max(0, teamStr - resolvedCurrentStrength) * 0.4, strength: teamStr
          });
        });
      });
    });

    if (candidates.length < wanted) {
      wcTeams.forEach((team: any) => {
        if (!isEligibleCountry(team)) return;
        if (candidates.some(c => c.compId === 'C2' && c.team.id === team.id)) return;
        const tier = tierOf(team);
        const cls = wcClassForTier(tier);
        const clsRank = CLASS_RANK[cls] || 1;
        const teamStr = strengthOf(team);
        if (tier > fallbackTierCap) return;
        if (teamStr > fallbackStrengthCap) return;
        if (!isClassAndDivAllowed(clsRank, 1)) return;
        if (badVerdict) {
          if (career?.compId && clsRank > currentClsRank) return;
          if (currentDiv >= 2 && tier >= currentTier) return;
        }
        candidates.push({
          compId: 'C2',
          compName: wcComp?.name || 'Copa del Mundo',
          div: 1,
          team,
          tier,
          cls,
          appeal: 0.4 - Math.abs(tier - currentTier) - Math.max(0, teamStr - resolvedCurrentStrength) * 0.4,
          strength: teamStr,
          isNationalTeam: true
        });
      });
    }
  }

  if (!candidates.length) return [];

  // Reparto por niveles con prioridad de diversidad entre ligas y selecciones (estilo EA Sports FIFA)
  // Dentro de Tier 1 (fuerzas 3-10), un salto de división o de fuerza (+1/+2+) tras gran temporada también cuenta como progresión real.
  const isProgressionStepUp = (c: any) =>
    c.tier > currentTier ||
    (strongSeason &&
      currentTier === 1 &&
      c.compId !== 'C2' &&
      (c.div < currentDiv || (resolvedCurrentStrength > 0 && c.strength >= resolvedCurrentStrength + 1)));
  const stepUp = badVerdict ? [] : candidates.filter(isProgressionStepUp).sort((a, b) => b.appeal - a.appeal || b.strength - a.strength || a.div - b.div);
  const same = candidates.filter(c => c.tier === currentTier && !stepUp.includes(c)).sort((a, b) => b.appeal - a.appeal || Math.abs(a.strength - resolvedCurrentStrength) - Math.abs(b.strength - resolvedCurrentStrength) || Math.random() - 0.5);
  const lower = candidates.filter(c => c.tier < currentTier).sort((a, b) => b.appeal - a.appeal || b.strength - a.strength);

  const chosen: any[] = [];
  const usedComps = new Set<string>();

  const pickDiverse = (pool: any[]) => {
    if (!pool || !pool.length) return null;
    // Priorizar competiciones distintas (incluyendo selecciones C2 si cumplen filtros) y ofertas internacionales
    const unseenForeignIdx = pool.findIndex(c => !usedComps.has(c.compId) && c.compId !== career.compId);
    const unseenAnyIdx = pool.findIndex(c => !usedComps.has(c.compId));
    const idx = unseenForeignIdx >= 0
      ? unseenForeignIdx
      : unseenAnyIdx >= 0
        ? unseenAnyIdx
        : Math.floor(Math.random() * Math.min(pool.length, 4));
    const [picked] = pool.splice(idx, 1);
    if (picked) {
      usedComps.add(picked.compId);
    }
    return picked || null;
  };

  if (strongSeason && kind !== 'fired' && stepUp.length) {
    const up = pickDiverse(stepUp);
    if (up) chosen.push(up);
  }
  while (chosen.length < wanted) {
    const c = kind === 'fired'
      ? (pickDiverse(lower) || pickDiverse(same))
      : solidSeason
        ? (pickDiverse(same) || pickDiverse(lower) || (strongSeason ? pickDiverse(stepUp) : null))
        : (pickDiverse(lower) || pickDiverse(same));
    if (!c) break;
    if (!chosen.some(x => x.compId === c.compId && x.div === c.div && x.team.id === c.team.id)) {
      chosen.push(c);
    }
  }

  const reasonFor = (c: any, clubPos: number, totalTeams: number) => {
    if (c.compId === 'C2') {
      if (kind === 'fired') {
        return '🌍 Llamado de Federación: Una selección nacional confía en tu experiencia para reconstruir su proyecto mundialista.';
      }
      if (wonMajorTitle) {
        return '🌍 Prestigio Internacional: La federación te ofrece el banquillo de su selección tras tus éxitos recientes.';
      }
      return c.tier > currentTier
        ? '🌍 Salto al Banquillo Nacional: La federación busca tu perfil táctico para competir al máximo nivel en la Copa del Mundo.'
        : '🌍 Propuesta de Selección Nacional: Asume el reto mundialista y dirige al país en la gran cita internacional.';
    }
    if (kind === 'fired') {
      return c.tier < currentTier
        ? '🛟 Proyecto de Rescate: El club busca un cambio de rumbo urgente y te confía su banquillo para salvar la categoría y relanzar tu carrera.'
        : '🛟 Oportunidad de Redención: La directiva apuesta por tu perfil para reconstruir el equipo y buscar la revancha deportiva tras tu salida.';
    }
    if (wonMajorTitle) {
      return c.tier > currentTier
        ? '🏆 Tras proclamarte campeón, el club quiere tu mentalidad ganadora para liderar un proyecto de mayor exigencia.'
        : '🏆 Tu reciente título disparó tu cartel en Europa: te ofrecen asumir el mando desde la pretemporada.';
    }
    if (isPromoted) {
      return '🚀 Tu ascenso demostró capacidad para construir proyectos ganadores; la directiva te propone dar el salto.';
    }
    if (kind === 'renewal') {
      return c.tier > currentTier
        ? '✍️ Fin de contrato: su proyecto ambicioso busca darte el salto de categoría para el próximo ciclo.'
        : '✍️ Fin de contrato: propuesta formal en el mercado de verano para iniciar un nuevo proyecto de 3 temporadas.';
    }
    if (c.tier > currentTier) {
      return `${performance?.label || 'Gran temporada'}: la directiva te quiere para liderar un proyecto superior.`;
    }
    if (clubPos >= totalTeams - 3) {
      return '🔥 El club cerró la campaña en zona delicada y confía en tu perfil para reconducir el proyecto.';
    }
    return c.compId !== career.compId
      ? '🌍 Propuesta internacional: el club busca un nuevo técnico para su proyecto de temporada completa.'
      : `${performance?.label || 'Campaña sólida'}: interés formal de la directiva para el próximo curso.`;
  };

  return chosen.slice(0, wanted).map(c => {
    if (c.compId === 'C2') {
      const wcGroups = !allowWcForNextSeason && Array.isArray(wcComp?.groups) ? wcComp.groups : [];
      const foundGroup = wcGroups.find((g: any) => Array.isArray(g.teamIds) && g.teamIds.includes(c.team.id));
      const groupTeams = foundGroup
        ? sortStandings(wcTeams.filter((t: any) => foundGroup.teamIds.includes(t.id)))
        : [];
      const groupIdx = groupTeams.findIndex((t: any) => t.id === c.team.id);
      const groupPos = groupIdx >= 0 ? groupIdx + 1 : 1;
      const standingStatus = !allowWcForNextSeason && (wcComp?.matchday || 0) > 0 && foundGroup
        ? `🌍 ${foundGroup.name} (${groupPos}º)`
        : allowWcForNextSeason
          ? `🌍 Ciclo Mundial Temp. ${nextSeasonNum}`
          : `🌍 Selección Clasificada (${c.team.region || 'FIFA'})`;
      const requiredObjective = c.tier >= 4
        ? 'Alcanzar Semifinales o conquistar la Copa del Mundo'
        : c.tier === 3
          ? 'Clasificar a Cuartos de Final del Mundial'
          : c.tier === 2
            ? 'Superar la Fase de Grupos (Octavos de Final)'
            : 'Competir en Fase de Grupos y sumar victorias históricas';
      const isRescue = kind === 'fired';
      const isWcNextCycleOffer = Boolean(allowWcForNextSeason);
      return {
        id: `${season}-C2-1-${c.team.id}`,
        season,
        targetSeason: isWcNextCycleOffer ? nextSeasonNum : curSeasonNum,
        isEndOfSeason: Boolean(isSeasonEnd || isWcNextCycleOffer),
        compId: 'C2',
        compName: c.compName,
        div: 1,
        teamId: c.team.id,
        teamName: c.team.name,
        color1: c.team.color1,
        color2: c.team.color2,
        isFlag: true,
        isNationalTeam: true,
        tier: c.tier,
        cls: c.cls,
        position: groupPos,
        pts: allowWcForNextSeason ? 0 : (c.team.pts || 0),
        standingStatus,
        requiredObjective,
        contractObjectives: [
          { key: 'wc_phase', category: 'Éxito Nacional', priority: 'Crítica', label: requiredObjective, detail: 'Objetivo federativo mundialista', targetValue: c.tier >= 4 ? 'Semis+' : c.tier === 3 ? 'Cuartos' : 'Grupos/8ºs', done: false },
          { key: 'wins', category: 'Rendimiento', priority: 'Alta', label: `Sumar ${c.tier >= 4 ? 4 : c.tier === 3 ? 3 : 2} triunfos en el torneo`, detail: 'Rendimiento en Fase de Grupos y cruces', targetValue: `${c.tier >= 4 ? 4 : c.tier === 3 ? 3 : 2} triunfos`, done: false },
          { key: 'reputation', category: 'Prestigio', priority: 'Media', label: 'Elevar tu prestigio como seleccionador', detail: 'Impacto internacional de la selección', targetValue: '+4 Rep', done: false }
        ],
        step: c.tier > currentTier ? 'up' : c.tier === currentTier ? 'same' : 'down',
        profile: isRescue
          ? '🌍 Selección Nacional (Rescate)'
          : (c.tier >= 4 ? '🌍 Potencia Mundial' : c.tier === 3 ? '🌍 Selección Aspirante' : c.tier === 2 ? '🌍 Selección Competitiva' : '🌍 Selección Revelación'),
        seasons: CONTRACT_SEASONS,
        reason: reasonFor(c, groupPos, 4),
        weeksRemaining: 2,
        isRescue
      };
    }

    // Calcular posición y puntos actuales o finales del club candidato
    const comp = comps[c.compId];
    const teamsList = c.div === 3 ? comp?.teams3 : c.div === 2 ? comp?.teams2 : comp?.teams;
    const sorted = sortStandings(teamsList || []);
    const clubIdx = sorted.findIndex(t => t.id === c.team.id);
    const clubPos = clubIdx >= 0 ? clubIdx + 1 : Math.ceil((sorted.length || 20) / 2);
    const clubPts = clubIdx >= 0 ? sorted[clubIdx].pts : (c.tier * 12);
    const totalTeams = sorted.length || 20;

    // Estado competitivo
    let standingStatus = 'Media Tabla';
    if (kind === 'fired') {
      standingStatus = '🛟 Proyecto de Rescate';
    } else if (c.div === 1) {
      if (clubPos === 1) standingStatus = '🏆 Lucha por el Título';
      else if (clubPos <= 4) standingStatus = '⭐ Zona Champions';
      else if (clubPos <= 6) standingStatus = '🌍 Zona Europea';
      else if (clubPos >= totalTeams - 2) standingStatus = '⚠️ Zona de Descenso';
    } else {
      if (clubPos <= 3) standingStatus = '🚀 Zona de Ascenso';
      else if (c.div === 2 && clubPos >= totalTeams - 2) standingStatus = '⚠️ Zona Crítica';
    }

    // Objetivo requerido por la directiva
    let requiredObjective = kind === 'fired'
      ? 'Salvar la categoría, desarrollar la plantilla y revalorizar el club'
      : 'Asegurar la permanencia y desarrollar la plantilla';

    if (kind !== 'fired') {
      if (c.tier >= 4) requiredObjective = 'Conquistar el título de liga y pelear la Champions';
      else if (c.tier === 3) requiredObjective = 'Clasificar a competiciones europeas (Top 4)';
      else if (c.div === 3) requiredObjective = 'Lograr el ascenso directo a 2ª División';
      else if (c.div === 2 || c.tier === 2) requiredObjective = 'Lograr el ascenso directo a 1ª División';
    }

    const contractObjectives = getContractObjectivesForTeam({
      team: c.team,
      div: c.div,
      tier: c.tier,
      totalTeams,
      coachRep: reputation,
      totalRounds: (totalTeams - 1) * 2,
      compId: c.compId
    });

    const isRescue = kind === 'fired';

    const isNextSeasonClubOffer = Boolean(isSeasonEnd || (wkNum !== null && wkNum >= 30));
    return {
      id: `${season}-${c.compId}-${c.div}-${c.team.id}`,
      season,
      targetSeason: isNextSeasonClubOffer ? nextSeasonNum : curSeasonNum,
      isEndOfSeason: Boolean(isSeasonEnd),
      compId: c.compId,
      compName: c.compName,
      div: c.div,
      teamId: c.team.id,
      teamName: c.team.name,
      color1: c.team.color1,
      color2: c.team.color2,
      isFlag: c.team.isFlag,
      tier: c.tier,
      cls: c.cls,
      position: clubPos,
      pts: clubPts,
      standingStatus,
      requiredObjective,
      contractObjectives,
      step: c.tier > currentTier ? 'up' : c.tier === currentTier ? 'same' : 'down',
      profile: isRescue
        ? (c.tier <= 1 ? '🛟 Club de Rescate' : '🛟 Salvación y Reconstrucción')
        : (c.tier >= 4 ? 'Gigante Europeo' : c.tier >= 3 ? 'Club Dominante' : c.tier === 2 ? 'Media Tabla / Aspirante' : 'Proyecto Modesto'),
      seasons: CONTRACT_SEASONS,
      reason: reasonFor(c, clubPos, totalTeams),
      weeksRemaining: 2,
      isRescue
    };
  });
};

/* ================== UMBRALES DE EXIGENCIA Y ALGORITMO DETERMINISTA ===================
 * Umbral de Exigencia del Club (E_club):
 * - Tier 1 (Élite / Gigantes / Tier 4 en código): 88 pts
 * - Tier 2 (Top 6 / Europa / Tier 3 en código): 75 pts
 * - Tier 3 (Tabla Media / Tier 2 en código): 60 pts
 * - Tier 4 (Lucha por Descenso / 2ª Div / Tier 1 en código): 40 pts
 */
export const getClubExigence = (tier = 1) => {
  if (tier >= 4) return 88;
  if (tier === 3) return 75;
  if (tier === 2) return 60;
  return 40;
};

/**
 * Cálculo del Puntaje de Candidato (PC):
 * PC = Reputación Base + Modificador de Rendimiento Actual + Bono de Historial
 * - Reputación Base: 0 - 100
 * - Modificador de Rendimiento:
 *   * Superando objetivos con el club actual: +10 pts
 *   * Cumpliendo objetivos con el club actual: 0 pts
 *   * Por debajo de objetivos con el club actual: -15 pts
 * - Bono de Historial:
 *   * Campeón de Liga/Copa o Ascenso en la temporada anterior: +5 pts
 */
export const calculateCandidateScore = ({
  reputation = 10,
  performanceScore = 0,
  position = null,
  expected = null,
  hasRecentHistoryBonus = false
}) => {
  const baseRep = clampRep(reputation);

  let perfMod = 0;
  if (performanceScore >= 1 || (position && expected && position < expected - 1)) {
    perfMod = 10;
  } else if (performanceScore <= -1 || (position && expected && position > expected + 1)) {
    perfMod = -15;
  } else {
    perfMod = 0;
  }

  const historyBonus = hasRecentHistoryBonus ? 5 : 0;
  const pc = baseRep + perfMod + historyBonus;

  return {
    pc,
    baseRep,
    perfMod,
    historyBonus
  };
};

/**
 * Evaluación determinista de la postulación activa:
 * Resultado = ACEPTADO si PC >= E_club, RECHAZADO si PC < E_club.
 * Si es rechazado, genera el mensaje narrativo según el factor con mayor impacto negativo.
 */
export const evaluateApplication = ({
  clubTier = 1,
  reputation = 10,
  performanceScore = 0,
  position = null,
  expected = null,
  hasRecentHistoryBonus = false
}) => {
  const exigence = getClubExigence(clubTier);
  const { pc, baseRep, perfMod, historyBonus } = calculateCandidateScore({
    reputation,
    performanceScore,
    position,
    expected,
    hasRecentHistoryBonus
  });

  const accepted = pc >= exigence;

  if (accepted) {
    return {
      accepted: true,
      pc,
      exigence,
      rejectionType: null,
      message: '¡Propuesta aceptada! La junta directiva ha aprobado tu contratación.'
    };
  }

  // Si PC < E_club, el mensaje de rechazo se basa en el factor con mayor impacto negativo:
  let message = 'Agradecemos tu interés, pero la junta directiva busca un perfil con mayor jerarquía y renombre internacional.';
  let rejectionType = 'reputation';

  if (perfMod < 0) {
    // Si el Modificador de Rendimiento es negativo (-15 pts)
    message = 'La directiva ha seguido tus últimos partidos y le preocupa la racha reciente de tu equipo. Buscamos un técnico en una dinámica más positiva.';
    rejectionType = 'performance';
  } else if (baseRep < exigence - 8) {
    // Si la Reputación Base es muy baja
    message = 'Agradecemos tu interés, pero la junta directiva busca un perfil con mayor jerarquía y renombre internacional.';
    rejectionType = 'reputation';
  } else if (!hasRecentHistoryBonus) {
    // Si falta Bono de Historial (+5 pts)
    message = 'Para este proyecto exigimos un entrenador con experiencia reciente levantando trofeos o logrando ascensos directos.';
    rejectionType = 'history';
  }

  return {
    accepted: false,
    pc,
    exigence,
    rejectionType,
    message
  };
};

/* ================== VACANTES DE MERCADO PARA POSTULACIÓN =================== */
export const getMarketVacancies = (comps: Record<string, any> = {}, career: any = {}, currentPosition = 9) => {
  const candidates = [];
  const compIds = Object.keys(comps || {}).filter(id => id.startsWith('L') && comps[id]?.type === 'league' && id !== 'C2' && id !== 'WC');
  const currentTier = career.tier || 1;
  const currentPos = currentPosition || 9;

  compIds.forEach(compId => {
    const comp = comps[compId];
    if (!comp || comp.type !== 'league' || compId === 'C2' || compId === 'WC') return;

    [1, 2, 3].forEach(div => {
      const teams = div === 3 ? comp.teams3 : div === 2 ? comp.teams2 : comp.teams;
      if (!Array.isArray(teams) || teams.length === 0) return;

      const sorted = sortStandings(teams);
      const total = sorted.length;

      sorted.forEach((team, idx) => {
        if (!team || team.isFlag || team.region || (team as any).wcOrigin) return;
        if (compId === career.compId && div === career.div && team.id === career.teamId) return;
        const tier = tierOf(team);

        // REGLA: En la bolsa de empleo solo aparecen equipos de tier parecido (mismo tier) o más bajos
        if (tier > currentTier) return;

        const pos = idx + 1;
        const pts = team.pts || 0;
        const losses = team.l || 0;

        const isStruggling = pos >= total - 5 || losses >= 3;
        const isSafe = pos < total - 5 && pos > 4;
        const isPromotion = (div === 2 || div === 3) && pos <= 3;
        const isEurope = div === 1 && pos <= 6;

        let status = 'ESTABLE';
        if (isStruggling) status = 'EN CRISIS';
        else if (isPromotion) status = 'ZONA DE ASCENSO';
        else if (isEurope) status = 'ZONA EUROPEA';

        let project = 'PROYECTO DEPORTIVO';
        if (isStruggling) project = 'SALVACIÓN';
        else if (tier >= 4 || pos <= 3) project = 'PROYECTO DE VERANO';
        else if (tier === 3) project = 'PROYECTO EUROPEO';

        let directiveQuote = 'Estabilizar el club';
        if (tier >= 4) directiveQuote = 'Conquistar el título y reinar en Europa';
        else if (tier === 3) directiveQuote = 'Clasificar a competiciones europeas (Top 4)';
        else if (div === 3 && pos <= 4) directiveQuote = 'Lograr el ascenso directo a 2ª División';
        else if (div === 2 && pos <= 4) directiveQuote = 'Lograr el ascenso directo a 1ª División';
        else if (isStruggling) directiveQuote = 'Estabilizar el club y eludir el descenso';

        let crisisText = isStruggling
          ? `CRISIS DEPORTIVA: ${pos}º DE ${total}`
          : `SITUACIÓN ACTUAL: ${pos}º DE ${total} (${pts} PTS)`;

        let standingStatus = 'Media Tabla';
        if (div === 1) {
          if (pos === 1) standingStatus = '🏆 Lucha por el Título';
          else if (pos <= 4) standingStatus = '⭐ Zona Champions';
          else if (pos <= 6) standingStatus = '🌍 Zona Europea';
          else if (pos >= total - 2) standingStatus = '⚠️ Zona de Descenso';
        } else {
          if (pos <= 3) standingStatus = '🚀 Zona de Ascenso';
          else if (div === 2 && pos >= total - 2) standingStatus = '⚠️ Zona Crítica';
        }

        // Medir similitud de Tier y Posición (mismo tier o inferiores)
        const tierDiff = currentTier - tier;
        const posDiff = Math.abs(pos - currentPos);
        const similarityScore = tierDiff * 10 + posDiff;

        const contractObjectives = getContractObjectivesForTeam({
          team,
          div,
          tier,
          totalTeams: total,
          coachRep: career.reputation || 10,
          totalRounds: (total - 1) * 2,
          compId
        });

        candidates.push({
          id: `vac-${compId}-${div}-${team.id}`,
          compId,
          compName: comp.name,
          leagueSubtitle: `${(comp.name || 'Liga').toUpperCase()} · ${div === 3 ? '3ª' : div === 2 ? '2ª' : '1ª'} · ${pos}º DE ${total}`,
          div,
          teamId: team.id,
          teamName: team.name,
          color1: team.color1,
          color2: team.color2,
          isFlag: team.isFlag,
          tier,
          position: pos,
          totalTeams: total,
          pts,
          status,
          project,
          tierLabel: `TIER ${tier}`,
          directiveQuote,
          crisisText,
          standingStatus,
          requiredObjective: directiveQuote,
          contractObjectives,
          profile: tier >= 4 ? 'Gigante de Primera' : tier === 3 ? 'Top 6 / Europa' : tier === 2 ? 'Tabla Media / 2ª Alta' : div === 3 ? 'Ascenso / 3ª Div.' : 'Lucha por Descenso / 2ª',
          similarityScore
        });
      });
    });
  });

  // Ordenar por similitud a tier y posición de liga del mánager, garantizando hasta 10 vacantes
  candidates.sort((a, b) => a.similarityScore - b.similarityScore);
  return candidates.slice(0, 10);
};

/* ================== SISTEMA DE RETROALIMENTACIÓN EN RECHAZOS =================== */
export const getRejectionReason = ({ requiredRep = 40, coachRep = 20, badStreak = 0, hasRecentTitles = false, performanceScore = 0 }) => {
  if (badStreak >= 2 || performanceScore <= -2) {
    return {
      type: 'streak',
      title: 'Mala Dinámica Reciente',
      message: 'La directiva ha seguido tus últimos partidos y le preocupa la racha reciente de tu equipo. Buscamos un técnico en una dinámica más positiva.'
    };
  }

  if (requiredRep - coachRep > 15) {
    return {
      type: 'reputation',
      title: 'Reputación Insuficiente',
      message: 'Agradecemos tu interés, pero la junta directiva busca un perfil con mayor jerarquía y renombre internacional.'
    };
  }

  if (!hasRecentTitles) {
    return {
      type: 'trophies',
      title: 'Falta de Palmarés / Títulos',
      message: 'Para este proyecto exigimos un entrenador con experiencia reciente levantando trofeos o logrando ascensos directos.'
    };
  }

  return {
    type: 'reputation',
    title: 'Perfil no compatible',
    message: 'Agradecemos tu interés, pero la junta directiva busca un perfil con mayor jerarquía y renombre internacional.'
  };
};

/* ======================= GENERADOR DINÁMICO DE RUMORES ======================= */
export const generateRumors = (comps: Record<string, any> = {}, career: any = {}) => {
  const rumors = [];
  const compIds = Object.keys(comps || {}).filter(id => id.startsWith('L') && comps[id]?.type === 'league' && id !== 'C2' && id !== 'WC');
  const seenTeamIds = new Set();
  const seenIds = new Set();

  compIds.forEach(compId => {
    const comp = comps[compId];
    if (!comp || comp.type !== 'league' || compId === 'C2' || compId === 'WC') return;

    [1, 2, 3].forEach(div => {
      const teams = div === 3 ? comp.teams3 : div === 2 ? comp.teams2 : comp.teams;
      if (!Array.isArray(teams) || teams.length === 0) return;

      const sorted = sortStandings(teams);
      const total = sorted.length;

      // 1. Estatus de Técnico en Peligro (Tier 1/2/3 con derrotas o en zona de descenso)
      sorted.forEach((t, idx) => {
        if (!t || t.isFlag || t.region || (t as any).wcOrigin || t.id === career?.teamId) return;
        if (seenTeamIds.has(t.id)) return;
        const tier = tierOf(t);
        const inRelegation = idx >= total - 3;
        const heavyLosses = (t.l || 0) >= 3 && (t.w || 0) <= 1 && (t.p || 0) >= 4;

        if ((inRelegation || heavyLosses) && tier >= 2 && rumors.length < 6) {
          seenTeamIds.add(t.id);
          const rumorId = `rumor-danger-${compId}-${div}-${t.id}-${rumors.length}`;
          if (!seenIds.has(rumorId)) {
            seenIds.add(rumorId);
            rumors.push({
              id: rumorId,
              type: 'danger',
              tag: 'RUMOR',
              text: `La junta directiva de ${t.name} evalúa el futuro de su DT tras los últimos resultados.`
            });
          }
        }
      });

      // 2. Aviso de Vacante Disponible
      const needyClub = sorted.find(t => t && (t.p || 0) >= 6 && t.pts <= 4 && t.id !== career?.teamId && !seenTeamIds.has(t.id));
      if (needyClub && rumors.length < 8) {
        seenTeamIds.add(needyClub.id);
        const rumorId = `rumor-vacancy-${compId}-${div}-${needyClub.id}-${rumors.length}`;
        if (!seenIds.has(rumorId)) {
          seenIds.add(rumorId);
          rumors.push({
            id: rumorId,
            type: 'vacancy',
            tag: 'VACANTE',
            text: `${needyClub.name} busca oficialmente nuevo director técnico en el mercado.`
          });
        }
      }
    });

    // 3. Pistas de Expectativa / Prensa General
    if (comp.name && rumors.length < 10) {
      const rumorId = `rumor-press-${compId}-${rumors.length}`;
      if (!seenIds.has(rumorId)) {
        seenIds.add(rumorId);
        rumors.push({
          id: rumorId,
          type: 'press',
          tag: 'PRENSA',
          text: `Crece la presión sobre los banquillos en la lucha por el título de la ${comp.name}.`
        });
      }
    }
  });

  // Fallbacks universales si no hay suficientes
  if (rumors.length === 0) {
    rumors.push(
      { id: 'fallback-press-1', type: 'press', tag: 'PRENSA', text: 'El mercado de directores técnicos se agita de cara a la próxima ventana de fichajes.' },
      { id: 'fallback-rumor-2', type: 'rumor', tag: 'RUMOR', text: 'Varios clubes de primera división envían ojeadores para monitorear tácticas emergentes.' },
      { id: 'fallback-market-3', type: 'press', tag: 'MERCADO', text: 'Los representantes de entrenadores buscan proyectos ambiciosos en las principales ligas.' }
    );
  }

  return rumors;
};

/* =============================== DESPIDOS =================================
 * Directiva exigente: la probabilidad crece con el fracaso en objetivos,
 * mala racha acumulada y colapso de confianza.
 */
export const fireChance = ({
  objective,
  score = 0,
  objectivesMet = 0,
  badStreak = 0,
  tier = 1,
  boardConfidenceScore,
  boardStrictness = 'exigente',
  reputation
}: {
  objective?: any;
  score?: number;
  objectivesMet?: number;
  badStreak?: number;
  tier?: number;
  boardConfidenceScore?: number;
  boardStrictness?: BoardStrictness | string;
  reputation?: number;
}) => {
  const profile = getBoardStrictnessProfile(boardStrictness);
  if (objective?.fire) return 1;

  // Crédito por reputación del mánager respecto al tier (estilo FM: un técnico consagrado en un club modesto tiene más respaldo)
  const tierRepBaseline = tier >= 4 ? 75 : tier === 3 ? 55 : tier === 2 ? 35 : 15;
  const repRelief = (typeof reputation === 'number' && (reputation - tierRepBaseline) >= 20 && profile.id !== 'implacable')
    ? -0.08 * profile.repCushionScale
    : 0;

  if (!objective?.riskFire) {
    if (score <= -3 && objectivesMet === 0) return Math.max(0.1, Math.min(1, Math.round((0.55 + profile.fireChanceOffset + repRelief) * 100) / 100));
    if (badStreak >= 2 && score <= -2 && objectivesMet === 0) return Math.max(0.1, Math.min(1, Math.round((0.35 + profile.fireChanceOffset + repRelief) * 100) / 100));
    if (typeof boardConfidenceScore === 'number' && boardConfidenceScore < 30 && score <= -1) return Math.max(0.1, Math.min(1, Math.round((0.45 + profile.fireChanceOffset + repRelief) * 100) / 100));
    return 0;
  }
  let p = 0.72 + profile.fireChanceOffset + repRelief;
  if (score <= -3) p = 0.96 + Math.max(0, profile.fireChanceOffset) + repRelief;
  else if (score <= -2) p = 0.88 + profile.fireChanceOffset + repRelief;
  else if (score <= -1) p = 0.78 + profile.fireChanceOffset + repRelief;
  if (objectivesMet === 0) p += 0.12;
  if (objectivesMet >= 2) p -= 0.22;
  if (badStreak >= 1) p += 0.15;
  if (typeof boardConfidenceScore === 'number' && boardConfidenceScore < 35) p += 0.12;
  if (tier >= 4) p += 0.08;
  return Math.max(0.18, Math.min(1, Math.round(p * 100) / 100));
};

export interface MidSeasonBoardEvalResult {
  shouldFire: boolean;
  reason?: string;
  boardConfidence?: ReturnType<typeof calculateBoardConfidence>;
  ultimatumOutcome?: 'issued' | 'ongoing' | 'passed';
  nextUltimatum?: ActiveBoardUltimatum | null;
  ultimatumCooldownUntilMatchday?: number;
  ultimatumModal?: UltimatumModalData | null;
  repPenalty?: number;
  repAfter?: number;
  rescueOffers?: any[];
  seasonHistoryEntry?: any;
  dismissalModal?: any;
}

/**
 * Evaluación pura de despido inmediato y ultimátum en mitad de temporada.
 * Respeta margen inicial antes de ejecutar un ultimátum (J.6+) o cese directo (J.8+)
 * y cede la última jornada al balance oficial de cierre.
 */
export const evaluateMidSeasonDismissal = ({
  career,
  teams,
  position,
  reputation,
  seasonLog = [],
  played = 0,
  totalRounds = 38,
  season = 1,
  comps = {},
  leagueNames = {},
  clInfo = null,
  uelInfo = null,
  ueclInfo = null,
  ncInfo = null,
  clQualified = false,
  uelQualified = false,
  ueclQualified = false,
  previousBoardConfidenceScore,
  currentWeek = null,
  gameMode = 'technical'
}: {
  career: any;
  teams: any[];
  position: number;
  reputation?: number;
  seasonLog?: any[];
  played: number;
  totalRounds?: number;
  season?: number;
  comps?: Record<string, any>;
  leagueNames?: Record<string, string>;
  clInfo?: any;
  uelInfo?: any;
  ueclInfo?: any;
  ncInfo?: any;
  clQualified?: boolean;
  uelQualified?: boolean;
  ueclQualified?: boolean;
  previousBoardConfidenceScore?: number;
  currentWeek?: number | null;
  gameMode?: 'technical' | 'worldcup' | 'custom';
}): MidSeasonBoardEvalResult => {
  if (!career?.active || career?.fired || career?.pendingNextSeasonContract) return { shouldFire: false };
  if (career.compId === 'C2') return { shouldFire: false };
  const matchesManaged = getMatchesManagedAtClub(career, played, season);
  if (matchesManaged < 6 || (totalRounds > 0 && played >= totalRounds)) {
    return { shouldFire: false };
  }

  const strictness = (career.boardStrictness || 'exigente') as BoardStrictness;
  const profile = getBoardStrictnessProfile(strictness);
  const team = (teams || []).find((t: any) => t.id === career.teamId) || null;
  const tier = career.tier || 1;
  const boardState = resolveCareerBoardState({
    career,
    teams,
    team,
    position,
    reputation,
    pe: career?.pe || 0,
    seasonLog,
    played,
    totalRounds,
    season,
    clInfo,
    uelInfo,
    ueclInfo,
    ncInfo,
    clQualified,
    uelQualified,
    ueclQualified
  });
  const {
    coreObjectives,
    objectivesMet,
    performance,
    objective,
    expected,
    boardConfidence
  } = boardState;

  const leagueLog = (seasonLog || []).filter((l: any) => l && !l.isChampions && !l.isEuropaLeague && !l.isUel && !l.isConferenceLeague && !l.isUecl && !l.isNationalCup && !l.isNc && !l.isWorldCup);
  let consecutiveLosses = 0;
  let consecutiveWinless = 0;
  for (const item of leagueLog) {
    if (item.result === 'L') consecutiveLosses += 1;
    else break;
  }
  for (const item of leagueLog) {
    if (item.result === 'L' || item.result === 'D') consecutiveWinless += 1;
    else break;
  }

  const totalTeams = teams?.length || 20;
  const inRelegation = position >= Math.max(2, totalTeams - 2);
  const firstThirdThreshold = Math.max(10, Math.round((totalRounds || 38) * 0.3));
  const compName = leagueNames[career.compId] || comps?.[career.compId]?.name || '';
  const teamName = team?.name || career.teamName || 'Club';

  const buildDismissalPayload = (reason: string) => {
    const repPenalty = tier >= 4 ? 10 : tier === 3 ? 8 : 6;
    const repAfter = clampRep((reputation ?? career.reputation ?? 10) - repPenalty);
    const rescueOffers = buildOffers({
      comps,
      career,
      performance: { ...performance, score: Math.min(performance.score, -2), label: 'Despedido en curso' },
      reputation: repAfter,
      season,
      currentWeek,
      gameMode,
      leagueNames,
      kind: 'fired',
      objectivesMet,
      isSeasonEnd: false,
      objective,
      currentTeamStrength: strengthOf(team)
    });

    const seasonHistoryEntry = {
      season,
      teamName,
      compName,
      div: career.div,
      pts: team?.pts || 0,
      position,
      performance: `${performance.label} (J.${played})`,
      repAfter,
      note: reason,
      objectivesMet,
      objectivesTotal: coreObjectives.length,
      clResult: null,
      promoted: false,
      fired: true,
      midSeasonFired: true,
      isLeagueChampion: false,
      isClChampion: false,
      isUelChampion: false
    };

    const dismissalModal = {
      id: `dismiss-${season}-${played}-${career.teamId}`,
      season,
      matchday: played,
      isEndOfSeason: false,
      teamName,
      compName,
      div: career.div,
      tier,
      color1: team?.color1,
      color2: team?.color2,
      isFlag: team?.isFlag,
      position,
      expected,
      totalTeams,
      boardConfidenceScore: boardConfidence.score,
      previousBoardConfidenceScore: typeof previousBoardConfidenceScore === 'number' ? previousBoardConfidenceScore : undefined,
      reason,
      repPenalty,
      repAfter,
      offersCount: rescueOffers.length
    };

    return {
      shouldFire: true,
      reason,
      boardConfidence,
      nextUltimatum: null,
      repPenalty,
      repAfter,
      rescueOffers,
      seasonHistoryEntry,
      dismissalModal
    };
  };

  // 1) Si ya hay un Ultimátum activo, actualizar su progreso tras el partido de liga recién jugado
  const activeUlt = career.activeUltimatum as ActiveBoardUltimatum | null | undefined;
  if (activeUlt && activeUlt.matchesLeft > 0) {
    const latestRes = (leagueLog[0]?.result === 'W' || leagueLog[0]?.result === 'D' || leagueLog[0]?.result === 'L')
      ? (leagueLog[0].result as 'W' | 'D' | 'L')
      : 'L';
    const matchPts = latestRes === 'W' ? 3 : latestRes === 'D' ? 1 : 0;
    const nextPoints = (activeUlt.pointsEarned || 0) + matchPts;
    const nextLeft = Math.max(0, (activeUlt.matchesLeft || 1) - 1);
    const nextResults = [...(activeUlt.results || []), latestRes];

    if (nextPoints >= activeUlt.targetPoints) {
      const cooldownUntilMatchday = played + 4;
      const passedBoardState = resolveCareerBoardState({
        career,
        teams,
        team,
        position,
        reputation,
        pe: career?.pe || 0,
        seasonLog,
        played,
        totalRounds,
        season,
        clInfo,
        uelInfo,
        ncInfo,
        clQualified,
        uelQualified,
        ultimatumCooldownUntilMatchday: cooldownUntilMatchday
      });
      const ultimatumModal: UltimatumModalData = {
        id: `ult-pass-${season}-${played}-${career.teamId}`,
        kind: 'passed',
        season,
        matchday: played,
        teamName,
        compName,
        div: career.div,
        tier,
        color1: team?.color1,
        color2: team?.color2,
        isFlag: team?.isFlag,
        position,
        expected,
        boardConfidenceScore: passedBoardState.boardConfidence.score,
        previousBoardConfidenceScore: typeof previousBoardConfidenceScore === 'number'
          ? previousBoardConfidenceScore
          : boardConfidence.score,
        matchesTotal: activeUlt.matchesTotal,
        targetPoints: activeUlt.targetPoints,
        pointsEarned: nextPoints,
        results: nextResults,
        reason: `Has cumplido la exigencia de la directiva (${nextPoints}/${activeUlt.targetPoints} pts) y salvas el puesto.`
      };
      return {
        shouldFire: false,
        boardConfidence: passedBoardState.boardConfidence,
        ultimatumOutcome: 'passed' as const,
        nextUltimatum: null,
        ultimatumCooldownUntilMatchday: cooldownUntilMatchday,
        ultimatumModal
      };
    }

    const maxPossiblePoints = nextPoints + nextLeft * 3;
    if (maxPossiblePoints < activeUlt.targetPoints || nextLeft <= 0) {
      return buildDismissalPayload(
        `No superaste el ultimátum de la junta directiva: sumaste ${nextPoints} de ${activeUlt.targetPoints} puntos exigidos en ${activeUlt.matchesTotal} jornadas.`
      );
    }

    return {
      shouldFire: false,
      boardConfidence,
      ultimatumOutcome: 'ongoing' as const,
      nextUltimatum: {
        ...activeUlt,
        pointsEarned: nextPoints,
        matchesLeft: nextLeft,
        results: nextResults
      }
    };
  }

  // 2) Despido directo sin esperar ultimátum si hay colapso catastrófico (respetando periodo de adaptación por perfil)
  const effectiveRep = reputation ?? career.reputation ?? 10;
  const tierRepBaseline = tier >= 4 ? 75 : tier === 3 ? 55 : tier === 2 ? 35 : 15;
  const hasBoardCredit = (effectiveRep - tierRepBaseline) >= 15 && profile.id !== 'implacable';
  const isSurvivalSafe = tier <= 2 && !inRelegation && position <= expected;
  const effectiveLossStreakFire = profile.lossStreakFire + (tier === 1 ? 1 : 0) + (hasBoardCredit ? 1 : 0);
  const effectiveWinlessUltimatum = profile.winlessUltimatum + (hasBoardCredit && tier <= 2 ? 1 : 0);

  if (matchesManaged >= profile.minMatchesForDirectFire) {
    let directReason: string | null = null;
    if (boardConfidence.score <= profile.collapseThreshold) {
      directReason = `La confianza de la junta directiva ha colapsado (${boardConfidence.score}%) tras una dinámica insostenible.`;
    } else if (
      consecutiveLosses >= effectiveLossStreakFire &&
      boardConfidence.score < profile.lossStreakMaxConf &&
      !(isSurvivalSafe && profile.id !== 'implacable')
    ) {
      directReason = `${consecutiveLosses} derrotas consecutivas en liga han agotado la paciencia de la directiva (${boardConfidence.score}% de confianza).`;
    } else if (played >= firstThirdThreshold && matchesManaged >= Math.max(10, profile.minMatchesForDirectFire + 2) && boardConfidence.score <= (profile.collapseThreshold + 10)) {
      if (tier >= 4 && position >= 7) {
        directReason = `Marchas ${position}º con un gigante de ${career.div >= 2 ? 'la categoría' : 'Primera División'}; la directiva considera inaceptable quedar fuera de la lucha arriba.`;
      } else if (inRelegation && consecutiveWinless >= 5 && (tier >= 2 || position > expected)) {
        directReason = `El equipo sigue hundido en zona de descenso (${position}º) tras ${consecutiveWinless} jornadas sin ganar.`;
      } else if (objective.fire && performance.score <= -2) {
        directReason = `Caída grave respecto al objetivo exigido (${position}º vs ${expected}º esperado); la junta decide un relevo inmediato.`;
      } else if (performance.score <= -3 && consecutiveWinless >= 5) {
        directReason = `Rendimiento crítico (${position}º vs ${expected}º esperado) y ${consecutiveWinless} partidos sin victoria.`;
      }
    }
    if (directReason) {
      return buildDismissalPayload(directReason);
    }
  }

  // 3) Emisión de Ultimátum formal (3 o 4 partidos según perfil) antes de cortar al técnico
  const remainingRounds = totalRounds > 0 ? totalRounds - played : 10;
  const cooldownUntil = career.ultimatumCooldownUntilMatchday || 0;
  const ultimatumMatches = profile.ultimatumMatches || 3;
  if (matchesManaged >= profile.minMatchesForUltimatum && remainingRounds >= ultimatumMatches && played > cooldownUntil) {
    let ultimatumReason: string | null = null;
    if (boardConfidence.score <= profile.ultimatumThreshold) {
      ultimatumReason = `La confianza de la junta cayó al ${boardConfidence.score}% y exige una reacción inmediata en liga.`;
    } else if (consecutiveWinless >= effectiveWinlessUltimatum && position > expected) {
      ultimatumReason = `Acumulas ${consecutiveWinless} jornadas seguidas sin ganar (${position}º vs ${expected}º esperado); la directiva exige puntos ya.`;
    } else if (tier >= 4 && played >= firstThirdThreshold && position >= 6 && boardConfidence.score <= 48) {
      ultimatumReason = `Marchas ${position}º con un gigante de ${career.div >= 2 ? 'la categoría' : 'Primera División'}; la directiva te da un último margen para reaccionar.`;
    }

    if (ultimatumReason) {
      const targetPoints = profile.targetPointsByTier[Math.min(3, Math.max(0, tier - 1))] ?? 4;
      const matchesTotal = ultimatumMatches;
      const nextUltimatum: ActiveBoardUltimatum = {
        id: `ult-${season}-${played}-${career.teamId}`,
        issuedAtMatchday: played,
        matchesTotal,
        matchesLeft: matchesTotal,
        targetPoints,
        pointsEarned: 0,
        startConfidence: boardConfidence.score,
        reason: ultimatumReason,
        results: []
      };
      const ultimatumModal: UltimatumModalData = {
        id: nextUltimatum.id,
        kind: 'issued',
        season,
        matchday: played,
        teamName,
        compName,
        div: career.div,
        tier,
        color1: team?.color1,
        color2: team?.color2,
        isFlag: team?.isFlag,
        position,
        expected,
        boardConfidenceScore: boardConfidence.score,
        previousBoardConfidenceScore: typeof previousBoardConfidenceScore === 'number' ? previousBoardConfidenceScore : undefined,
        matchesTotal,
        targetPoints,
        pointsEarned: 0,
        results: [],
        reason: ultimatumReason
      };
      return {
        shouldFire: false,
        boardConfidence,
        ultimatumOutcome: 'issued' as const,
        nextUltimatum,
        ultimatumModal
      };
    }
  }

  return { shouldFire: false, boardConfidence };
};


// Los 5 equipos con estadísticas más mediocres de una división
export const worstTeams = (teams, count = 5) => {
  return [...(teams || [])]
    .filter(t => t && !t.isFlag && !t.region && !(t as any).wcOrigin)
    .sort((a, b) => strengthOf(a) - strengthOf(b) || (a.name || '').localeCompare(b.name || ''))
    .slice(0, count);
};

/** Trayectoria: sólo los cambios de club, sin repetir información por temporada. */
export const careerSpells = (history = []) => {
  const asc = [...history].sort((a, b) => a.season - b.season);
  const spells = [];
  asc.forEach(s => {
    const last = spells[spells.length - 1];
    if (last && last.teamName === s.teamName && last.compName === s.compName) {
      last.to = s.season;
      last.seasons += 1;
      last.bestPosition = Math.min(last.bestPosition, s.position || 99);
      last.repAfter = s.repAfter;
      return;
    }
    spells.push({
      teamName: s.teamName,
      compName: s.compName,
      from: s.season,
      to: s.season,
      seasons: 1,
      bestPosition: s.position || 99,
      repAfter: s.repAfter,
      arrival: s.arrival || (spells.length === 0 ? 'Inicio de carrera' : 'Cambio de club')
    });
  });
  return spells.reverse();
};

/* ======================== MOTOR ESTANDARIZADO DE DADOS 1D6 ========================
 * Mecánica pura 1D6:
 * - Ocasión (ATT vs DEF): 1D6 ataque (<= ATT es tiro) y 1D6 defensa (> DEF es gol).
 * - Penalti (ATT vs DEF): 1D6 ataque (<= ATT) y 1D6 portero (> DEF es gol).
 */

export const roll1D6 = (): number => Math.floor(Math.random() * 6) + 1;

export const simOpportunity = (att: number = 1, def: number = 1): boolean => {
  const attackRoll = roll1D6();
  if (attackRoll > (att || 1)) return false;
  const defenseRoll = roll1D6();
  return defenseRoll > (def || 1);
};

export const simPenalty = (att: number = 1, def: number = 1): boolean => {
  return (roll1D6() <= (att || 1)) && (roll1D6() > (def || 1));
};

export const simMatchGoals = (
  oppH: number = 0,
  attH: number = 1,
  defA: number = 1,
  oppA: number = 0,
  attA: number = 1,
  defH: number = 1
): { sh: number; sa: number } => {
  let sh = 0;
  let sa = 0;
  for (let i = 0; i < (oppH || 0); i++) {
    if (simOpportunity(attH, defA)) sh++;
  }
  for (let i = 0; i < (oppA || 0); i++) {
    if (simOpportunity(attA, defH)) sa++;
  }
  return { sh, sa };
};

export const simPenaltyShootout = (
  attH: number = 1,
  defA: number = 1,
  attA: number = 1,
  defH: number = 1
): { scoreH: number; scoreA: number } => {
  let spH = 0, spA = 0, shH = 0, shA = 0;
  for (let i = 0; i < 5; i++) {
    if (simPenalty(attH, defA)) spH++;
    shH++;
    if (spH > spA + (5 - shA) || spA > spH + (5 - shH)) break;
    if (simPenalty(attA, defH)) spA++;
    shA++;
    if (spH > spA + (5 - shA) || spA > spH + (5 - shH)) break;
  }
  let suddenCount = 0;
  while (spH === spA && suddenCount++ < 30) {
    if (simPenalty(attH, defA)) spH++;
    if (simPenalty(attA, defH)) spA++;
  }
  if (spH === spA) {
    if (roll1D6() <= 3) spH++; else spA++;
  }
  return { scoreH: spH, scoreA: spA };
};

export const getSpecialOfficeWeeks = (totalLeagueMatchdays = 38) => {
  const totalRounds = Math.max(10, totalLeagueMatchdays || 38);
  const midPoint = Math.floor(totalRounds / 2); // Ecuador del torneo (ej: J17 en 34, J19 en 38, J21 en 42)
  const break1 = Math.max(2, Math.min(midPoint - 4, Math.round(totalRounds * 0.16))); // J5-J6 en 38
  const break2 = Math.max(break1 + 2, Math.min(midPoint - 1, Math.round(totalRounds * 0.35))); // J12-J13 en 38
  const break3 = Math.max(midPoint + 2, Math.min(totalRounds - 2, Math.round(totalRounds * 0.72))); // J27 en 38, J24 en 34

  const w1 = 1;
  const wBreak1 = break1 + 2;
  const wBreak2 = break2 + 3;
  const wWinter = midPoint + 4;
  const wBreak3 = break3 + 5;

  return [
    {
      week: w1,
      triggerAfterMd: 0,
      title: 'Apertura de Mercado de Verano',
      subtitle: 'Planificación de Temporada y Mercado Laboral',
      desc: 'Ventana oficial de fichajes y contratación de directores técnicos antes del arranque de la liga. Momento ideal para postularte a un nuevo banquillo.',
      isMarket: true
    },
    {
      week: wBreak1,
      triggerAfterMd: break1,
      title: 'Parón Internacional · Semana de Oficina',
      subtitle: 'Ventana FIFA de Selecciones',
      desc: `Semana de descanso liguero por compromisos internacionales (tras la Jornada ${break1}). Trabajo de táctica y recuperación física en la ciudad deportiva.`,
      isMarket: false
    },
    {
      week: wBreak2,
      triggerAfterMd: break2,
      title: 'Parón Internacional · Semana de Oficina',
      subtitle: 'Compromisos Internacionales',
      desc: `Parón en las principales ligas europeas (tras la Jornada ${break2}). Sesión de preparación y análisis del rendimiento tras el primer tercio del torneo.`,
      isMarket: false
    },
    {
      week: wWinter,
      triggerAfterMd: midPoint,
      title: 'Apertura de Mercado de Invierno',
      subtitle: 'Ecuador del Campeonato y Mercado Laboral',
      desc: `Concluida la primera vuelta (Jornada ${midPoint} de ${totalRounds}), se abre la ventana oficial de invierno para relevo y contratación de técnicos en crisis o proyectos ambiciosos.`,
      isMarket: true
    },
    {
      week: wBreak3,
      triggerAfterMd: break3,
      title: 'Parón Internacional · Semana de Oficina',
      subtitle: 'Último Parón Internacional',
      desc: `Última ventana FIFA antes de afrontar las jornadas decisivas del campeonato (tras la Jornada ${break3}). Ajustes tácticos y preparación física final.`,
      isMarket: false
    }
  ];
};

export const SPECIAL_OFFICE_WEEKS = getSpecialOfficeWeeks(38);

export const calculateCurrentSeasonWeek = (matchdaysPlayed = 0, completedOfficeWeeks = [], totalLeagueMatchdays = 38) => {
  const completed = Array.isArray(completedOfficeWeeks) ? completedOfficeWeeks : [];
  const officeWeeks = getSpecialOfficeWeeks(totalLeagueMatchdays).sort((a, b) => a.triggerAfterMd - b.triggerAfterMd || a.week - b.week);
  const totalWeeks = (totalLeagueMatchdays || 38) + officeWeeks.length;
  
  // 1. Comprobar si hay una semana especial de oficina pendiente que corresponda a las jornadas disputadas
  // Se busca la primera en orden cronológico donde se haya alcanzado su trigger y no haya sido completada aún
  const activeOffice = officeWeeks.find(w => matchdaysPlayed >= w.triggerAfterMd && !completed.includes(w.week));
  if (activeOffice) {
    return {
      week: activeOffice.week,
      isOfficeWeek: true,
      isMarketOpen: !!activeOffice.isMarket,
      officeInfo: activeOffice,
      totalWeeks
    };
  }

  // 2. Si no es semana de oficina activa, calcular el número de semana de calendario (1 a totalWeeks)
  let officeOffset = 0;
  officeWeeks.forEach(ow => {
    if (completed.includes(ow.week)) {
      officeOffset += 1;
    }
  });

  const week = Math.min(totalWeeks, Math.max(1, matchdaysPlayed + officeOffset + 1));

  // Comprobar si la semana calculada coincide con una de las 2 ventanas anuales (Verano 1-2 / Invierno 21-24)
  const isMarketPeriod = isTransferMarketOpen(week) || officeWeeks.some(ow => ow.isMarket && (ow.week === week || (matchdaysPlayed >= ow.triggerAfterMd && !completed.includes(ow.week))));

  return {
    week,
    isOfficeWeek: false,
    isMarketOpen: isMarketPeriod,
    officeInfo: null,
    totalWeeks
  };
};

export const getChampionsScheduledWeeks = (totalLeagueMatchdays = 38) => {
  const totalRounds = Math.max(10, totalLeagueMatchdays || 38);
  const officeWeeks = getSpecialOfficeWeeks(totalRounds);
  const totalWeeks = totalRounds + officeWeeks.length;

  // Distribución armónica y proporcional de las 13 fechas de Champions (Grupos J1-J6, Octavos Ida/Vta, Cuartos Ida/Vta, Semis Ida/Vta, Final)
  const targets = [
    { clRoundIdx: 0, phaseKey: 'groups_1', label: 'Champions · Grupos J1', shortLabel: 'UCL J1', ratio: 0.09 },
    { clRoundIdx: 1, phaseKey: 'groups_2', label: 'Champions · Grupos J2', shortLabel: 'UCL J2', ratio: 0.16 },
    { clRoundIdx: 2, phaseKey: 'groups_3', label: 'Champions · Grupos J3', shortLabel: 'UCL J3', ratio: 0.23 },
    { clRoundIdx: 3, phaseKey: 'groups_4', label: 'Champions · Grupos J4', shortLabel: 'UCL J4', ratio: 0.30 },
    { clRoundIdx: 4, phaseKey: 'groups_5', label: 'Champions · Grupos J5', shortLabel: 'UCL J5', ratio: 0.37 },
    { clRoundIdx: 5, phaseKey: 'groups_6', label: 'Champions · Grupos J6', shortLabel: 'UCL J6', ratio: 0.44 },
    { clRoundIdx: 6, phaseKey: 'Octavos_leg1', label: 'Champions · Octavos (Ida)', shortLabel: 'UCL 1/8 Ida', ratio: 0.58 },
    { clRoundIdx: 7, phaseKey: 'Octavos_leg2', label: 'Champions · Octavos (Vuelta)', shortLabel: 'UCL 1/8 Vta', ratio: 0.65 },
    { clRoundIdx: 8, phaseKey: 'Cuartos_leg1', label: 'Champions · Cuartos (Ida)', shortLabel: 'UCL 1/4 Ida', ratio: 0.74 },
    { clRoundIdx: 9, phaseKey: 'Cuartos_leg2', label: 'Champions · Cuartos (Vuelta)', shortLabel: 'UCL 1/4 Vta', ratio: 0.79 },
    { clRoundIdx: 10, phaseKey: 'Semis_leg1', label: 'Champions · Semis (Ida)', shortLabel: 'UCL Semis Ida', ratio: 0.86 },
    { clRoundIdx: 11, phaseKey: 'Semis_leg2', label: 'Champions · Semis (Vuelta)', shortLabel: 'UCL Semis Vta', ratio: 0.91 },
    { clRoundIdx: 12, phaseKey: 'Final', label: 'Champions · Gran Final', shortLabel: 'UCL Final', ratio: 0.98 }
  ];

  let lastAssigned = 1;
  return targets.map((t, idx) => {
    let ideal = Math.round(t.ratio * totalWeeks);
    if (idx === targets.length - 1) {
      ideal = totalWeeks;
    }
    let assigned = Math.max(lastAssigned + 1, Math.min(totalWeeks, ideal));
    lastAssigned = assigned;
    return {
      clRoundIdx: t.clRoundIdx,
      phaseKey: t.phaseKey,
      label: t.label,
      shortLabel: t.shortLabel,
      defaultWeek: assigned
    };
  });
};

export const getEuropaLeagueScheduledWeeks = () => [
  { uelRoundIdx: 0, phaseKey: 'swiss_j1', phaseName: 'swiss', isVuelta: false, label: 'Europa League · Fase de Liga (J1)', shortLabel: 'UEL J1', defaultWeek: 7 },
  { uelRoundIdx: 1, phaseKey: 'swiss_j2', phaseName: 'swiss', isVuelta: false, label: 'Europa League · Fase de Liga (J2)', shortLabel: 'UEL J2', defaultWeek: 9 },
  { uelRoundIdx: 2, phaseKey: 'swiss_j3', phaseName: 'swiss', isVuelta: false, label: 'Europa League · Fase de Liga (J3)', shortLabel: 'UEL J3', defaultWeek: 11 },
  { uelRoundIdx: 3, phaseKey: 'swiss_j4', phaseName: 'swiss', isVuelta: false, label: 'Europa League · Fase de Liga (J4)', shortLabel: 'UEL J4', defaultWeek: 14 },
  { uelRoundIdx: 4, phaseKey: 'swiss_j5', phaseName: 'swiss', isVuelta: false, label: 'Europa League · Fase de Liga (J5)', shortLabel: 'UEL J5', defaultWeek: 16 },
  { uelRoundIdx: 5, phaseKey: 'swiss_j6', phaseName: 'swiss', isVuelta: false, label: 'Europa League · Fase de Liga (J6)', shortLabel: 'UEL J6', defaultWeek: 18 },
  { uelRoundIdx: 6, phaseKey: 'Dieciseisavos_leg1', phaseName: 'Dieciseisavos', isVuelta: false, label: 'Europa League · Play-offs (Ida)', shortLabel: 'UEL PO Ida', defaultWeek: 23 },
  { uelRoundIdx: 7, phaseKey: 'Dieciseisavos_leg2', phaseName: 'Dieciseisavos', isVuelta: true, label: 'Europa League · Play-offs (Vuelta)', shortLabel: 'UEL PO Vta', defaultWeek: 24 },
  { uelRoundIdx: 8, phaseKey: 'Cuartos_leg1', phaseName: 'Cuartos', isVuelta: false, label: 'Europa League · Cuartos (Ida)', shortLabel: 'UEL 1/4 Ida', defaultWeek: 30 },
  { uelRoundIdx: 9, phaseKey: 'Cuartos_leg2', phaseName: 'Cuartos', isVuelta: true, label: 'Europa League · Cuartos (Vuelta)', shortLabel: 'UEL 1/4 Vta', defaultWeek: 32 },
  { uelRoundIdx: 10, phaseKey: 'Semis_leg1', phaseName: 'Semis', isVuelta: false, label: 'Europa League · Semis (Ida)', shortLabel: 'UEL Semis Ida', defaultWeek: 34 },
  { uelRoundIdx: 11, phaseKey: 'Semis_leg2', phaseName: 'Semis', isVuelta: true, label: 'Europa League · Semis (Vuelta)', shortLabel: 'UEL Semis Vta', defaultWeek: 36 },
  { uelRoundIdx: 12, phaseKey: 'Final', phaseName: 'Final', isVuelta: false, label: 'Europa League · Gran Final', shortLabel: 'UEL Final', defaultWeek: 39 }
];

export interface PendingNextSeasonContract {
  compId: string;
  compName: string;
  div: 1 | 2 | 3;
  teamId: number | string;
  teamName: string;
  tier: number;
  color1?: string;
  color2?: string;
  isFlag?: boolean;
  isNationalTeam?: boolean;
  startSeason: number;
  signingBonus: number;
  standingStatus?: string;
  requiredObjective?: string;
  contractObjectives?: any[];
  wasFiredBeforeSigning?: boolean;
  detachedFromPrevClub?: boolean;
}

export const DEFAULT_CAREER = {
  active: false,
  manager: 'Nuevo Técnico',
  compId: CAREER_LEAGUE_ID,
  div: CAREER_DIV,
  teamId: null,
  tier: 1,
  pe: 0,
  seasonPeEarned: 0,
  reputation: 10,
  startedSeason: 1,
  contractStart: 1,
  contractSeasons: CONTRACT_SEASONS,
  tactic: null,
  baseDist: null,
  seasonLog: [],
  seasonHistory: [],
  offers: [],
  fired: false,
  // Champions: la carrera se engancha a la Champions global ('C1'), no crea otra
  clSeason: null,
  clQualifiedFor: null,
  badStreak: 0,
  lastObjectivesMet: 0,
  lastProcessedSeason: 0,
  // Temporada en la que ya se firmó (renovación o precontrato): bloquea el balance de fichajes extra
  signedForSeason: 0,
  // Precontrato sellado para incorporarse al inicio (Semana 1) de la próxima temporada (estilo Football Manager)
  pendingNextSeasonContract: null as PendingNextSeasonContract | null,
  // Jornada y temporada de incorporación al club actual (margen de adaptación real en el nuevo proyecto)
  joinedMatchday: 0,
  joinedSeason: 1,
  // Club del primer contrato: si te despiden de él y era de los más humildes,
  // puedes volver a empezar allí
  firstTeamId: null,
  firstTeamCompId: null,
  firstTeamDiv: null,
  // Sistema de Entrenamiento & Salud
  medicalImmunityWeeks: 0,
  trainedMatchday: -1,
  trainedMatchKey: null as string | null,
  trainedLeagueMatchKey: null as string | null,
  trainedClMatchKey: null as string | null,
  trainedUelMatchKey: null as string | null,
  trainedNcMatchKey: null as string | null,
  trainedWcMatchKey: null as string | null,
  // Semanas especiales de oficina completadas
  completedOfficeWeeks: [],
  // Modal de resolución pendiente de candidatura
  pendingAppResolutionModal: null,
  // Modal de repechaje / no clasificación al Mundial ('C2')
  pendingWcPlayoff: null as WorldCupPlayoffState | null,
  // Modal de alerta de despido inmediato o de fin de temporada
  pendingDismissalModal: null,
  // Confianza oficial congelada al ejecutarse un despido (evita saltos visuales al limpiar seasonLog/PE)
  dismissalBoardConfidence: null as number | null,
  // Exigencia de la directiva y sistema de ultimátum
  boardStrictness: 'exigente' as BoardStrictness,
  activeUltimatum: null as ActiveBoardUltimatum | null,
  ultimatumCooldownUntilMatchday: 0,
  pendingUltimatumModal: null as UltimatumModalData | null,
  // Moral del Vestuario (0-100, neutro en 60) y Fatiga Física (0-100, fresco en 0)
  morale: 60,
  moraleTalkCooldown: 0,
  ultimoAlientoCooldown: 0,
  lastMoraleEvent: null as { delta: number; reason: string; source?: string } | null,
  pendingMoraleTalk: null as {
    tone: 'motivate' | 'demand' | 'calm';
    label: string;
    winBonus: number;
    lossPenalty?: number;
    drawPenalty?: number;
    lossDamageMultiplier?: number;
    boardWinBonus?: number;
  } | null,
  boardMoraleMomentum: 0,
  fatigue: 0,
  fatigueRotationActive: false,
  lastFatigueEvent: null as { delta: number; reason: string; scoreAfter?: number } | null,
  activeDilemma: null as any,
  nextDilemmaWeek: 6,
  lastDilemmaCheckedWeek: 0,
  recentDilemmaIds: [] as string[],
  pendingBoardEvent: null as any,
  activeBoardChallenge: null as any,
  nextBoardEventWeek: 14,
  lastBoardEventCheckedWeek: 0,
  boardEventsThisSeason: 0,
  boardEventTypesUsed: [] as string[],
  earlyRenewalRespondedSeason: 0,
  // Registro de estadísticas originales para restaurar el club si el DT cambia de equipo
  originalTeamStats: null,
  // Estadísticas agregadas de por vida e Historial de Leyenda
  stats: {
    matches: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    gf: 0,
    ga: 0
  },
  trophies: {
    leagues: 0,
    champions: 0,
    uel: 0,
    uecl: 0,
    nationalCups: 0,
    promotions: 0,
    worldCup: 0
  },
  lastSimulationFeedback: null,
  // Historial cara a cara acumulado entre clubes / selecciones
  h2h: {} as Record<string, H2HRecord>,
  // Postulación activa en mercado (máximo 1 activa, 3 semanas en revisión a ciegas)
  activeApplication: null,
  applicationHistory: []
};

// generateLeagueSchedule re-exportado desde ./leagueEngine para evitar duplicación.

/**
 * Generador de clave única para una jornada / eliminatoria de Champions League
 */
export const getChampionsMatchKey = (season: number = 1, phase: string = 'groups', matchday: number = 0) => {
  return `cl-${season}-${phase}-${matchday}`;
};

/**
 * Generador de clave única para una jornada / eliminatoria de Europa League
 */
export const getEuropaLeagueMatchKey = (season: number = 1, phase: string = 'Dieciseisavos', matchday: number = 0) => {
  return `uel-${season}-${phase}-${matchday}`;
};

/**
 * Generador de clave única para una jornada / eliminatoria de Conference League
 */
export const getConferenceLeagueMatchKey = (season: number = 1, phase: string = 'swiss', matchday: number = 0) => {
  return `uecl-${season}-${phase}-${matchday}`;
};

export const getNationalCupMatchKey = (season: number = 1, cupId: string = 'NC1', phase: string = 'PrimeraRonda', matchday: number = 0) => {
  return `nc-${season}-${cupId}-${phase}-${matchday}`;
};

export type InjuryScope = 'league' | 'C1' | 'C3' | 'C4' | 'C2' | 'NC' | 'next';

export interface ActiveInjuryLike {
  attr?: 'att' | 'opp' | 'def' | string;
  label?: string;
  matchday?: number;
  matchKey?: string | null;
  scope?: InjuryScope;
  penalty?: number;
  fromExtremeFatigue?: boolean;
}

export const inferInjuryScope = (injury?: ActiveInjuryLike | null): InjuryScope => {
  if (!injury) return 'league';
  if (
    injury.scope === 'C1' ||
    injury.scope === 'C3' ||
    injury.scope === 'C4' ||
    injury.scope === 'C2' ||
    injury.scope === 'NC' ||
    injury.scope === 'league' ||
    injury.scope === 'next'
  ) {
    return injury.scope;
  }
  const key = injury.matchKey || '';
  if (key.startsWith('cl-')) return 'C1';
  if (key.startsWith('uel-')) return 'C3';
  if (key.startsWith('uecl-')) return 'C4';
  if (key.startsWith('wc-')) return 'C2';
  if (key.startsWith('nc-')) return 'NC';
  return 'league';
};

export const isInjuryValidForScope = (
  injury: ActiveInjuryLike | null | undefined,
  {
    scope,
    matchKey,
    careerMd
  }: {
    scope: InjuryScope;
    matchKey?: string | null;
    careerMd?: number;
  }
): boolean => {
  if (!injury || !injury.attr) return false;
  const injScope = inferInjuryScope(injury);
  if (injScope === 'next') return true;
  if (injScope !== scope) return false;
  if (injury.matchKey) {
    return Boolean(matchKey && injury.matchKey === matchKey);
  }
  if (scope === 'league' && careerMd != null) {
    return injury.matchday === careerMd;
  }
  return false;
};

export const shouldKeepActiveInjury = (
  injury: ActiveInjuryLike | null | undefined,
  keys: {
    leagueMatchKey?: string | null;
    clMatchKey?: string | null;
    uelMatchKey?: string | null;
    ueclMatchKey?: string | null;
    wcMatchKey?: string | null;
    ncMatchKey?: string | null;
    careerMd?: number;
  }
): boolean => {
  if (!injury) return false;
  const injScope = inferInjuryScope(injury);
  if (injScope === 'next') return Boolean(injury.attr);
  const scopeMatchKey =
    injScope === 'C1'
      ? keys.clMatchKey
      : injScope === 'C3'
        ? keys.uelMatchKey
        : injScope === 'C4'
          ? keys.ueclMatchKey
          : injScope === 'C2'
            ? keys.wcMatchKey
            : injScope === 'NC'
              ? keys.ncMatchKey
              : keys.leagueMatchKey;
  return isInjuryValidForScope(injury, {
    scope: injScope,
    matchKey: scopeMatchKey,
    careerMd: keys.careerMd
  });
};

export const clearActiveInjuryForScope = <T extends ActiveInjuryLike>(
  injury: T | null | undefined,
  scope: InjuryScope
): T | null => {
  if (!injury) return null;
  const injScope = inferInjuryScope(injury);
  return injScope === scope || injScope === 'next' ? null : injury;
};

/**
 * Normaliza estadísticas acumuladas de carrera desde formatos legados (`matches`, `played`, `p/w/d/l`).
 */
export const normalizeCareerStats = (rawStats: any = null) => {
  const s = rawStats && typeof rawStats === 'object' ? rawStats : {};
  const wins = Number(s.wins ?? s.w ?? 0) || 0;
  const draws = Number(s.draws ?? s.d ?? 0) || 0;
  const losses = Number(s.losses ?? s.l ?? 0) || 0;
  const explicitMatches = Number(s.matches ?? s.played ?? s.p ?? 0) || 0;
  const matches = Math.max(explicitMatches, wins + draws + losses);
  return {
    matches,
    played: matches,
    wins,
    draws,
    losses,
    gf: Number(s.gf ?? 0) || 0,
    ga: Number(s.ga ?? 0) || 0
  };
};

/**
 * Acumula resultados de uno o varios partidos sobre las estadísticas vitalicias del mánager.
 */
export const accumulateCareerStats = (
  prevStats: any,
  delta: { matches?: number; wins?: number; draws?: number; losses?: number; gf?: number; ga?: number }
) => {
  const base = normalizeCareerStats(prevStats);
  const matches = base.matches + (delta.matches || 0);
  return {
    matches,
    played: matches,
    wins: base.wins + (delta.wins || 0),
    draws: base.draws + (delta.draws || 0),
    losses: base.losses + (delta.losses || 0),
    gf: base.gf + (delta.gf || 0),
    ga: base.ga + (delta.ga || 0)
  };
};

/**
 * Procesa una semana de evaluación a ciegas de candidatura activa y caducidad de ofertas en buzón.
 */
export const resolveCareerApplicationAndOffers = (
  careerState: any,
  {
    currentTeams = [],
    currentPosition = null,
    reputationOverride = null,
    matchdayLabel = 0,
    season = 1,
    currentWeek = null,
    gameMode = 'technical',
    wcComp = null
  }: {
    currentTeams?: any[];
    currentPosition?: number | null;
    reputationOverride?: number | null;
    matchdayLabel?: number;
    season?: number;
    currentWeek?: number | null;
    gameMode?: 'technical' | 'worldcup' | 'custom';
    wcComp?: any;
  } = {}
) => {
  let updatedActiveApp = careerState?.activeApplication || null;
  let updatedAppHistory = Array.isArray(careerState?.applicationHistory) ? [...careerState.applicationHistory] : [];
  let appResolutionModal: any = null;
  let newOffer: any = null;

  if (updatedActiveApp && updatedActiveApp.status === 'review') {
    const remaining = (updatedActiveApp.weeksRemaining ?? 3) - 1;
    if (remaining <= 0) {
      const trophies = careerState?.trophies || {};
      const hasRecentHistoryBonus = (trophies.leagues || 0) > 0
        || (trophies.champions || 0) > 0
        || (trophies.uel || 0) > 0
        || (trophies.uecl || 0) > 0
        || (trophies.nationalCups || 0) > 0
        || (trophies.promotions || 0) > 0
        || (trophies.worldCup || 0) > 0;
      const repToEval = reputationOverride !== null && reputationOverride !== undefined
        ? reputationOverride
        : (careerState?.reputation || 10);

      let evalPerfScore = 0;
      let evalPos: number | null = null;
      let evalExpPos: number | null = null;

      if (careerState?.compId === 'C2') {
        const wcPool = Array.isArray(wcComp?.teams) && wcComp.teams.length > 0 ? wcComp.teams : currentTeams;
        const wcTeam = (wcPool || []).find(
          (t: any) => t && (t.id === careerState?.teamId || (careerState?.teamName && t.name === careerState.teamName))
        ) || null;
        const wcLog = Array.isArray(careerState?.seasonLog)
          ? careerState.seasonLog.filter((l: any) => l && l.isWorldCup)
          : [];
        const wcPlayed = wcTeam?.p ?? wcLog.length;
        const wcWins = wcTeam?.w ?? wcLog.filter((l: any) => l.result === 'W').length;
        const wcLosses = wcTeam?.l ?? wcLog.filter((l: any) => l.result === 'L').length;
        const currentTier = careerState?.tier || (wcTeam ? tierOf(wcTeam) : 1);
        const targetRank = currentTier >= 4 ? 3 : currentTier === 3 ? 2 : currentTier === 2 ? 1 : 0;

        const effectiveWcComp = wcComp || (wcPool?.length ? { teams: wcPool, phase: 'groups', groups: [] } : null);
        const wcSummary = effectiveWcComp
          ? resolveCupSummaryForTeam(effectiveWcComp, wcTeam?.name || careerState?.teamName, 'C2')
          : null;
        const wcOrder = ['groups', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'];
        const reachedPhase = wcSummary?.champion ? 'Final' : (wcSummary?.phase || 'groups');
        const reachedRank = Math.max(0, wcOrder.indexOf(reachedPhase));

        let groupPos: number | null = null;
        if (wcTeam && Array.isArray(effectiveWcComp?.groups)) {
          const grp = effectiveWcComp.groups.find((g: any) => Array.isArray(g.teamIds) && g.teamIds.includes(wcTeam.id));
          if (grp) {
            const grpSorted = sortStandings(wcPool.filter((t: any) => grp.teamIds.includes(t.id)));
            const idx = grpSorted.findIndex((t: any) => t.id === wcTeam.id);
            if (idx >= 0) groupPos = idx + 1;
          }
        }

        if (wcSummary?.champion) {
          evalPerfScore = 3;
        } else if (wcSummary?.eliminated) {
          if (reachedRank >= targetRank) evalPerfScore = 1;
          else if (reachedRank === targetRank - 1) evalPerfScore = -1;
          else evalPerfScore = -2;
        } else if (wcPlayed > 0) {
          if (reachedRank > targetRank || (targetRank >= 1 && reachedRank >= targetRank)) {
            evalPerfScore = 1;
          } else if (reachedPhase === 'groups') {
            if (wcWins >= 2 || (currentTier <= 2 && groupPos === 1)) evalPerfScore = 1;
            else if (wcPlayed >= 2 && wcWins === 0 && (wcLosses >= 2 || (groupPos !== null && groupPos >= 3))) evalPerfScore = -1;
            else evalPerfScore = 0;
          }
        }
      } else {
        const expPos = expectedPosition(currentTeams, careerState?.teamId);
        const pos = currentPosition || expPos;
        const currentPerf = readPerformance(pos, expPos);
        evalPerfScore = currentPerf?.score || 0;
        evalPos = pos;
        evalExpPos = expPos;
      }

      const evalRes = evaluateApplication({
        clubTier: updatedActiveApp.tier || 1,
        reputation: repToEval,
        performanceScore: evalPerfScore,
        position: evalPos,
        expected: evalExpPos,
        hasRecentHistoryBonus
      });

      const entryBase = {
        id: `app-res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        teamName: updatedActiveApp.teamName,
        compName: updatedActiveApp.compName,
        tier: updatedActiveApp.tier,
        matchday: matchdayLabel,
        accepted: evalRes.accepted,
        message: evalRes.message,
        rejectionType: evalRes.accepted ? null : evalRes.rejectionType
      };

      if (evalRes.accepted) {
        const isLateWeekOffer = typeof currentWeek === 'number' && currentWeek >= 30;
        newOffer = {
          id: `${season || 1}-${updatedActiveApp.compId}-${updatedActiveApp.div}-${updatedActiveApp.teamId}`,
          season: season || 1,
          targetSeason: isLateWeekOffer ? (season || 1) + 1 : (season || 1),
          isEndOfSeason: isLateWeekOffer,
          compId: updatedActiveApp.compId,
          compName: updatedActiveApp.compName,
          div: updatedActiveApp.div,
          teamId: updatedActiveApp.teamId,
          teamName: updatedActiveApp.teamName,
          color1: updatedActiveApp.color1,
          color2: updatedActiveApp.color2,
          isFlag: updatedActiveApp.isFlag,
          tier: updatedActiveApp.tier,
          standingStatus: updatedActiveApp.standingStatus || 'Media Tabla',
          requiredObjective: updatedActiveApp.requiredObjective || 'Cumplir los objetivos de la directiva',
          profile: updatedActiveApp.tier >= 4 ? 'Gigante de Primera' : updatedActiveApp.tier === 3 ? 'Top 6 / Europa' : 'Proyecto Deportivo',
          seasons: CONTRACT_SEASONS,
          reason: 'Candidatura formal aceptada por la junta directiva tras 3 semanas de evaluación.',
          fromApplication: true,
          weeksRemaining: 2
        };
      }

      updatedAppHistory = [entryBase, ...updatedAppHistory].slice(0, 30);
      appResolutionModal = {
        accepted: evalRes.accepted,
        teamName: updatedActiveApp.teamName,
        compName: updatedActiveApp.compName,
        tier: updatedActiveApp.tier,
        color1: updatedActiveApp.color1,
        color2: updatedActiveApp.color2,
        isFlag: updatedActiveApp.isFlag,
        message: evalRes.message,
        ...(evalRes.accepted ? { offer: newOffer } : { rejectionType: evalRes.rejectionType })
      };
      updatedActiveApp = null;
    } else {
      updatedActiveApp = {
        ...updatedActiveApp,
        weeksRemaining: remaining
      };
    }
  }

  const nextSeasonHasWc = gameMode === 'worldcup' || isWorldCupSeason((Number(season) || 1) + 1);
  const wcStartedNow = Boolean(
    wcComp && ((wcComp.matchday || 0) > 0 || (wcComp.phase && wcComp.phase !== 'groups') || wcComp.showWinner)
  );
  const prunedOffers = (careerState?.offers || [])
    .filter((o: any) => {
      if ((typeof o?.weeksRemaining === 'number' ? o.weeksRemaining : 2) <= 0) return false;
      if (o?.compId === 'C2' && !nextSeasonHasWc && (wcStartedNow || (typeof currentWeek === 'number' && currentWeek > 4))) {
        return false;
      }
      return true;
    })
    .map((o: any) => {
      const currentWeeks = typeof o?.weeksRemaining === 'number' ? o.weeksRemaining : 2;
      const newWeeks = currentWeeks - 1;
      return {
        ...o,
        weeksRemaining: newWeeks,
        expired: newWeeks <= 0
      };
    });

  const finalOffers = newOffer
    ? [newOffer, ...prunedOffers.filter((o: any) => o.id !== newOffer.id)]
    : prunedOffers;

  return {
    activeApplication: updatedActiveApp,
    applicationHistory: updatedAppHistory,
    offers: finalOffers,
    appResolutionModal
  };
};

export const wcPhaseLabel = (phase?: string | null) => ({
  groups: 'Fase de Grupos',
  Octavos: 'Octavos de Final',
  Cuartos: 'Cuartos de Final',
  Semis: 'Semifinales',
  TercerPuesto: '3º Puesto',
  Final: 'Gran Final',
  Terminado: 'Mundial Finalizado'
}[phase || ''] || phase || 'Fase de Grupos');

/**
 * Resume la participación y fase alcanzada por un club o selección en C1 (Champions), C3 (Europa League), C4 (Conference League) o C2 (Copa del Mundo).
 */
export const resolveCupSummaryForTeam = (
  cupComp: any,
  teamName: string | null | undefined,
  compType: 'C1' | 'C3' | 'C4' | 'C2'
) => {
  if (!cupComp || !teamName || !Array.isArray(cupComp.teams) || cupComp.teams.length === 0) {
    return null;
  }
  const member = cupComp.teams.find((t: any) => t.name === teamName);
  if (!member) {
    return compType === 'C3' || compType === 'C4'
      ? {
          alive: false,
          notQualified: true,
          phase: cupComp.phase || (compType === 'C4' ? 'swiss' : 'Dieciseisavos'),
          phaseLabel: compType === 'C4'
            ? ueclPhaseLabel(cupComp.phase || 'swiss')
            : uelPhaseLabel(cupComp.phase || 'Dieciseisavos'),
          champion: false,
          eliminated: false,
          runnerUp: false
        }
      : null;
  }

  const final = cupComp.bracket?.Final?.[0] || cupComp.bracket?.Final;
  let winnerId: any = null;
  if (final && final.sh !== null && final.sh !== undefined && final.sa !== null && final.sa !== undefined) {
    if (final.sh > final.sa) winnerId = final.hId;
    else if (final.sa > final.sh) winnerId = final.aId;
    else if (final.penH !== null && final.penH !== undefined && final.penA !== null && final.penA !== undefined && final.penH !== final.penA) {
      winnerId = final.penH > final.penA ? final.hId : final.aId;
    }
  }
  const champion = winnerId !== null && winnerId === member.id;
  const isSwissCup = Boolean(
    cupComp.format === 'swiss' ||
    cupComp.customFormat === 'swiss' ||
    (Array.isArray(cupComp.swissSchedule) && cupComp.swissSchedule.length > 0) ||
    Array.isArray(cupComp.bracket?.swissTopSeedIds) ||
    cupComp.bracket?.swissDirectPhase === 'Octavos' ||
    cupComp.bracket?.swissDirectPhase === 'Cuartos'
  );
  const globalPhase = cupComp.phase || (isSwissCup ? 'swiss' : (compType === 'C3' ? 'Dieciseisavos' : 'groups'));

  const toMatchArr = (val: any) => (Array.isArray(val) ? val : (val ? [val] : []));
  const hasTeamInRound = (roundKey: string) =>
    toMatchArr(cupComp.bracket?.[roundKey]).some(
      (m: any) => m && (String(m.hId) === String(member.id) || String(m.aId) === String(member.id))
    );

  // Determinar la fase real más lejana alcanzada por este participante
  let reachedPhase: string;
  if (hasTeamInRound('Final')) reachedPhase = 'Final';
  else if (compType === 'C2' && hasTeamInRound('TercerPuesto')) reachedPhase = 'TercerPuesto';
  else if (hasTeamInRound('Semis')) reachedPhase = 'Semis';
  else if (hasTeamInRound('Cuartos')) reachedPhase = 'Cuartos';
  else if (hasTeamInRound('Octavos')) reachedPhase = 'Octavos';
  else if (hasTeamInRound('Dieciseisavos')) reachedPhase = 'Dieciseisavos';
  else if (isSwissCup) reachedPhase = 'swiss';
  else if (compType === 'C1' || compType === 'C2') reachedPhase = 'groups';
  else reachedPhase = (member.isRepesca || member.clOrigin) ? 'Octavos' : 'Dieciseisavos';

  const isTournamentFinished = globalPhase === 'Terminado' || Boolean(cupComp.showWinner) || winnerId !== null;
  const directTargetPhase: 'Octavos' | 'Cuartos' =
    cupComp.bracket?.swissDirectPhase === 'Cuartos'
      ? 'Cuartos'
      : cupComp.bracket?.swissDirectPhase === 'Octavos' || (Array.isArray(cupComp.bracket?.Octavos) && cupComp.bracket.Octavos.length > 0)
        ? 'Octavos'
        : 'Cuartos';
  const topSeedIds = Array.isArray(cupComp.bracket?.swissTopSeedIds) ? cupComp.bracket.swissTopSeedIds : [];
  const isSwissDirectBye = Boolean(
    isSwissCup &&
    globalPhase === 'Dieciseisavos' &&
    !isTournamentFinished &&
    !hasTeamInRound('Dieciseisavos') &&
    (
      topSeedIds.some((id: any) => id !== null && id !== undefined && String(id) === String(member.id)) ||
      hasTeamInRound(directTargetPhase)
    )
  );
  const isWaitingRepescadoInUel = Boolean(
    !isSwissCup &&
    compType === 'C3' &&
    globalPhase === 'Dieciseisavos' &&
    (member.isRepesca || member.clOrigin) &&
    !hasTeamInRound('Dieciseisavos') &&
    !isTournamentFinished
  );

  let alive = false;
  if (isTournamentFinished) {
    alive = champion;
  } else if (globalPhase === 'swiss' || ((compType === 'C1' || compType === 'C2') && globalPhase === 'groups')) {
    alive = true;
  } else if (compType === 'C2' && globalPhase === 'TercerPuesto') {
    alive = hasTeamInRound('TercerPuesto') || hasTeamInRound('Final');
  } else if (isSwissDirectBye) {
    alive = true;
  } else if (isWaitingRepescadoInUel) {
    alive = false;
  } else {
    alive = hasTeamInRound(globalPhase);
  }

  const eliminated = !alive && !champion && !isWaitingRepescadoInUel;
  const phase = champion ? 'Final' : (isSwissDirectBye ? directTargetPhase : (alive ? globalPhase : reachedPhase));
  const runnerUp = Boolean(eliminated && phase === 'Final');

  const phaseLabel = compType === 'C1'
    ? (phase === 'swiss' ? 'Fase de Liga' : clPhaseLabel(phase))
    : compType === 'C2'
      ? wcPhaseLabel(phase)
      : compType === 'C4'
        ? ueclPhaseLabel(phase)
        : (phase === 'swiss' ? 'Fase de Liga (J1–J8)' : uelPhaseLabel(phase));

  return {
    phase,
    phaseLabel,
    alive,
    champion,
    eliminated,
    runnerUp,
    notQualified: false,
    hasByeThisRound: isSwissDirectBye,
    exemptUntilPhase: isSwissDirectBye ? directTargetPhase : null
  };
};

export const computeWorldCupTeamMatchStats = ({
  team,
  wcComp,
  seasonLog = []
}: {
  team: any;
  wcComp?: any;
  seasonLog?: any[];
}) => {
  const baseP = Math.max(0, Number(team?.p) || 0);
  const baseW = Math.max(0, Number(team?.w) || 0);
  const baseD = Math.max(0, Number(team?.d) || 0);
  const baseL = Math.max(0, Number(team?.l) || 0);
  const baseGf = Math.max(0, Number(team?.gf) || 0);
  const baseGa = Math.max(0, Number(team?.ga) || 0);
  const basePts = Math.max(0, Number(team?.pts) || (baseW * 3 + baseD));

  const teamId = team?.id;
  const koRounds = ['Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'];
  const koMatches: Array<{ gf: number; ga: number; w: number; d: number; l: number }> = [];
  if (teamId != null && wcComp?.bracket) {
    koRounds.forEach((roundKey) => {
      const raw = wcComp.bracket?.[roundKey];
      const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
      arr.forEach((m: any) => {
        if (!m || m.sh == null || m.sa == null) return;
        if (m.hId !== teamId && m.aId !== teamId) return;
        const isH = m.hId === teamId;
        const gf = Math.max(0, Number(isH ? m.sh : m.sa) || 0);
        const ga = Math.max(0, Number(isH ? m.sa : m.sh) || 0);
        koMatches.push({
          gf,
          ga,
          w: gf > ga ? 1 : 0,
          d: gf === ga ? 1 : 0,
          l: gf < ga ? 1 : 0
        });
      });
    });
  }

  let played = baseP;
  let won = baseW;
  let drawn = baseD;
  let lost = baseL;
  let gf = baseGf;
  let ga = baseGa;
  let pts = basePts;

  if (baseP <= 3 && koMatches.length > 0) {
    koMatches.forEach((km) => {
      played += 1;
      won += km.w;
      drawn += km.d;
      lost += km.l;
      gf += km.gf;
      ga += km.ga;
      pts += km.w * 3 + km.d;
    });
  } else if (played === 0 && Array.isArray(seasonLog)) {
    const wcLogs = seasonLog.filter((l: any) => l && l.isWorldCup);
    if (wcLogs.length > 0) {
      played = wcLogs.length;
      won = wcLogs.filter((l: any) => l.result === 'W').length;
      drawn = wcLogs.filter((l: any) => l.result === 'D').length;
      lost = wcLogs.filter((l: any) => l.result === 'L').length;
      gf = wcLogs.reduce((acc: number, l: any) => acc + Math.max(0, Number(l.gf) || 0), 0);
      ga = wcLogs.reduce((acc: number, l: any) => acc + Math.max(0, Number(l.ga) || 0), 0);
      pts = won * 3 + drawn;
    }
  }

  const gd = gf - ga;
  const gdText = gd > 0 ? `+${gd}` : `${gd}`;
  return {
    played,
    won,
    drawn,
    lost,
    gf,
    ga,
    gd,
    gdText,
    pts
  };
};

/**
 * Calcula de forma pura y determinista el cierre de temporada del Modo Carrera
 * (objetivos, reputación, PE, despido, clasificación UCL/UEL o balance Mundial C2, trofeos, historial y ofertas).
 */
export const computeCareerSeasonEndSummary = ({
  career,
  careerTeam,
  comps,
  season,
  clInfo = null,
  uelInfo = null,
  ueclInfo = null,
  ncInfo = null,
  wcInfo = null,
  fireRoll = null,
  gameMode = 'technical'
}: {
  career: any;
  careerTeam: any;
  comps: Record<string, any>;
  season: number;
  clInfo?: any;
  uelInfo?: any;
  ueclInfo?: any;
  ncInfo?: any;
  wcInfo?: any;
  fireRoll?: number | null;
  gameMode?: 'technical' | 'worldcup' | 'custom';
}) => {
  if (!career || !careerTeam || !comps) return null;
  const comp = comps[career.compId];

  if (career.compId === 'C2') {
    const wcComp = comps['C2'] || comp;
    const wcTeams: any[] = wcComp?.teams || [];
    const resolvedTeam = wcTeams.find((t: any) => t.id === career.teamId || (careerTeam.name && t.name === careerTeam.name)) || careerTeam;
    const wcSummary = resolveCupSummaryForTeam(wcComp, resolvedTeam.name, 'C2');
    const phaseReached = wcSummary?.phase || 'groups';
    const isWcChamp = Boolean(wcSummary?.champion);
    const isRunnerUp = Boolean(wcSummary?.runnerUp);
    const wcOrder = ['groups', 'Octavos', 'Cuartos', 'Semis', 'TercerPuesto', 'Final'];
    const reachedRank = Math.max(0, wcOrder.indexOf(phaseReached));
    const currentTier = career.tier || tierOf(resolvedTeam) || 1;
    const targetRank = currentTier >= 4 ? 3 : currentTier === 3 ? 2 : currentTier === 2 ? 1 : 0;
    const wcWins = resolvedTeam.w || 0;
    const objectiveMetWc = isWcChamp || reachedRank >= targetRank;
    const scoreWc = isWcChamp ? 3 : (reachedRank - targetRank) >= 2 ? 2 : objectiveMetWc ? 1 : -1;
    const perfLabel = isWcChamp
      ? '🏆 Campeón del Mundo'
      : isRunnerUp
        ? '🥈 Subcampeón del Mundo'
        : objectiveMetWc
          ? (reachedRank === 0 ? 'Participación en Fase de Grupos' : `Gran Mundial (${wcPhaseLabel(phaseReached)})`)
          : `Eliminado en ${wcPhaseLabel(phaseReached)}`;
    const performance = { key: objectiveMetWc ? 'wc_ok' : 'wc_low', label: perfLabel, detail: perfLabel, score: scoreWc };
    const wcBoard = resolveCareerBoardState({
      career,
      teams: wcTeams,
      team: resolvedTeam,
      reputation: career.reputation,
      pe: career.pe || 0,
      seasonLog: career.seasonLog || [],
      played: resolvedTeam.p || 0,
      season,
      wcInfo: wcSummary,
      respectFrozenDismissal: false
    });
    const repGainBase = isWcChamp ? 18 : isRunnerUp ? 12 : reachedRank >= 3 ? 8 : reachedRank >= 2 ? 5 : reachedRank >= 1 ? 2 : (currentTier >= 3 ? -6 : 1);
    const repDelta = Math.round((repGainBase + wcWins * 0.5) * 10) / 10;
    const repAfter = clampRep((career.reputation || 10) + repDelta);
    const newTier = objectiveMetWc && reachedRank > targetRank ? Math.min(4, currentTier + 1) : currentTier;
    const maxed = isSquadMaxed(resolvedTeam, currentTier);
    const contractStart = career.contractStart || career.startedSeason || season;
    const seasonsServed = season - contractStart + 1;
    const contractEnd = seasonsServed >= (career.contractSeasons || CONTRACT_SEASONS);
    const resolvedStrictness = (career?.boardStrictness || 'exigente') as BoardStrictness;
    const isTier4GroupExit = Boolean(currentTier >= 4 && reachedRank === 0 && !isWcChamp);
    const isImplacableTier3Collapse = Boolean(
      currentTier === 3 &&
      reachedRank === 0 &&
      !isWcChamp &&
      resolvedStrictness === 'implacable' &&
      wcBoard.boardConfidence.score < 40
    );
    const fired = Boolean(career.fired || isTier4GroupExit || isImplacableTier3Collapse);
    const kind = fired ? 'fired' : contractEnd ? 'renewal' : 'performance';
    const leagueNames = Object.fromEntries(LEAGUE_IDS.map(id => [id, comps[id]?.name]));
    const wcObjective = {
      rep: repGainBase,
      pe: isWcChamp ? 50 : reachedRank >= 2 ? 30 : 15,
      note: perfLabel,
      promote: newTier > currentTier,
      fire: fired,
      riskFire: !objectiveMetWc && currentTier >= 3
    };
    const offers = (career.lastProcessedSeason === season && career.offers && career.offers.length > 0)
      ? career.offers
      : buildOffers({
          comps,
          career,
          performance,
          reputation: repAfter,
          season,
          currentWeek: 42,
          gameMode,
          leagueNames,
          kind,
          objectivesMet: wcBoard.objectivesMet,
          isSeasonEnd: true,
          isChampion: isWcChamp,
          isPromoted: false,
          clChampion: false,
          uelChampion: false,
          objective: wcObjective,
          currentTeamStrength: strengthOf(resolvedTeam)
        });
    const peRoom = Math.max(0, remainingUpgradeCost(resolvedTeam, newTier) - (career.pe || 0));
    const scaledWcPe = scaleSeasonPeByStrength(wcObjective.pe, strengthOf(resolvedTeam));
    const peGain = maxed ? 0 : Math.min(scaledWcPe, peRoom);
    const wcPosition = isWcChamp ? 1 : isRunnerUp ? 2 : reachedRank >= 3 ? 4 : reachedRank === 2 ? 8 : reachedRank === 1 ? 16 : 24;
    const clResultText = isWcChamp
      ? '🏆 Campeón de la Copa del Mundo'
      : isRunnerUp
        ? '🥈 Subcampeón del Mundo'
        : `Mundial: ${wcPhaseLabel(phaseReached)}`;
    const wcStats = computeWorldCupTeamMatchStats({
      team: resolvedTeam,
      wcComp,
      seasonLog: career.seasonLog || []
    });
    const wcEndedEarly = Boolean(
      wcSummary?.eliminated &&
      !isWcChamp &&
      wcComp?.phase !== 'Terminado' &&
      !wcComp?.showWinner
    );

    return {
      review: {
        season,
        teamName: resolvedTeam.name,
        compName: wcComp?.name || 'Copa del Mundo',
        position: wcPosition,
        expected: currentTier >= 4 ? 4 : 16,
        totalTeams: wcTeams.length || 32,
        boardConfidenceScore: wcBoard.boardConfidence.score,
        performance: perfLabel,
        note: wcObjective.note,
        repDelta,
        repAfter,
        peGain,
        peRoom,
        promote: newTier > currentTier,
        newTier,
        currentTier,
        fired,
        contractEnd,
        offers,
        clQualified: false,
        uelQualified: false,
        ueclQualified: false,
        isWorldCup: true,
        wcPhaseReached: phaseReached,
        wcResult: clResultText,
        wcStats,
        wcEndedEarly,
        clResult: clResultText,
        objectivesMet: wcBoard.objectivesMet,
        objectivesTotal: wcBoard.coreObjectives.length,
        badStreak: objectiveMetWc ? 0 : (career.badStreak || 0) + 1,
        unemployed: fired && offers.length === 0
      },
      resolvedTeam,
      isChampionsWinner: false,
      isUelWinner: false,
      isUeclWinner: false,
      isNationalCupWinner: false,
      isWorldCupWinner: isWcChamp,
      isPromoted: false,
      seasonHistoryEntry: {
        season,
        compId: 'C2',
        teamName: resolvedTeam.name,
        compName: wcComp?.name || 'Copa del Mundo',
        div: 1,
        pts: resolvedTeam.pts || 0,
        position: wcPosition,
        performance: perfLabel,
        repAfter,
        note: wcObjective.note,
        objectivesMet: wcBoard.objectivesMet,
        objectivesTotal: wcBoard.coreObjectives.length,
        clResult: clResultText,
        ncResult: null,
        promoted: false,
        fired,
        isLeagueChampion: false,
        isClChampion: false,
        isUelChampion: false,
        isUeclChampion: false,
        isNationalCupChampion: false,
        isWcChampion: isWcChamp
      },
      trophyDeltas: {
        leagues: 0,
        champions: 0,
        uel: 0,
        uecl: 0,
        nationalCups: 0,
        promotions: 0,
        worldCup: isWcChamp ? 1 : 0
      }
    };
  }

  const rawTeams = comp ? (career.div === 3 ? comp.teams3 : career.div === 2 ? comp.teams2 : comp.teams) || [] : [];
  const sortedTeams = sortStandings(rawTeams);
  const posIdx = sortedTeams.findIndex(
    (t: any) => t.id === career.teamId || (careerTeam.name && t.name === careerTeam.name)
  );
  const resolvedTeam = posIdx >= 0 ? sortedTeams[posIdx] : careerTeam;
  const position = posIdx >= 0 ? posIdx + 1 : Math.max(1, sortedTeams.length || 1);
  const expected = expectedPosition(rawTeams, resolvedTeam.id ?? career.teamId);
  const performance = readPerformance(position, expected);
  const objective = objectiveFor(career.tier || 1, position, {
    div: career.div,
    expected,
    totalTeams: rawTeams.length || 20
  });

  const isDroppedToUel = Boolean(
    clInfo?.eliminated &&
    uelInfo &&
    !uelInfo.notQualified
  );

  const totalRounds = Math.max(0, ((rawTeams.length || 20) - 1) * 2);
  const boardState = resolveCareerBoardState({
    career,
    teams: rawTeams,
    team: resolvedTeam,
    position,
    expected,
    reputation: career.reputation,
    pe: career.pe || 0,
    seasonLog: career.seasonLog || [],
    played: resolvedTeam.p || 0,
    totalRounds,
    season,
    clInfo,
    uelInfo,
    ueclInfo,
    ncInfo,
    respectFrozenDismissal: false
  });
  const objectiveItems = boardState.objectives;
  const coreObjectives = boardState.coreObjectives;
  const objectivesMet = boardState.objectivesMet;

  const clRep = clProgressRep({
    champion: !!clInfo?.champion,
    phaseReached: clInfo?.phase,
    played: !!clInfo
  });
  const uelRep = uelProgressRep({
    champion: !!uelInfo?.champion,
    phaseReached: uelInfo?.phase,
    played: !!uelInfo && !uelInfo.notQualified
  });
  const ueclRep = ueclProgressRep({
    champion: !!ueclInfo?.champion,
    phaseReached: ueclInfo?.phase,
    played: !!ueclInfo && !ueclInfo.notQualified
  });
  const continentalRep = isDroppedToUel ? Math.max(clRep, uelRep) : (clRep + uelRep + ueclRep);
  const ncPlayed = Boolean(ncInfo && !ncInfo.notQualified);
  const ncCupLabel = ncInfo?.compName || 'Copa Nacional';
  const ncPhaseText = ncInfo?.eliminatedPhase || ncPhaseLabel(ncInfo?.phase);
  const ncResult = ncPlayed
    ? (ncInfo.champion
      ? `🏆 Campeón de ${ncCupLabel}`
      : ncInfo.runnerUp
        ? `🥈 ${ncCupLabel}: Subcampeón (Gran Final)`
        : ncInfo.eliminated
          ? `${ncCupLabel}: eliminado en ${ncPhaseText}`
          : `${ncCupLabel}: ${ncPhaseLabel(ncInfo.phase)}`)
    : null;
  const ncRepBonus = ncPlayed
    ? (ncInfo.champion ? 4 : ncInfo.runnerUp ? 2 : ncInfo.phase === 'Semis' ? 1 : 0)
    : 0;
  const clResult = clInfo && !isDroppedToUel
    ? (clInfo.champion
      ? '🏆 Campeón de la Champions'
      : clInfo.eliminated
        ? (clInfo.phase === 'Final'
          ? '🥈 Champions: Subcampeón (Gran Final)'
          : `Champions: eliminado en ${clPhaseLabel(clInfo.phase)}`)
        : `Champions: ${clInfo.phaseLabel || clPhaseLabel(clInfo.phase)}`)
    : uelInfo && !uelInfo.notQualified
      ? (uelInfo.champion
        ? '🏆 Campeón de la Europa League'
        : uelInfo.eliminated
          ? (uelInfo.phase === 'Final'
            ? '🥈 Europa League: Subcampeón (Gran Final)'
            : `Europa League: eliminado en ${uelPhaseLabel(uelInfo.phase)}`)
          : `Europa League: ${uelPhaseLabel(uelInfo.phase)}`)
      : ueclInfo && !ueclInfo.notQualified
        ? (ueclInfo.champion
          ? '🏆 Campeón de la Conference League'
          : ueclInfo.eliminated
            ? (ueclInfo.phase === 'Final'
              ? '🥈 Conference League: Subcampeón (Gran Final)'
              : `Conference League: eliminado en ${ueclPhaseLabel(ueclInfo.phase)}`)
            : `Conference League: ${ueclPhaseLabel(ueclInfo.phase)}`)
        : null;

  const matchesManaged = boardState.matchesManaged;
  const isMidSeasonRescueCaretaker = (resolvedTeam.p || 0) > matchesManaged && matchesManaged < 8;

  const alreadyFiredMidSeason = Boolean(career.fired);
  const effectiveBoardConfidenceScore = alreadyFiredMidSeason && typeof career.dismissalBoardConfidence === 'number'
    ? career.dismissalBoardConfidence
    : boardState.boardConfidence.score;
  const boardConfidence = describeBoardConfidenceScore(
    effectiveBoardConfidenceScore,
    objectivesMet,
    coreObjectives.length || 1
  );

  const chance = fireChance({
    objective,
    score: performance.score,
    objectivesMet,
    badStreak: career.badStreak || 0,
    tier: career.tier || 1,
    boardConfidenceScore: boardConfidence.score,
    boardStrictness: career.boardStrictness || 'exigente',
    reputation: career.reputation
  });
  const roll = typeof fireRoll === 'number' ? fireRoll : Math.random();
  const fired = alreadyFiredMidSeason || (!isMidSeasonRescueCaretaker && (chance >= 1 || (chance > 0 && roll < chance)));

  let repDelta = alreadyFiredMidSeason
    ? 0
    : Math.round((objective.rep + performance.score * 2.5 + continentalRep + ncRepBonus) * 10) / 10;
  if (!alreadyFiredMidSeason && performance.score <= -2 && objectivesMet === 0) {
    repDelta -= 4;
  }
  if (!alreadyFiredMidSeason && (career.reputation || 0) >= 90 && (objectivesMet === 0 || position > expected)) {
    repDelta -= 7;
  } else if (!alreadyFiredMidSeason && (career.reputation || 0) >= 75 && (objectivesMet === 0 || position > expected)) {
    repDelta -= 5;
  }
  if (fired && !alreadyFiredMidSeason) repDelta -= 10;
  if (isMidSeasonRescueCaretaker && !alreadyFiredMidSeason && repDelta < 0) {
    repDelta = Math.max(-2, repDelta);
  }

  const repAfter = alreadyFiredMidSeason ? clampRep(career.reputation || 10) : clampRep((career.reputation || 10) + repDelta);
  const newTier = alreadyFiredMidSeason ? (career.tier || 1) : (objective.promote ? Math.min(4, (career.tier || 1) + 1) : (career.tier || 1));
  const maxed = isSquadMaxed(resolvedTeam, career.tier || 1);
  const contractStart = career.contractStart || career.startedSeason || season;
  const seasonsServed = season - contractStart + 1;
  const contractEnd = !fired && seasonsServed >= (career.contractSeasons || CONTRACT_SEASONS);

  const euQuotas = getEuropeanQuotas(career.compId);
  const clQualified = career.div === 1 && position <= euQuotas.clEnd;
  const uelQualified = career.div === 1 && position >= euQuotas.uelStart && position <= euQuotas.uelEnd;
  const ueclQualified = career.div === 1 && position >= euQuotas.ueclStart && position <= euQuotas.ueclEnd;
  const badSeason = objectivesMet === 0 || performance.score <= -2;
  const badStreak = (badSeason && !isMidSeasonRescueCaretaker) ? (career.badStreak || 0) + 1 : 0;

  const kind = fired ? 'fired' : contractEnd ? 'renewal' : 'performance';
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map(id => [id, comps[id]?.name]));
  const offers = (career.lastProcessedSeason === season && career.offers && career.offers.length > 0)
    ? career.offers
    : buildOffers({
        comps,
        career,
        performance,
        reputation: repAfter,
        season,
        currentWeek: 42,
        gameMode,
        leagueNames,
        kind,
        objectivesMet,
        isSeasonEnd: true,
        isChampion: position === 1,
        isPromoted: (career.div === 2 || career.div === 3) && position <= 3,
        clChampion: !!clInfo?.champion,
        uelChampion: !!uelInfo?.champion,
        ueclChampion: !!ueclInfo?.champion,
        objective,
        currentTeamStrength: strengthOf(resolvedTeam)
      });

  const peRoom = Math.max(0, remainingUpgradeCost(resolvedTeam, newTier) - (career.pe || 0));
  const scaledObjectivePe = scaleSeasonPeByStrength(objective.pe, strengthOf(resolvedTeam));
  const peGain = alreadyFiredMidSeason || maxed ? 0 : Math.min(scaledObjectivePe, peRoom);

  const isChampionsWinner = !alreadyFiredMidSeason && Boolean(clInfo?.champion || (clResult?.includes('Champions') && clResult?.includes('Campeón')));
  const isUelWinner = !alreadyFiredMidSeason && Boolean(uelInfo?.champion || (clResult?.includes('Europa League') && clResult?.includes('Campeón')));
  const isUeclWinner = !alreadyFiredMidSeason && Boolean(ueclInfo?.champion || (clResult?.includes('Conference League') && clResult?.includes('Campeón')));
  const isNationalCupWinner = !alreadyFiredMidSeason && Boolean(ncInfo?.champion);
  const isPromoted = !alreadyFiredMidSeason && (career.div === 2 || career.div === 3) && position <= 3;

  const review = {
    season,
    compId: comp?.id || career.compId,
    teamName: resolvedTeam.name,
    compName: comp?.name,
    position,
    expected,
    totalTeams: rawTeams.length || 20,
    boardConfidenceScore: boardConfidence.score,
    performance: performance.label,
    note: objective.note,
    repDelta,
    repAfter,
    peGain,
    peRoom,
    promote: !!objective.promote,
    newTier,
    currentTier: career.tier || 1,
    fired,
    contractEnd,
    offers,
    clQualified,
    uelQualified,
    ueclQualified,
    clResult,
    ncResult,
    objectivesMet,
    objectivesTotal: coreObjectives.length,
    badStreak,
    unemployed: fired && offers.length === 0
  };

  const seasonHistoryEntry = {
    season,
    compId: comp?.id || career.compId,
    teamName: resolvedTeam.name,
    compName: comp?.name,
    div: career.div,
    pts: resolvedTeam.pts || 0,
    position,
    performance: performance.label,
    repAfter,
    note: objective.note,
    objectivesMet,
    objectivesTotal: coreObjectives.length,
    clResult,
    ueclResult: ueclInfo && !ueclInfo.notQualified
      ? (ueclInfo.champion
        ? '🏆 Campeón de la Conference League'
        : ueclInfo.eliminated
          ? `Conference League: eliminado en ${ueclPhaseLabel(ueclInfo.phase)}`
          : `Conference League: ${ueclPhaseLabel(ueclInfo.phase)}`)
      : null,
    ncResult,
    promoted: isPromoted,
    fired,
    isLeagueChampion: position === 1,
    isClChampion: isChampionsWinner,
    isUelChampion: isUelWinner,
    isUeclChampion: isUeclWinner,
    isNationalCupChampion: isNationalCupWinner,
    isWcChampion: false
  };

  return {
    review,
    resolvedTeam,
    isChampionsWinner,
    isUelWinner,
    isUeclWinner,
    isNationalCupWinner,
    isWorldCupWinner: false,
    isPromoted,
    seasonHistoryEntry,
    trophyDeltas: {
      leagues: !alreadyFiredMidSeason && position === 1 ? 1 : 0,
      champions: isChampionsWinner ? 1 : 0,
      uel: isUelWinner ? 1 : 0,
      uecl: isUeclWinner ? 1 : 0,
      nationalCups: isNationalCupWinner ? 1 : 0,
      promotions: isPromoted ? 1 : 0,
      worldCup: 0
    }
  };
};

/**
 * Resuelve los metadatos de contrato al aceptar una oferta sin que los fichajes
 * de pretemporada (Sem. 1-2) o de invierno (Sem. 21-24) bloqueen el balance de fin de temporada.
 */
export const resolveSignedForSeasonOnOffer = ({
  currentSeason,
  currentWeek,
  divisionFinished = false,
  allLeaguesFinished = false,
  isEndOfSeasonOffer = false,
  isMidSeasonClubTransition = false,
  prevSignedForSeason = 0
}: {
  currentSeason: number;
  currentWeek: number;
  divisionFinished?: boolean;
  allLeaguesFinished?: boolean;
  isEndOfSeasonOffer?: boolean;
  isMidSeasonClubTransition?: boolean;
  prevSignedForSeason?: number;
}) => {
  const season = Math.max(1, Number(currentSeason) || 1);
  const wk = Math.max(1, Number(currentWeek) || 1);
  if (isMidSeasonClubTransition && !allLeaguesFinished && wk < 40) {
    return {
      isEndOfSeason: false,
      contractStart: wk <= 2 ? season : season + 1,
      signedForSeason: prevSignedForSeason === season ? 0 : (prevSignedForSeason || 0),
      transferredInSeason: season
    };
  }
  const isEndOfSeason = Boolean(isEndOfSeasonOffer || divisionFinished || allLeaguesFinished || wk >= 40);

  if (isEndOfSeason) {
    return {
      isEndOfSeason: true,
      contractStart: season + 1,
      signedForSeason: season,
      transferredInSeason: season
    };
  }

  // Ventana de verano (Sem. 1-2): el técnico comienza el curso S completo en el nuevo club
  if (wk <= 2) {
    return {
      isEndOfSeason: false,
      contractStart: season,
      signedForSeason: prevSignedForSeason || 0,
      transferredInSeason: season
    };
  }

  // Ventana de invierno / mitad de temporada: mantiene activo el balance al cierre de la temporada S
  return {
    isEndOfSeason: false,
    contractStart: season + 1,
    signedForSeason: prevSignedForSeason || 0,
    transferredInSeason: season
  };
};

/**
 * Determina si al pulsar "Iniciar Nueva Temporada" desde el Modo Carrera
 * debe mostrarse primero el Balance de Temporada (sólo en Modo Carrera, nunca en el Hub general).
 */
export const shouldInterceptNewSeasonForCareerBalance = ({
  targetView,
  career,
  hasCareerTeam,
  currentSeason
}: {
  targetView?: 'career' | 'hub' | null;
  career: any;
  hasCareerTeam: boolean;
  currentSeason: number;
}) => {
  if (targetView !== 'career') return false;
  if (!career?.active || !hasCareerTeam) return false;
  if (career?.pendingNextSeasonContract) return false;
  const season = Math.max(1, Number(currentSeason) || 1);
  return career.lastProcessedSeason !== season && career.signedForSeason !== season;
};

/**
 * Determina si al finalizar la Copa del Mundo ('C2') el ciclo del técnico con la selección
 * concluye para archivar la carrera y regresar a la selección de equipo (salvo que haya firmado otra oferta).
 */
export const shouldEndWorldCupCareerCycle = ({
  career,
  season
}: {
  career: any;
  season?: number;
}): boolean => {
  if (!career?.active || career.compId !== 'C2') return false;
  if (career?.pendingNextSeasonContract) return false;
  const seasonNum = Math.max(1, Number(season) || 1);
  if (career.signedForSeason === seasonNum) return false;
  return true;
};

/**
 * Fusiona los logros de cierre de temporada con la carrera en curso antes de archivarla
 * (útil cuando el usuario es despedido o inicia nueva temporada sin haber procesado aún la vista de balance).
 */
export const mergeCareerSnapshotWithEndSummary = ({
  career,
  seasonEndSummary,
  season
}: {
  career: any;
  seasonEndSummary?: any;
  season?: number;
}) => {
  if (!career) return career;
  if (!seasonEndSummary?.review) return career;
  const seasonNum = Math.max(1, Number(season || seasonEndSummary.review.season) || 1);
  const alreadyProcessed = career.lastProcessedSeason === seasonNum;
  if (alreadyProcessed || career.signedForSeason === seasonNum) return career;

  const { review, seasonHistoryEntry, trophyDeltas } = seasonEndSummary;
  const nextHistory = seasonHistoryEntry
    ? [
        seasonHistoryEntry,
        ...(career.seasonHistory || []).filter((h: any) => h.season !== seasonNum || h.midSeasonFired)
      ]
    : (career.seasonHistory || []);

  const nextFired = Boolean(career.fired || review.fired);
  return {
    ...career,
    reputation: review.repAfter ?? career.reputation,
    tier: review.newTier ?? career.tier,
    fired: nextFired,
    dismissalBoardConfidence: nextFired
      ? (typeof career.dismissalBoardConfidence === 'number'
          ? career.dismissalBoardConfidence
          : (typeof review.boardConfidenceScore === 'number' ? review.boardConfidenceScore : null))
      : null,
    lastProcessedSeason: seasonNum,
    seasonHistory: nextHistory,
    trophies: {
      leagues: (career.trophies?.leagues || 0) + (trophyDeltas?.leagues || 0),
      champions: (career.trophies?.champions || 0) + (trophyDeltas?.champions || 0),
      uel: (career.trophies?.uel || 0) + (trophyDeltas?.uel || 0),
      uecl: (career.trophies?.uecl || 0) + (trophyDeltas?.uecl || 0),
      nationalCups: (career.trophies?.nationalCups || 0) + (trophyDeltas?.nationalCups || 0),
      promotions: (career.trophies?.promotions || 0) + (trophyDeltas?.promotions || 0),
      worldCup: (career.trophies?.worldCup || 0) + (trophyDeltas?.worldCup || 0)
    }
  };
};

/**
 * Construye el registro histórico persistente del mánager para el Salón de la Fama / Historial.
 * Preserva todos los trofeos, estadísticas, reputación y temporadas alcanzadas, incluso tras un despido.
 */
export const buildCareerArchiveEntry = ({
  career,
  careerTeam,
  season = 1,
  fired = false
}: {
  career: any;
  careerTeam?: any;
  season?: number;
  fired?: boolean;
}) => {
  const historyList = Array.isArray(career?.seasonHistory) ? career.seasonHistory : [];
  const currentSeasonNum = Math.max(1, Number(season) || 1);
  const maxHistSeason = historyList.reduce((m: number, h: any) => Math.max(m, Number(h?.season) || 0), 0);
  const hasCurrentInHistory = historyList.some((h: any) => Number(h?.season) === currentSeasonNum);
  const hasCurrentSeasonActivity = hasCurrentInHistory || (Array.isArray(career?.seasonLog) && career.seasonLog.length > 0);
  const seasonsCount = Math.max(1, historyList.length + (!hasCurrentInHistory && (career?.seasonLog?.length || 0) > 0 ? 1 : 0));
  const finalSeason = Math.max(1, maxHistSeason, hasCurrentSeasonActivity ? currentSeasonNum : maxHistSeason || 1);

  const leagues = career?.trophies?.leagues || 0;
  const champions = career?.trophies?.champions || 0;
  const uel = career?.trophies?.uel || 0;
  const uecl = career?.trophies?.uecl || 0;
  const nationalCups = career?.trophies?.nationalCups || 0;
  const promotions = career?.trophies?.promotions || 0;
  const worldCup = career?.trophies?.worldCup || 0;
  const isFired = Boolean(fired || career?.fired);

  const status =
    worldCup > 0
      ? 'Campeón del Mundo'
      : champions > 0
      ? 'Leyenda de Champions'
      : uel > 0
      ? 'Campeón Continental (UEL)'
      : uecl > 0
      ? 'Campeón Continental (UECL)'
      : leagues > 0
      ? 'Campeón de Liga'
      : nationalCups > 0
      ? 'Campeón de Copa'
      : promotions > 0
      ? 'Ascenso Logrado'
      : isFired
      ? 'Despedido · Ciclo Cerrado'
      : 'Proyecto Finalizado';

  return {
    id: `arch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString(),
    archivedAt: new Date().toISOString(),
    manager: career?.manager || 'Entrenador',
    teamName: careerTeam?.name || career?.teamName || 'Club',
    teamId: career?.teamId,
    compId: career?.compId,
    div: career?.div,
    color1: careerTeam?.color1 || '#1e3a8a',
    color2: careerTeam?.color2 || '#3b82f6',
    isFlag: careerTeam?.isFlag,
    logoUrl: careerTeam?.logoUrl || null,
    crestStyle: careerTeam?.crestStyle || null,
    reputation: career?.reputation ?? 10,
    tier: career?.tier || 1,
    startedSeason: career?.startedSeason || 1,
    finalSeason,
    seasonsCount,
    stats: {
      matches: career?.stats?.matches || 0,
      wins: career?.stats?.wins || 0,
      draws: career?.stats?.draws || 0,
      losses: career?.stats?.losses || 0,
      gf: career?.stats?.gf || 0,
      ga: career?.stats?.ga || 0
    },
    trophies: { leagues, champions, uel, uecl, nationalCups, promotions, worldCup },
    seasonHistory: [...historyList],
    clParticipations: career?.clParticipations || 0,
    hallOfFame: Boolean(career?.hallOfFame),
    isChampion: leagues > 0 || champions > 0 || uel > 0 || uecl > 0 || nationalCups > 0 || worldCup > 0,
    fired: isFired,
    status
  };
};

/**
 * Genera ofertas de cambio de banquillo cuando la selección del técnico no clasifica
 * al Mundial (ni en el sorteo ni en el repechaje): combina selecciones clasificadas en C2
 * y clubes disponibles acordes a su reputación/nivel.
 */
export const buildWorldCupNonQualifiedOffers = ({
  comps,
  career,
  reputation,
  season
}: {
  comps: Record<string, any>;
  career: any;
  reputation?: number;
  season: number;
}): { nationalOffers: any[]; clubOffers: any[]; allOffers: any[] } => {
  if (!comps) return { nationalOffers: [], clubOffers: [], allOffers: [] };
  const rep = clampRep(reputation ?? career?.reputation ?? 10);
  const currentTier = career?.tier || 1;
  const currentTeamNameLower = (career?.teamName || '').trim().toLowerCase();
  const leagueNames = Object.fromEntries(LEAGUE_IDS.map((id) => [id, comps[id]?.name]));

  const wcComp = comps['C2'];
  const wcTeams: any[] = Array.isArray(wcComp?.teams) ? wcComp.teams : [];
  const wcGroups: any[] = Array.isArray(wcComp?.groups) ? wcComp.groups : [];

  const eligibleWc = wcTeams.filter(
    (t) => t && t.name && t.name.trim().toLowerCase() !== currentTeamNameLower
  );

  const maxAllowedTier = rep >= 65 ? 4 : rep >= 45 ? Math.min(4, currentTier + 1) : Math.min(3, Math.max(2, currentTier));
  const sortedWc = [...eligibleWc].sort((a, b) => {
    const tA = tierOf(a);
    const tB = tierOf(b);
    const penaltyA = tA > maxAllowedTier ? 20 + (tA - maxAllowedTier) * 10 : Math.abs(tA - currentTier);
    const penaltyB = tB > maxAllowedTier ? 20 + (tB - maxAllowedTier) * 10 : Math.abs(tB - currentTier);
    if (penaltyA !== penaltyB) return penaltyA - penaltyB;
    return Math.random() - 0.5;
  });

  const nationalOffers = sortedWc.slice(0, 3).map((team: any) => {
    const tTier = tierOf(team);
    const foundGroup = wcGroups.find((g: any) => Array.isArray(g.teamIds) && g.teamIds.includes(team.id));
    const standingStatus = foundGroup
      ? `🌍 ${foundGroup.name} · Clasificada`
      : `🌍 Selección Clasificada (${team.region || 'FIFA'})`;
    const requiredObjective = tTier >= 4
      ? 'Alcanzar Semifinales o conquistar la Copa del Mundo'
      : tTier === 3
        ? 'Clasificar a Cuartos de Final del Mundial'
        : tTier === 2
          ? 'Superar la Fase de Grupos (Octavos de Final)'
          : 'Competir en Fase de Grupos y sumar victorias históricas';
    return {
      id: `${season}-wc-fb-C2-${team.id}`,
      season,
      compId: 'C2',
      compName: wcComp?.name || 'Copa del Mundo',
      div: 1,
      teamId: team.id,
      teamName: team.name,
      color1: team.color1,
      color2: team.color2,
      isFlag: true,
      isNationalTeam: true,
      isWorldCupFallback: true,
      tier: tTier,
      cls: tTier >= 4 ? 'A' : tTier === 3 ? 'B' : 'C',
      position: 1,
      pts: 0,
      standingStatus,
      requiredObjective,
      contractObjectives: [
        { key: 'wc_phase', category: 'Éxito Nacional', priority: 'Crítica', label: requiredObjective, detail: 'Objetivo federativo mundialista', targetValue: tTier >= 4 ? 'Semis+' : tTier === 3 ? 'Cuartos' : 'Grupos/8ºs', done: false },
        { key: 'wins', category: 'Rendimiento', priority: 'Alta', label: `Sumar ${tTier >= 4 ? 4 : tTier === 3 ? 3 : 2} triunfos en el torneo`, detail: 'Rendimiento en Fase de Grupos y cruces', targetValue: `${tTier >= 4 ? 4 : tTier === 3 ? 3 : 2} triunfos`, done: false }
      ],
      step: tTier > currentTier ? 'up' : tTier === currentTier ? 'same' : 'down',
      profile: '🌍 Selección Clasificada (Vacante)',
      seasons: CONTRACT_SEASONS,
      reason: '🌍 Federación clasificada al Mundial busca seleccionador de inmediato para el torneo.',
      weeksRemaining: 2,
      isRescue: false
    };
  });

  const clubOnlyComps = Object.fromEntries(
    Object.entries(comps).filter(([id]) => id !== 'C2' && id !== 'WC')
  );
  const baseStrength = career?.baseDist
    ? (career.baseDist.att || 0) + (career.baseDist.opp || 0) + (career.baseDist.def || 0)
    : 0;
  const tierBaselineStrength = currentTier >= 4 ? 13 : currentTier === 3 ? 11 : currentTier === 2 ? 9 : 7;
  const effectiveClubStrength = Math.max(baseStrength, tierBaselineStrength);

  const rawOffers = buildOffers({
    comps: clubOnlyComps,
    career: { ...career, compId: career?.compId || 'C2', div: 1 },
    performance: { score: 0, label: 'Ciclo Internacional' },
    reputation: rep,
    season,
    leagueNames,
    kind: 'performance',
    objectivesMet: 1,
    count: 6,
    isSeasonEnd: true,
    currentTeamStrength: effectiveClubStrength
  }) || [];

  const clubOffers = rawOffers
    .filter((o: any) => o && o.compId !== 'C2')
    .slice(0, 3)
    .map((o: any) => ({ ...o, isWorldCupFallback: true }));

  return {
    nationalOffers,
    clubOffers,
    allOffers: [...nationalOffers, ...clubOffers]
  };
};

export const resolveTrainingScopeFromMatchKey = (
  matchKey?: string | null
): 'league' | 'C1' | 'C3' | 'C4' | 'C2' | 'NC' => {
  const key = String(matchKey || '');
  if (key.startsWith('cl-')) return 'C1';
  if (key.startsWith('uel-')) return 'C3';
  if (key.startsWith('uecl-')) return 'C4';
  if (key.startsWith('wc-') || key.startsWith('wc-info-')) return 'C2';
  if (key.startsWith('nc-')) return 'NC';
  return 'league';
};

export const hasTrainedForMatchKey = (
  career: any,
  matchKey?: string | null,
  careerMd?: number
): boolean => {
  if (!career) return false;
  if (!matchKey) {
    return typeof careerMd === 'number' && career.trainedMatchday === careerMd;
  }
  const scope = resolveTrainingScopeFromMatchKey(matchKey);
  if (scope === 'C1') {
    return career.trainedClMatchKey === matchKey || career.trainedMatchKey === matchKey;
  }
  if (scope === 'C3') {
    return career.trainedUelMatchKey === matchKey || career.trainedMatchKey === matchKey;
  }
  if (scope === 'C4') {
    return career.trainedUeclMatchKey === matchKey || career.trainedMatchKey === matchKey;
  }
  if (scope === 'C2') {
    return career.trainedWcMatchKey === matchKey || career.trainedMatchKey === matchKey;
  }
  if (scope === 'NC') {
    return career.trainedNcMatchKey === matchKey || career.trainedMatchKey === matchKey;
  }
  if (career.trainedLeagueMatchKey) {
    return career.trainedLeagueMatchKey === matchKey;
  }
  if (career.trainedMatchKey) {
    return career.trainedMatchKey === matchKey;
  }
  return typeof careerMd === 'number' && career.trainedMatchday === careerMd;
};

export const markTrainedForMatchKey = (
  career: any,
  matchKey?: string | null,
  careerMd?: number
): {
  trainedMatchKey: string | null;
  trainedMatchday: number;
  trainedLeagueMatchKey: string | null;
  trainedClMatchKey: string | null;
  trainedUelMatchKey: string | null;
  trainedUeclMatchKey: string | null;
  trainedWcMatchKey: string | null;
  trainedNcMatchKey: string | null;
} => {
  const prevKey = career?.trainedMatchKey ?? null;
  const prevLeague = career?.trainedLeagueMatchKey ?? null;
  const prevCl = career?.trainedClMatchKey ?? null;
  const prevUel = career?.trainedUelMatchKey ?? null;
  const prevUecl = career?.trainedUeclMatchKey ?? null;
  const prevWc = career?.trainedWcMatchKey ?? null;
  const prevNc = career?.trainedNcMatchKey ?? null;
  const prevMd = typeof career?.trainedMatchday === 'number' ? career.trainedMatchday : -1;

  if (!matchKey) {
    return {
      trainedMatchKey: prevKey,
      trainedMatchday: typeof careerMd === 'number' ? careerMd : prevMd,
      trainedLeagueMatchKey: prevLeague,
      trainedClMatchKey: prevCl,
      trainedUelMatchKey: prevUel,
      trainedUeclMatchKey: prevUecl,
      trainedWcMatchKey: prevWc,
      trainedNcMatchKey: prevNc
    };
  }

  const scope = resolveTrainingScopeFromMatchKey(matchKey);
  return {
    trainedMatchKey: matchKey,
    trainedMatchday: scope === 'league' && typeof careerMd === 'number' ? careerMd : prevMd,
    trainedLeagueMatchKey: scope === 'league' ? matchKey : prevLeague,
    trainedClMatchKey: scope === 'C1' ? matchKey : prevCl,
    trainedUelMatchKey: scope === 'C3' ? matchKey : prevUel,
    trainedUeclMatchKey: scope === 'C4' ? matchKey : prevUecl,
    trainedWcMatchKey: scope === 'C2' ? matchKey : prevWc,
    trainedNcMatchKey: scope === 'NC' ? matchKey : prevNc
  };
};

export const scaleCupPeByStrength = (
  basePe: number,
  ownStrength?: number,
  rivalStrength?: number,
  isFinalPhase: boolean = false
): number => {
  if (!basePe || basePe <= 0) return 0;
  if (typeof ownStrength !== 'number' || !Number.isFinite(ownStrength) || ownStrength <= 0) {
    return basePe;
  }
  const hasRival = typeof rivalStrength === 'number' && Number.isFinite(rivalStrength) && rivalStrength > 0;
  const gap = hasRival ? rivalStrength - ownStrength : 0;

  if (ownStrength <= 9) return basePe;
  if (ownStrength <= 11) {
    if (isFinalPhase) return Math.max(2, Math.round(basePe * 0.7));
    if (basePe >= 3) return gap >= 1 ? 3 : 2;
    return 1;
  }
  if (ownStrength === 12) {
    if (isFinalPhase) return Math.max(2, Math.round(basePe * 0.55));
    if (basePe >= 3) return gap >= 0 ? 2 : 1;
    if (basePe === 2) return gap >= 1 ? 1 : 0;
    return 0;
  }
  if (ownStrength === 13) {
    if (isFinalPhase) return Math.max(1, Math.round(basePe * 0.4));
    if (basePe >= 3) return gap >= 0 ? 2 : 1;
    if (basePe === 2) return gap >= 1 ? 1 : 0;
    return 0;
  }
  // Fuerza >= 14: en copa regular sólo suma 1 PE al vencer a otro club fuerte (>= 13) o en Final
  if (isFinalPhase) return 2;
  if (basePe >= 3 && hasRival && rivalStrength >= 13) return 1;
  return 0;
};

export const resolveCareerCupMatchOutcome = ({
  competitionType,
  phase,
  isHome,
  scoreH,
  scoreA,
  penalties,
  ownStrength,
  rivalStrength
}: {
  competitionType: 'champions' | 'europa' | 'conference' | 'worldcup' | 'nationalcup';
  phase?: string | null;
  isHome: boolean;
  scoreH: number;
  scoreA: number;
  penalties?: { scoreH?: number | null; scoreA?: number | null } | null;
  ownStrength?: number;
  rivalStrength?: number;
}) => {
  const myGf = isHome ? scoreH : scoreA;
  const myGa = isHome ? scoreA : scoreH;
  const rawResult: 'W' | 'D' | 'L' = myGf > myGa ? 'W' : myGf === myGa ? 'D' : 'L';
  const penH = penalties?.scoreH;
  const penA = penalties?.scoreA;
  const hasShootout =
    penH !== null &&
    penH !== undefined &&
    penA !== null &&
    penA !== undefined &&
    Number.isFinite(Number(penH)) &&
    Number.isFinite(Number(penA)) &&
    Number(penH) !== Number(penA);
  const myPen = isHome ? Number(penH) : Number(penA);
  const rivalPen = isHome ? Number(penA) : Number(penH);
  const shootoutWon = hasShootout && myPen > rivalPen;
  const shootoutLost = hasShootout && myPen < rivalPen;
  const isFinalPhase = phase === 'Final';
  const isChampion = isFinalPhase && (rawResult === 'W' || shootoutWon);

  // When a single-match Final or decisive shootout is won on penalties, award victory rewards & morale.
  const rewardResult: 'W' | 'D' | 'L' = (isFinalPhase && shootoutWon) ? 'W' : shootoutWon ? 'W' : rawResult;

  let baseCupPe = 0;
  let repGained = 0;
  if (competitionType === 'champions') {
    baseCupPe = rewardResult === 'W' ? (isFinalPhase ? 6 : 3) : rewardResult === 'D' ? 2 : 0;
    repGained = rewardResult === 'W' ? (isFinalPhase ? 2.5 : 0.8) : rewardResult === 'D' ? 0.3 : -0.1;
  } else if (competitionType === 'europa') {
    baseCupPe = rewardResult === 'W' ? (isFinalPhase ? 5 : 3) : rewardResult === 'D' ? 2 : 0;
    repGained = rewardResult === 'W' ? (isFinalPhase ? 2.0 : 0.6) : rewardResult === 'D' ? 0.2 : -0.1;
  } else if (competitionType === 'conference') {
    baseCupPe = rewardResult === 'W' ? (isFinalPhase ? 5 : 3) : rewardResult === 'D' ? 1 : 0;
    repGained = rewardResult === 'W' ? (isFinalPhase ? 1.6 : 0.5) : rewardResult === 'D' ? 0.15 : -0.1;
  } else if (competitionType === 'nationalcup') {
    baseCupPe = rewardResult === 'W' ? (isFinalPhase ? 5 : 2) : rewardResult === 'D' ? 1 : 0;
    repGained = rewardResult === 'W' ? (isFinalPhase ? 1.8 : 0.5) : rewardResult === 'D' ? 0.1 : -0.1;
  } else {
    baseCupPe = rewardResult === 'W' ? (isFinalPhase ? 6 : 3) : rewardResult === 'D' ? 2 : 0;
    repGained = rewardResult === 'W' ? (isFinalPhase ? 3.0 : 1.0) : rewardResult === 'D' ? 0.3 : -0.2;
  }

  const matchPeGained = scaleCupPeByStrength(baseCupPe, ownStrength, rivalStrength, isFinalPhase && rewardResult === 'W');

  return {
    myGf,
    myGa,
    rawResult,
    rewardResult,
    hasShootout,
    myPen: hasShootout ? myPen : null,
    rivalPen: hasShootout ? rivalPen : null,
    shootoutWon,
    shootoutLost,
    isChampion,
    matchPeGained,
    repGained
  };
};


