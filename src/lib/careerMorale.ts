import { roll1D6 } from './career';

export const MORALE_DEFAULT = 60;
export const MORALE_TALK_COOLDOWN_MATCHES = 4;
export const MORALE_TALK_BOOST = 14;
export const MORALE_TALK_PE_COST = 0;
export const ULTIMO_ALIENTO_COOLDOWN_SMALL = 3;
export const ULTIMO_ALIENTO_COOLDOWN_STRONG = 4;

export type LockerRoomTalkTone = 'motivate' | 'demand' | 'calm';

export interface PendingMoraleTalk {
  tone: LockerRoomTalkTone;
  label: string;
  winBonus: number;
  lossPenalty?: number;
  drawPenalty?: number;
  lossDamageMultiplier?: number;
  boardWinBonus?: number;
}

export interface LockerRoomTalkOption {
  tone: LockerRoomTalkTone;
  title: string;
  shortTag: string;
  effectHint: string;
}

export const LOCKER_ROOM_TALK_OPTIONS: LockerRoomTalkOption[] = [
  {
    tone: 'motivate',
    title: 'Motivar al grupo',
    shortTag: 'Equilibrada',
    effectHint: 'Sube la moral hoy y da +5% extra si ganas el próximo partido (-2% si pierdes).'
  },
  {
    tone: 'demand',
    title: 'Exigir victoria',
    shortTag: 'Alto riesgo',
    effectHint: 'Impulso breve hoy; si ganas +9% extra y +2 confianza, pero perder resta -7%.'
  },
  {
    tone: 'calm',
    title: 'Quitar presión',
    shortTag: 'Protectora',
    effectHint: 'Calma el vestuario y reduce a la mitad la caída de moral si pierdes el siguiente duelo.'
  }
];

export function getUltimoAlientoCooldown(tier?: number, myStrength?: number): number {
  const effectiveStrong = (tier || 1) >= 3 || (myStrength || 0) >= 12;
  return effectiveStrong ? ULTIMO_ALIENTO_COOLDOWN_STRONG : ULTIMO_ALIENTO_COOLDOWN_SMALL;
}

export function getLockerRoomTalkBoost(
  rawMorale: unknown,
  tone: LockerRoomTalkTone = 'motivate'
): number {
  const score = clampMorale(rawMorale);
  if (tone === 'demand') {
    if (score < 40) return 6;
    if (score < 65) return 4;
    return 2;
  }
  if (tone === 'calm') {
    if (score < 40) return 9;
    if (score < 65) return 6;
    return 4;
  }
  if (score < 40) return MORALE_TALK_BOOST; // +14 en crisis/tensa
  if (score < 65) return 10;               // +10 en estable
  return 6;                                // +6 en moral alta
}

export function extractRecentStreakFromSeasonLog(seasonLog: any[] = []): {
  streakWinsBefore: number;
  streakLossesBefore: number;
} {
  if (!Array.isArray(seasonLog) || seasonLog.length === 0) {
    return { streakWinsBefore: 0, streakLossesBefore: 0 };
  }
  const results = seasonLog
    .map((entry) => entry?.result)
    .filter((r): r is 'W' | 'D' | 'L' => r === 'W' || r === 'D' || r === 'L');
  if (results.length === 0) {
    return { streakWinsBefore: 0, streakLossesBefore: 0 };
  }
  let streakWinsBefore = 0;
  let streakLossesBefore = 0;
  if (results[0] === 'W') {
    while (streakWinsBefore < results.length && results[streakWinsBefore] === 'W') {
      streakWinsBefore++;
    }
  } else if (results[0] === 'L') {
    while (streakLossesBefore < results.length && results[streakLossesBefore] === 'L') {
      streakLossesBefore++;
    }
  }
  return { streakWinsBefore, streakLossesBefore };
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
  euphoricSustainedBonus: boolean;
}

export interface MoraleMatchModifiers {
  status: MoraleStatus;
  rerollAvailable: boolean;
  blockedByFatigue: boolean;
  ultimoAlientoCooldown: number;
  crisisDefPenalty: number;
  crisisDirectMatchOppPenalty: number;
  crisisFatigueWear: number;
  protectedFromStatPenalty: boolean;
  euphoricSustainedBonus: boolean;
  fatigueRecoveryBonus: number;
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
  competitionType?: 'league' | 'champions' | 'europa' | 'conference' | 'nationalcup' | 'worldcup';
  ultimoAlientoUsed?: boolean;
  moraleRerollSavedGoal?: boolean;
  wonOnPenalties?: boolean;
  isKnockout?: boolean;
  isDerby?: boolean;
  streakWinsBefore?: number;
  streakLossesBefore?: number;
  pendingTalk?: PendingMoraleTalk | null;
}

