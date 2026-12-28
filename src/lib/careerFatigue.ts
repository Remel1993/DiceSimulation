export const FATIGUE_DEFAULT = 0;
export const FATIGUE_LOADED_THRESHOLD = 66;
export const FATIGUE_CRITICAL_THRESHOLD = 85;
export const FATIGUE_EXTREME_THRESHOLD = 90;
export const FATIGUE_REST_RECOVERY = 25;
export const FATIGUE_IDLE_WEEK_RECOVERY = 25;
export const FATIGUE_ROTATION_RELIEF = 22;
export const FATIGUE_BASE_WEEKLY_RECOVERY = 4;
export const FATIGUE_CONGESTION_SURCHARGE = 8;

export type FatigueTier = 'fresh' | 'normal' | 'loaded' | 'critical';

export interface FatigueStatus {
  score: number;
  tier: FatigueTier;
  label: string;
  shortLabel: string;
  description: string;
  blocksUltimoAliento: boolean;
  hasCriticalPenalty: boolean;
}

export interface FatigueMatchModifiers {
  status: FatigueStatus;
  blocksUltimoAliento: boolean;
  fatiguePenaltyAttr: 'def' | 'opp' | null;
  fatiguePenaltyAmount: number;
  rotationActive: boolean;
  rotationApplied: boolean;
  rotationPenaltyAttr: 'att' | 'opp' | null;
  rotationPenaltyAmount: number;
}

export interface PostMatchFatigueInput {
  currentFatigue?: number | null;
  competitionType?: 'league' | 'champions' | 'europa' | 'conference' | 'nationalcup' | 'worldcup';
  isKnockout?: boolean;
  wentToPenalties?: boolean;
  isCongestedWeek?: boolean;
  rotationApplied?: boolean;
  moraleRecoveryBonus?: number;
  crisisFatigueWear?: number;
}

export interface PostMatchFatigueResult {
  nextFatigue: number;
  delta: number;
  reason: string;
  status: FatigueStatus;
}

