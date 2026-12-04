import { roll1D6 } from './career';

export const MORALE_DEFAULT = 60;
export const MORALE_TALK_COOLDOWN_MATCHES = 5;
export const MORALE_TALK_BOOST = 14;
export const MORALE_TALK_PE_COST = 1;
export const ULTIMO_ALIENTO_COOLDOWN_SMALL = 3;
export const ULTIMO_ALIENTO_COOLDOWN_STRONG = 4;

export function getUltimoAlientoCooldown(tier?: number, myStrength?: number): number {
  const effectiveStrong = (tier || 1) >= 3 || (myStrength || 0) >= 12;
  return effectiveStrong ? ULTIMO_ALIENTO_COOLDOWN_STRONG : ULTIMO_ALIENTO_COOLDOWN_SMALL;
}

export function getLockerRoomTalkBoost(rawMorale: unknown): number {
  const score = clampMorale(rawMorale);
  if (score < 40) return MORALE_TALK_BOOST; // +14 en crisis/tensa
  if (score < 65) return 10;               // +10 en estable
  return 6;                                // +6 en moral alta (evita saltar 68 -> 82 por 1 PE)
}

export type MoraleTier = 'euphoric' | 'high' | 'stable' | 'tense' | 'crisis';

export interface MoraleStatus {
  score: number;
  tier: MoraleTier;
  label: string;
  shortLabel: string;
  description: string;
  hasUltimoAliento: boolean;
  isCrisis: boolean;
}

export interface MoraleMatchModifiers {
  status: MoraleStatus;
  rerollAvailable: boolean;
  ultimoAlientoCooldown: number;
  crisisDefPenalty: number;
  protectedFromStatPenalty: boolean;
  boardWinBonus: number;
  boardLossPenalty: number;
}

export interface MoralePostMatchInput {
  currentMorale?: number | null;
  tier?: number;
  result: 'W' | 'D' | 'L';
  isHome: boolean;
  myGf: number;
  myGa: number;
  myStrength: number;
  rivalStrength: number;
  competitionType?: 'league' | 'champions' | 'europa' | 'nationalcup' | 'worldcup';
  ultimoAlientoUsed?: boolean;
}

export interface MoralePostMatchResult {
  nextMorale: number;
  delta: number;
  reason: string;
  status: MoraleStatus;
}