export interface MoralePostMatchResult {
  nextMorale: number;
  delta: number;
  reason: string;
  status: MoraleStatus;
  talkBoardWinBonus: number;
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
      label: score >= 90 ? 'Euforia Máxima' : 'Eufórica',
      shortLabel: score >= 90 ? 'Euforia+' : 'Eufórica',
      description: score >= 90
        ? 'Último Aliento activo, +4 respaldo directivo y -3% desgaste físico por partido.'
        : 'Último Aliento activo: 1 reintento de dado fallado en el partido.',
      hasUltimoAliento: true,
      isCrisis: false,
      euphoricSustainedBonus: score >= 90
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
      isCrisis: false,
      euphoricSustainedBonus: false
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
      isCrisis: false,
      euphoricSustainedBonus: false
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
      isCrisis: false,
      euphoricSustainedBonus: false
    };
  }
  return {
    score,
    tier: 'crisis',
    label: 'En Crisis',
    shortLabel: 'Crisis',
    description: 'Crisis interna: -1 DEF en grandes, -1 OPP en derbis/duelos directos en modestos, +4% fatiga y presión directiva.',
    hasUltimoAliento: false,
    isCrisis: true,
    euphoricSustainedBonus: false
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
  return tier >= 3 || total >= 11;
}

export function resolveCareerMoraleMatchModifiers(params: {
  morale?: number | null;
  tier?: number;
  baseDist?: { att?: number; opp?: number; def?: number } | null;
  ultimoAlientoCooldown?: number | null;
  fatigueBlockedUltimoAliento?: boolean;
  isDerby?: boolean;
  isDirectRival?: boolean;
}): MoraleMatchModifiers {
  const status = getMoraleStatus(params.morale);
  const eligiblePenalty = isEligibleForCrisisDefPenalty({
    tier: params.tier,
    baseDist: params.baseDist
  });
  const crisisDefPenalty = status.isCrisis && eligiblePenalty ? 1 : 0;
  const protectedFromStatPenalty = status.isCrisis && !eligiblePenalty;
  const crisisDirectMatchOppPenalty =
    protectedFromStatPenalty && (params.isDerby || params.isDirectRival) ? 1 : 0;
  const crisisFatigueWear = status.isCrisis ? 4 : 0;
  const ultimoAlientoCooldown = Math.max(0, Math.round(params.ultimoAlientoCooldown || 0));
  const rawReady = status.hasUltimoAliento && ultimoAlientoCooldown === 0;
  const blockedByFatigue = Boolean(rawReady && params.fatigueBlockedUltimoAliento);

  return {
    status,
    rerollAvailable: rawReady && !blockedByFatigue,
    blockedByFatigue,
    ultimoAlientoCooldown,
    crisisDefPenalty,
    crisisDirectMatchOppPenalty,
    crisisFatigueWear,
    protectedFromStatPenalty,
    euphoricSustainedBonus: status.euphoricSustainedBonus,
    fatigueRecoveryBonus: status.euphoricSustainedBonus ? 3 : 0,
    boardWinBonus: status.euphoricSustainedBonus ? 4 : status.score >= 65 ? 2 : 0,
    boardLossPenalty: status.isCrisis ? (eligiblePenalty ? 4 : 5) : 0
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
  const isCup = Boolean(input.competitionType && input.competitionType !== 'league');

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

  // Contexto de calendario y partido: derbi, eliminatoria, rachas y rescate épico
  const notes: string[] = [];
  if (input.isDerby) {
    if (input.result === 'W') {
      delta += 3;
      notes.push('+3% Clásico ganado');
    } else if (input.result === 'L') {
      delta -= 3;
      notes.push('-3% Golpe en el clásico');
    }
  }

  if (input.isKnockout) {
    if (input.result === 'W') {
      delta += 2;
      notes.push('+2% Noche de eliminatoria');
    } else if (input.result === 'L') {
      delta -= 2;
      notes.push('-2% Presión eliminatoria');
    }
  }

  const streakWinsBefore = Math.max(0, Math.round(input.streakWinsBefore || 0));
  const streakLossesBefore = Math.max(0, Math.round(input.streakLossesBefore || 0));

  if (input.result === 'W') {
    if (streakLossesBefore >= 3) {
      delta += 4;
      notes.push('+4% Corta mala racha');
    } else if (streakWinsBefore >= 4) {
      delta += 3;
      notes.push('+3% Inercia ganadora');
    } else if (streakWinsBefore >= 2) {
      delta += 2;
      notes.push('+2% Racha positiva');
    }
  } else if (input.result === 'L') {
    if (streakLossesBefore >= 4) {
      delta -= 3;
      notes.push('-3% Espiral negativa');
    } else if (streakLossesBefore >= 2) {
      delta -= 2;
      notes.push('-2% Mala racha');
    }
  }

  if ((input.wonOnPenalties || (input.moraleRerollSavedGoal && input.result === 'W'))) {
    delta += 3;
    notes.push('+3% Épica en el desenlace');
  }

  let talkBoardWinBonus = 0;
  if (input.pendingTalk) {
    if (input.result === 'W') {
      if (input.pendingTalk.winBonus) {
        delta += input.pendingTalk.winBonus;
        notes.push(`+${input.pendingTalk.winBonus}% ${input.pendingTalk.label}`);
      }
      talkBoardWinBonus = input.pendingTalk.boardWinBonus || 0;
    } else if (input.result === 'D') {
      if (input.pendingTalk.drawPenalty) {
        delta += input.pendingTalk.drawPenalty;
        notes.push(`${input.pendingTalk.drawPenalty}% ${input.pendingTalk.label}`);
      }
    } else if (input.result === 'L') {
      if (input.pendingTalk.lossDamageMultiplier && delta < 0) {
        const cushioned = Math.ceil(delta * input.pendingTalk.lossDamageMultiplier);
        notes.push(`Amortiguado por ${input.pendingTalk.label}`);
        delta = cushioned;
      } else if (input.pendingTalk.lossPenalty) {
        delta += input.pendingTalk.lossPenalty;
        notes.push(`${input.pendingTalk.lossPenalty}% ${input.pendingTalk.label}`);
      }
    }
  }

  // Desgaste tras gastar el Último Aliento en el partido
  if (input.ultimoAlientoUsed) {
    const wear = isSmallClub ? 6 : 8;
    delta -= wear;
    notes.push(`Último Aliento gastado: -${wear}% desgaste`);
  }

  if (notes.length > 0) {
    reason = `${reason} (${notes.join(' · ')})`;
  }

  const nextMorale = clampMorale(current + delta);
  return {
    nextMorale,
    delta: nextMorale - current,
    reason,
    status: getMoraleStatus(nextMorale),
    talkBoardWinBonus
  };
}

export function applyLockerRoomTalk(params: {
  currentMorale?: number | null;
  cooldown?: number | null;
  tone?: LockerRoomTalkTone;
  currentPE?: number | null;
}): {
  applied: boolean;
  tone: LockerRoomTalkTone;
  nextMorale: number;
  delta: number;
  nextCooldown: number;
  peCost: number;
  nextPE: number;
  pendingTalk: PendingMoraleTalk | null;
  reason: string;
  status: MoraleStatus;
} {
  const tone: LockerRoomTalkTone =
    params.tone === 'demand' || params.tone === 'calm' ? params.tone : 'motivate';
  const current = clampMorale(params.currentMorale);
  const cooldown = Math.max(0, Math.round(params.cooldown || 0));
  const currentPE =
    typeof params.currentPE === 'number' && Number.isFinite(params.currentPE)
      ? Math.max(0, Math.floor(params.currentPE))
      : 0;

  if (cooldown > 0) {
    return {
      applied: false,
      tone,
      nextMorale: current,
      delta: 0,
      nextCooldown: cooldown,
      peCost: 0,
      nextPE: currentPE,
      pendingTalk: null,
      reason: `Charla en enfriamiento (${cooldown} partidos restantes).`,
      status: getMoraleStatus(current)
    };
  }

  if (current >= 100 && tone === 'motivate') {
    return {
      applied: false,
      tone,
      nextMorale: current,
      delta: 0,
      nextCooldown: 0,
      peCost: 0,
      nextPE: currentPE,
      pendingTalk: null,
      reason: 'La moral ya está al máximo (100%).',
      status: getMoraleStatus(current)
    };
  }

  const talkBoost = getLockerRoomTalkBoost(current, tone);
  const nextMorale = clampMorale(current + talkBoost);
  const delta = nextMorale - current;
  const status = getMoraleStatus(nextMorale);

  let pendingTalk: PendingMoraleTalk;
  let reason: string;

  if (tone === 'demand') {
    pendingTalk = {
      tone: 'demand',
      label: 'Charla de exigencia',
      winBonus: 9,
      drawPenalty: -3,
      lossPenalty: -7,
      boardWinBonus: 2
    };
    reason = 'Charla de exigencia máxima: ganar el próximo partido dispara el vestuario (+9%); perder pasará factura (-7%).';
  } else if (tone === 'calm') {
    pendingTalk = {
      tone: 'calm',
      label: 'Charla protectora',
      winBonus: 2,
      lossDamageMultiplier: 0.5
    };
    reason = 'Charla para quitar presión: el plantel juega más suelto y amortigua a la mitad un tropiezo.';
  } else {
    pendingTalk = {
      tone: 'motivate',
      label: 'Charla motivacional',
      winBonus: 5,
      lossPenalty: -2
    };
    reason = status.hasUltimoAliento
      ? 'Charla motivacional: el vestuario entra en Euforia (Último Aliento listo).'
      : current < 20
      ? 'Charla de emergencia: el grupo reacciona y sale de la crisis.'
      : 'Charla motivacional: sube la unión y premia la victoria (+5% extra).';
  }

  return {
    applied: true,
    tone,
    nextMorale,
    delta,
    nextCooldown: MORALE_TALK_COOLDOWN_MATCHES,
    peCost: 0,
    nextPE: currentPE,
    pendingTalk,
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