export function clampFatigue(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : FATIGUE_DEFAULT;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function getFatigueStatus(rawFatigue: unknown): FatigueStatus {
  const score = clampFatigue(rawFatigue);
  if (score >= FATIGUE_CRITICAL_THRESHOLD) {
    return {
      score,
      tier: 'critical',
      label: 'Fatiga Crítica',
      shortLabel: 'Crítica',
      description: 'Sobrecarga severa: bloquea Último Aliento y resta -1 DEF (-1 OPP si DEF=1) hasta descansar o rotar.',
      blocksUltimoAliento: true,
      hasCriticalPenalty: true
    };
  }
  if (score >= FATIGUE_LOADED_THRESHOLD) {
    return {
      score,
      tier: 'loaded',
      label: 'Cargado',
      shortLabel: 'Cargado',
      description: 'Piernas pesadas: bloquea Último Aliento. Conviene rotar o elegir Descanso antes del próximo duelo.',
      blocksUltimoAliento: true,
      hasCriticalPenalty: false
    };
  }
  if (score >= 36) {
    return {
      score,
      tier: 'normal',
      label: 'En ritmo',
      shortLabel: 'En ritmo',
      description: 'Carga competitiva normal sin penalizaciones en el campo.',
      blocksUltimoAliento: false,
      hasCriticalPenalty: false
    };
  }
  return {
    score,
    tier: 'fresh',
    label: 'Fresco',
    shortLabel: 'Fresco',
    description: 'Plantilla descansada y al máximo nivel físico.',
    blocksUltimoAliento: false,
    hasCriticalPenalty: false
  };
}

export type FatigueArrowLevel =
  | 'superb'
  | 'very_good'
  | 'good'
  | 'fairly_good'
  | 'okay'
  | 'fairly_poor'
  | 'poor'
  | 'very_poor'
  | 'abysmal';

export interface FatigueArrowMeta {
  level: FatigueArrowLevel;
  src: string;
  label: string;
}

export const FATIGUE_ARROW_ICONS: Record<FatigueArrowLevel, FatigueArrowMeta> = {
  superb: {
    level: 'superb',
    src: '/assets/fatigue/superb.png',
    label: 'Fresco al máximo'
  },
  very_good: {
    level: 'very_good',
    src: '/assets/fatigue/very_good.png',
    label: 'Muy fresco'
  },
  good: {
    level: 'good',
    src: '/assets/fatigue/good.png',
    label: 'Fresco'
  },
  fairly_good: {
    level: 'fairly_good',
    src: '/assets/fatigue/fairly_good.png',
    label: 'Buen estado físico'
  },
  okay: {
    level: 'okay',
    src: '/assets/fatigue/okay.png',
    label: 'En ritmo'
  },
  fairly_poor: {
    level: 'fairly_poor',
    src: '/assets/fatigue/fairly_poor.png',
    label: 'Algo cargado'
  },
  poor: {
    level: 'poor',
    src: '/assets/fatigue/poor.png',
    label: 'Cargado'
  },
  very_poor: {
    level: 'very_poor',
    src: '/assets/fatigue/very_poor.png',
    label: 'Fatiga crítica'
  },
  abysmal: {
    level: 'abysmal',
    src: '/assets/fatigue/abysmal.png',
    label: 'Plantel exhausto'
  }
};

export function getFatigueArrow(rawFatigue: unknown): FatigueArrowMeta {
  const score = clampFatigue(rawFatigue);
  if (score <= 14) return FATIGUE_ARROW_ICONS.superb;
  if (score <= 25) return FATIGUE_ARROW_ICONS.very_good;
  if (score <= 35) return FATIGUE_ARROW_ICONS.good;
  if (score <= 49) return FATIGUE_ARROW_ICONS.fairly_good;
  if (score <= 65) return FATIGUE_ARROW_ICONS.okay;
  if (score <= 74) return FATIGUE_ARROW_ICONS.fairly_poor;
  if (score <= 84) return FATIGUE_ARROW_ICONS.poor;
  if (score <= 92) return FATIGUE_ARROW_ICONS.very_poor;
  return FATIGUE_ARROW_ICONS.abysmal;
}

export function resolveCareerFatigueMatchModifiers(params: {
  fatigue?: number | null;
  rotationActive?: boolean | null;
  effectiveDist?: { att?: number; opp?: number; def?: number } | null;
}): FatigueMatchModifiers {
  const status = getFatigueStatus(params.fatigue);
  const dist = params.effectiveDist || { att: 3, opp: 3, def: 3 };
  const att = Math.max(1, dist.att || 1);
  const opp = Math.max(1, dist.opp || 1);
  const def = Math.max(1, dist.def || 1);

  let fatiguePenaltyAttr: 'def' | 'opp' | null = null;
  if (status.hasCriticalPenalty) {
    if (def > 1) fatiguePenaltyAttr = 'def';
    else if (opp > 1) fatiguePenaltyAttr = 'opp';
  }

  const rotationActive = Boolean(params.rotationActive);
  let rotationPenaltyAttr: 'att' | 'opp' | null = null;
  if (rotationActive) {
    if (att > 1) rotationPenaltyAttr = 'att';
    else if (opp > 1) rotationPenaltyAttr = 'opp';
  }

  return {
    status,
    blocksUltimoAliento: status.blocksUltimoAliento,
    fatiguePenaltyAttr,
    fatiguePenaltyAmount: fatiguePenaltyAttr ? 1 : 0,
    rotationActive,
    rotationApplied: Boolean(rotationActive && rotationPenaltyAttr),
    rotationPenaltyAttr,
    rotationPenaltyAmount: rotationActive && rotationPenaltyAttr ? 1 : 0
  };
}

export function computePostMatchFatigueUpdate(input: PostMatchFatigueInput): PostMatchFatigueResult {
  const current = clampFatigue(input.currentFatigue);
  const isCup = input.competitionType && input.competitionType !== 'league';
  const baseLoad = input.isKnockout ? 13 : isCup ? 12 : 10;
  const penLoad = input.wentToPenalties ? 3 : 0;
  const congestionLoad = input.isCongestedWeek ? FATIGUE_CONGESTION_SURCHARGE : 0;
  const baseRecovery = (!input.isCongestedWeek && current > 0)
    ? Math.min(current, FATIGUE_BASE_WEEKLY_RECOVERY)
    : 0;
  const crisisWear = Math.max(0, Math.round(input.crisisFatigueWear || 0));
  const moraleRelief = Math.max(0, Math.round(input.moraleRecoveryBonus || 0));
  const rotationRelief = input.rotationApplied ? FATIGUE_ROTATION_RELIEF : 0;

  const rawDelta = baseLoad + penLoad + congestionLoad + crisisWear - baseRecovery - moraleRelief - rotationRelief;
  const nextFatigue = clampFatigue(current + rawDelta);
  const delta = nextFatigue - current;

  const tags: string[] = [];
  if (input.rotationApplied) tags.push('Rotación activa');
  if (input.isCongestedWeek) tags.push('Semana doble');
  if (baseRecovery > 0) tags.push(`Recup. base -${baseRecovery}%`);
  if (input.wentToPenalties) tags.push('Prórroga/Penaltis');
  if (moraleRelief > 0) tags.push('Euforia máxima');
  if (crisisWear > 0) tags.push('Desgaste de crisis');

  const reason = input.rotationApplied
    ? `Rotación ejecutada (${tags.join(' · ')})`
    : tags.length > 0
      ? `Carga de partido (${tags.join(' · ')})`
      : 'Carga competitiva estándar del partido';

  return {
    nextFatigue,
    delta,
    reason,
    status: getFatigueStatus(nextFatigue)
  };
}

export function computeTrainingFatigueDelta(params: {
  die: number;
  injuryOccurred?: boolean;
}): { delta: number; reason: string } {
  const die = Math.max(1, Math.min(6, Math.round(params.die || 3)));
  if (die <= 2) {
    return { delta: 7, reason: 'Entrenamiento intenso (+7% fatiga)' };
  }
  if (die >= 6) {
    return {
      delta: 8,
      reason: params.injuryOccurred
        ? 'Sobrecarga y golpe en entreno (+8% fatiga)'
        : 'Sesión exigente al límite (+8% fatiga)'
    };
  }
  return { delta: 4, reason: 'Sesión táctica rutinaria (+4% fatiga)' };
}

export function applyRestRecovery(rawFatigue: unknown, amount: number = FATIGUE_REST_RECOVERY): PostMatchFatigueResult {
  const current = clampFatigue(rawFatigue);
  const recovery = Math.max(1, Math.round(amount));
  const nextFatigue = clampFatigue(current - recovery);
  return {
    nextFatigue,
    delta: nextFatigue - current,
    reason: `Descanso y recuperación muscular (${nextFatigue - current}% fatiga)`,
    status: getFatigueStatus(nextFatigue)
  };
}

export function recoverFatigueForIdleWeeks(
  rawFatigue: unknown,
  weeks: number = 1
): PostMatchFatigueResult {
  const current = clampFatigue(rawFatigue);
  const count = Math.max(0, Math.round(weeks));
  if (count <= 0) {
    return {
      nextFatigue: current,
      delta: 0,
      reason: 'Sin cambio de fatiga',
      status: getFatigueStatus(current)
    };
  }
  const nextFatigue = clampFatigue(current - count * FATIGUE_IDLE_WEEK_RECOVERY);
  return {
    nextFatigue,
    delta: nextFatigue - current,
    reason: count > 1
      ? `Recuperación en ${count} semanas sin partido`
      : 'Semana limpia de descanso',
    status: getFatigueStatus(nextFatigue)
  };
}

export function resetFatigueForNewSeason(): number {
  return FATIGUE_DEFAULT;
}

export interface ExtremeFatiguePunishmentResult {
  triggered: boolean;
  riskChance: number;
  injury: {
    attr: 'att' | 'opp' | 'def';
    label: string;
    scope: 'next';
    penalty: 1;
    fromExtremeFatigue: true;
  } | null;
  moralePenalty: number;
  notice: string | null;
}

export function getExtremeFatigueInjuryChance(rawFatigue: unknown): number {
  const score = clampFatigue(rawFatigue);
  if (score < FATIGUE_EXTREME_THRESHOLD) return 0;
  if (score >= 100) return 0.85;
  if (score >= 95) return 0.65;
  return 0.4;
}

export function resolvePostMatchExtremeFatiguePunishment(params: {
  preMatchFatigue: unknown;
  rotationApplied?: boolean | null;
  medicalImmunityWeeks?: number | null;
  hasExistingInjury?: boolean;
  isFired?: boolean;
  rollFn?: () => number;
  attrRollFn?: () => number;
}): ExtremeFatiguePunishmentResult {
  const score = clampFatigue(params.preMatchFatigue);
  if (params.isFired || params.rotationApplied || score < FATIGUE_EXTREME_THRESHOLD) {
    return {
      triggered: false,
      riskChance: 0,
      injury: null,
      moralePenalty: 0,
      notice: null
    };
  }

  const riskChance = getExtremeFatigueInjuryChance(score);
  const moralePenalty = 3;
  const immunity = Math.max(0, Math.round(params.medicalImmunityWeeks || 0));

  if (immunity <= 0 && !params.hasExistingInjury) {
    const roll = (params.rollFn || Math.random)();
    if (roll < riskChance) {
      const attrs: Array<{ attr: 'att' | 'opp' | 'def'; label: string }> = [
        { attr: 'att', label: 'Ataque' },
        { attr: 'opp', label: 'Ocasiones' },
        { attr: 'def', label: 'Defensa' }
      ];
      const pickIdx = Math.min(2, Math.max(0, Math.floor((params.attrRollFn || Math.random)() * attrs.length)));
      const picked = attrs[pickIdx];
      return {
        triggered: true,
        riskChance,
        injury: {
          attr: picked.attr,
          label: picked.label,
          scope: 'next',
          penalty: 1,
          fromExtremeFatigue: true
        },
        moralePenalty,
        notice: `Castigo por fatiga extrema (${score}%): lesión muscular (-1 ${picked.label} el próximo partido) y -${moralePenalty}% moral.`
      };
    }
  }

  return {
    triggered: true,
    riskChance,
    injury: null,
    moralePenalty,
    notice: immunity > 0
      ? `Sobreesfuerzo extremo (${score}% sin rotar): la inmunidad médica evitó la lesión, pero el vestuario pierde -${moralePenalty}% moral.`
      : `Sobreesfuerzo extremo (${score}% sin rotar): el desgaste cuesta -${moralePenalty}% moral en el vestuario.`
  };
}