export function clampMorale(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : MORALE_DEFAULT;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function getMoraleStatus(rawMorale: unknown): MoraleStatus {
  const score = clampMorale(rawMorale);
  if (score >= 80) {
    return {
      score,
      tier: 'euphoric',
      label: 'Eufórica',
      shortLabel: 'Eufórica',
      description: 'Último Aliento activo: 1 reintento de dado fallado en el partido.',
      hasUltimoAliento: true,
      isCrisis: false
    };
  }
  if (score >= 65) {
    return {
      score,
      tier: 'high',
      label: 'Alta',
      shortLabel: 'Alta',
      description: 'Vestuario unido: impulsa el respaldo de la directiva al ganar.',
      hasUltimoAliento: false,
      isCrisis: false
    };
  }
  if (score >= 40) {
    return {
      score,
      tier: 'stable',
      label: 'Estable',
      shortLabel: 'Estable',
      description: 'Equilibrio normal sin bonos ni penalizaciones en el campo.',
      hasUltimoAliento: false,
      isCrisis: false
    };
  }
  if (score >= 20) {
    return {
      score,
      tier: 'tense',
      label: 'Tensa',
      shortLabel: 'Tensa',
      description: 'Alerta en el vestuario: sin ventajas activas y presión en prensa.',
      hasUltimoAliento: false,
      isCrisis: false
    };
  }
  return {
    score,
    tier: 'crisis',
    label: 'En Crisis',
    shortLabel: 'Crisis',
    description: 'Castigo B activo: -1 DEF en clubes grandes y presión directiva en clubes modestos.',
    hasUltimoAliento: false,
    isCrisis: true
  };
}

export type MoraleArrowLevel =
  | 'abysmal'
  | 'very_poor'
  | 'poor'
  | 'fairly_poor'
  | 'okay'
  | 'fairly_good'
  | 'good'
  | 'very_good'
  | 'superb';

export interface MoraleArrowMeta {
  level: MoraleArrowLevel;
  src: string;
  label: string;
}

export const MORALE_ARROW_ICONS: Record<MoraleArrowLevel, MoraleArrowMeta> = {
  abysmal: {
    level: 'abysmal',
    src: '/assets/aistudio/abysmal_2x_04c5db22.png',
    label: 'Moral pésima'
  },
  very_poor: {
    level: 'very_poor',
    src: '/assets/aistudio/very_poor_2x_0933cff0.png',
    label: 'Moral muy baja'
  },
  poor: {
    level: 'poor',
    src: '/assets/aistudio/poor_2x_8d55c999.png',
    label: 'Moral baja'
  },
  fairly_poor: {
    level: 'fairly_poor',
    src: '/assets/aistudio/fairly_poor_2x_4f549f89.png',
    label: 'Moral algo baja'
  },
  okay: {
    level: 'okay',
    src: '/assets/aistudio/okay_2x_725566c8.png',
    label: 'Moral estable'
  },
  fairly_good: {
    level: 'fairly_good',
    src: '/assets/aistudio/fairly_good_2x_b2c9a1ad.png',
    label: 'Moral positiva'
  },
  good: {
    level: 'good',
    src: '/assets/aistudio/good_2x_04b1e222.png',
    label: 'Moral alta'
  },
  very_good: {
    level: 'very_good',
    src: '/assets/aistudio/very_good_2x_2187faa1.png',
    label: 'Moral eufórica'
  },
  superb: {
    level: 'superb',
    src: '/assets/aistudio/superb_2x_d258cc6f.png',
    label: 'Moral máxima'
  }
};

export function getMoraleArrow(rawMorale: unknown): MoraleArrowMeta {
  const score = clampMorale(rawMorale);
  if (score >= 90) return MORALE_ARROW_ICONS.superb;
  if (score >= 80) return MORALE_ARROW_ICONS.very_good;
  if (score >= 70) return MORALE_ARROW_ICONS.good;
  if (score >= 61) return MORALE_ARROW_ICONS.fairly_good;
  if (score >= 40) return MORALE_ARROW_ICONS.okay;
  if (score >= 30) return MORALE_ARROW_ICONS.fairly_poor;
  if (score >= 20) return MORALE_ARROW_ICONS.poor;
  if (score >= 10) return MORALE_ARROW_ICONS.very_poor;
  return MORALE_ARROW_ICONS.abysmal;
}

export function isEligibleForCrisisDefPenalty(params: {
  tier?: number;
  baseDist?: { att?: number; opp?: number; def?: number } | null;
}): boolean {
  const tier = params.tier || 1;
  const dist = params.baseDist;
  const total = (dist?.att || 0) + (dist?.opp || 0) + (dist?.def || 0);
  // Castigo B: clubes grandes / Primera (tier >= 3 o plantilla fuerte >= 11) sufren -1 DEF temporal en crisis;
  // clubes chicos / Segunda con plantilla baja conservan sus atributos intactos.
  return tier >= 3 || total >= 11;
}

export function resolveCareerMoraleMatchModifiers(params: {
  morale?: number | null;
  tier?: number;
  baseDist?: { att?: number; opp?: number; def?: number } | null;
  ultimoAlientoCooldown?: number | null;
}): MoraleMatchModifiers {
  const status = getMoraleStatus(params.morale);
  const eligiblePenalty = isEligibleForCrisisDefPenalty({
    tier: params.tier,
    baseDist: params.baseDist
  });
  const crisisDefPenalty = status.isCrisis && eligiblePenalty ? 1 : 0;
  const ultimoAlientoCooldown = Math.max(0, Math.round(params.ultimoAlientoCooldown || 0));

  return {
    status,
    rerollAvailable: status.hasUltimoAliento && ultimoAlientoCooldown === 0,
    ultimoAlientoCooldown,
    crisisDefPenalty,
    protectedFromStatPenalty: status.isCrisis && !eligiblePenalty,
    boardWinBonus: status.score >= 65 ? 2 : 0,
    boardLossPenalty: status.isCrisis ? 3 : 0
  };
}

export function computePostMatchMoraleUpdate(input: MoralePostMatchInput): MoralePostMatchResult {
  const current = clampMorale(input.currentMorale);
  const tier = input.tier || 1;
  const myStrength = input.myStrength || 0;
  const effectiveTier = Math.max(
    tier,
    myStrength >= 14 ? 4 : myStrength >= 13 ? 3 : myStrength >= 11 ? 2 : 1
  );
  const isSmallClub = effectiveTier <= 2;
  const gd = (input.myGf || 0) - (input.myGa || 0);
  const rivalGap = (input.rivalStrength || 0) - myStrength;
  const isStrongerRival = rivalGap >= 1;
  const isWeakerRival = rivalGap <= -2;
  const isCup = input.competitionType && input.competitionType !== 'league';

  let delta = 0;
  let reason = '';

  if (input.result === 'W') {
    if (isSmallClub) {
      delta = 9;
      if (gd >= 2) delta += 2;
      if (!input.isHome) delta += 2;
      if (isStrongerRival) delta += 3;
      reason = isStrongerRival
        ? 'Campanazo del vestuario ante un rival superior'
        : gd >= 2
        ? 'Victoria contundente que dispara la moral'
        : !input.isHome
        ? 'Triunfo de carácter fuera de casa'
        : 'Victoria que fortalece al grupo';
    } else {
      // Clubes fuertes/élite: ganar ante rivales menores da poca euforia; sostener 80+ exige grandes noches
      if (isWeakerRival) {
        delta = gd >= 3 ? 3 : 2;
        if (isCup && gd >= 2) delta += 1;
        reason = gd >= 3
          ? 'Goleada solvente ante un rival inferior'
          : 'Triunfo esperado ante un rival menor';
      } else if (isStrongerRival || (isCup && rivalGap >= -1)) {
        delta = 5;
        if (gd >= 3) delta += 3;
        else if (gd >= 2) delta += 1;
        if (!input.isHome) delta += 1;
        if (isStrongerRival) delta += 1;
        reason = isCup
          ? (input.competitionType === 'nationalcup'
            ? 'Triunfo de peso en copa nacional'
            : 'Triunfo de peso en torneo internacional')
          : 'Triunfo de jerarquía ante un rival directo';
      } else {
        delta = 4;
        if (gd >= 3) delta += 2;
        else if (gd >= 2) delta += 1;
        if (!input.isHome) delta += 1;
        reason = gd >= 3
          ? 'Goleada que ilusiona al vestuario'
          : 'Victoria sólida del plantel';
      }

      // Amortiguación en la cima: evitar quedarse fijado en 95-100% con triunfos rutinarios
      if (current >= 80 && !isStrongerRival && !isCup && delta > 2) {
        delta = Math.max(1, Math.round(delta * 0.5));
      }
    }
  } else if (input.result === 'D') {
    if (isSmallClub) {
      if (isStrongerRival || !input.isHome) {
        delta = isStrongerRival ? 3 : 2;
        reason = isStrongerRival
          ? 'Punto de orgullo frente a un rival superior'
          : 'Empate valioso como visitante';
      } else {
        delta = 0;
        reason = 'Empate en casa sin sobresaltos en el vestuario';
      }
    } else {
      if (effectiveTier >= 4 && input.isHome && !isStrongerRival) {
        delta = isWeakerRival ? -4 : -3;
        reason = 'Empate en casa que deja mal sabor por la exigencia';
      } else if (isWeakerRival) {
        delta = -3;
        reason = 'Tropiezo ante un rival inferior';
      } else if (!input.isHome && isStrongerRival) {
        delta = 1;
        reason = 'Empate trabajado a domicilio';
      } else {
        delta = 0;
        reason = 'Empate que mantiene el equilibrio interno';
      }
    }
  } else {
    // Derrota
    if (isSmallClub) {
      if (gd === -1 && isStrongerRival && !input.isHome) {
        delta = -2;
        reason = 'Derrota mínima compitiendo ante un favorito';
      } else if (gd <= -3) {
        delta = -8;
        reason = 'Dura goleada que golpea al vestuario';
      } else if (input.isHome && isWeakerRival) {
        delta = -7;
        reason = 'Derrota inesperada en casa';
      } else {
        delta = -4;
        reason = 'Derrota que resta algo de confianza';
      }
    } else {
      if (gd <= -3) {
        delta = -12;
        reason = 'Goleada dolorosa que sacude el vestuario';
      } else if (input.isHome && isWeakerRival) {
        delta = -12;
        reason = 'Derrota en casa ante un rival menor';
      } else if (isWeakerRival) {
        delta = -10;
        reason = 'Derrota inesperada frente a un rival inferior';
      } else {
        delta = -8;
        reason = 'Derrota que genera tensión interna';
      }
    }
  }

  // Desgaste tras gastar el Último Aliento en el partido: libera tensión y baja el pico de euforia
  if (input.ultimoAlientoUsed) {
    const wear = isSmallClub ? 6 : 8;
    delta -= wear;
    reason = `${reason} (Último Aliento gastado: -${wear}% desgaste)`;
  }

  const nextMorale = clampMorale(current + delta);
  return {
    nextMorale,
    delta: nextMorale - current,
    reason,
    status: getMoraleStatus(nextMorale)
  };
}

export function applyLockerRoomTalk(params: {
  currentMorale?: number | null;
  cooldown?: number | null;
  currentPE?: number | null;
}): {
  applied: boolean;
  nextMorale: number;
  delta: number;
  nextCooldown: number;
  peCost: number;
  nextPE: number;
  reason: string;
  status: MoraleStatus;
} {
  const current = clampMorale(params.currentMorale);
  const cooldown = Math.max(0, Math.round(params.cooldown || 0));
  const currentPE =
    typeof params.currentPE === 'number' && Number.isFinite(params.currentPE)
      ? Math.max(0, Math.floor(params.currentPE))
      : 0;

  if (cooldown > 0) {
    return {
      applied: false,
      nextMorale: current,
      delta: 0,
      nextCooldown: cooldown,
      peCost: 0,
      nextPE: currentPE,
      reason: `Charla en enfriamiento (${cooldown} partidos restantes).`,
      status: getMoraleStatus(current)
    };
  }

  if (current >= 100) {
    return {
      applied: false,
      nextMorale: current,
      delta: 0,
      nextCooldown: 0,
      peCost: 0,
      nextPE: currentPE,
      reason: 'La moral ya está al máximo (100%).',
      status: getMoraleStatus(current)
    };
  }

  if (currentPE < MORALE_TALK_PE_COST) {
    return {
      applied: false,
      nextMorale: current,
      delta: 0,
      nextCooldown: 0,
      peCost: 0,
      nextPE: currentPE,
      reason: `Necesitas al menos ${MORALE_TALK_PE_COST} P/E para dar una charla de vestuario.`,
      status: getMoraleStatus(current)
    };
  }

  const talkBoost = getLockerRoomTalkBoost(current);
  const nextMorale = clampMorale(current + talkBoost);
  const delta = nextMorale - current;
  const nextPE = Math.max(0, currentPE - MORALE_TALK_PE_COST);
  const status = getMoraleStatus(nextMorale);
  const reason =
    status.hasUltimoAliento
      ? 'Charla motivacional: el vestuario entra en Euforia (Último Aliento listo).'
      : current < 20
      ? 'Charla de emergencia: el grupo reacciona y sale de la crisis.'
      : 'Charla de vestuario: sube la unión y el compromiso del plantel.';

  return {
    applied: true,
    nextMorale,
    delta,
    nextCooldown: MORALE_TALK_COOLDOWN_MATCHES,
    peCost: MORALE_TALK_PE_COST,
    nextPE,
    reason,
    status
  };
}

export function resetMoraleForNewSeason(rawMorale: unknown): number {
  const current = clampMorale(rawMorale);
  const regressed = Math.round(MORALE_DEFAULT + (current - MORALE_DEFAULT) * 0.35);
  return Math.max(48, Math.min(72, regressed));
}

export function simMatchGoalsWithMorale(params: {
  oppH?: number;
  attH?: number;
  defA?: number;
  oppA?: number;
  attA?: number;
  defH?: number;
  userSide?: 'H' | 'A' | null;
  rerollAvailable?: boolean;
  rollFn?: () => number;
}): {
  sh: number;
  sa: number;
  moraleRerollUsed: boolean;
  moraleRerollSavedGoal: boolean;
} {
  let sh = 0;
  let sa = 0;
  let rerollRemaining = Boolean(params.rerollAvailable && params.userSide);
  let moraleRerollUsed = false;
  let moraleRerollSavedGoal = false;

  const rollDie = params.rollFn || roll1D6;
  const oppH = params.oppH || 0;
  const attH = params.attH || 1;
  const defA = params.defA || 1;
  const oppA = params.oppA || 0;
  const attA = params.attA || 1;
  const defH = params.defH || 1;

  const resolveOpportunity = (att: number, def: number, canRescue: boolean): boolean => {
    let usedRescueHere = false;
    let attDie = rollDie();
    if (attDie > att) {
      if (canRescue && rerollRemaining) {
        rerollRemaining = false;
        moraleRerollUsed = true;
        usedRescueHere = true;
        attDie = rollDie();
        if (attDie > att) return false;
      } else {
        return false;
      }
    }

    let defDie = rollDie();
    if (defDie <= def) {
      if (canRescue && rerollRemaining) {
        rerollRemaining = false;
        moraleRerollUsed = true;
        usedRescueHere = true;
        defDie = rollDie();
      }
    }

    const scored = defDie > def;
    if (scored && usedRescueHere) {
      moraleRerollSavedGoal = true;
    }
    return scored;
  };

  for (let i = 0; i < oppH; i++) {
    if (resolveOpportunity(attH, defA, params.userSide === 'H')) sh++;
  }

  for (let i = 0; i < oppA; i++) {
    if (resolveOpportunity(attA, defH, params.userSide === 'A')) sa++;
  }

  return { sh, sa, moraleRerollUsed, moraleRerollSavedGoal };
}
