import { clampRep } from './career';
import {
  countOfficialSeasonMatches,
  getOfficialSeasonMatches,
  hasEquippedTrait
} from './careerTraits';

export type PromiseKind =
  | 'points_sprint'
  | 'unbeaten_run'
  | 'win_streak_target'
  | 'clean_sheets'
  | 'goal_fest'
  | 'world_cup_push';

export interface PromiseReward {
  pe?: number;
  rep?: number;
  morale?: number;
  boardMomentum?: number;
  medicalImmunityWeeks?: number;
}

export interface PromisePenalty {
  morale?: number;
  boardMomentum?: number;
}

export interface CareerPromiseTemplate {
  kind: PromiseKind;
  title: string;
  audience: 'Directiva' | 'Vestuario' | 'Afición';
  description: string;
  windowMatches: number;
  targetValue: number;
  unitLabel: string;
  reward: PromiseReward;
  penalty: PromisePenalty;
  rewardHint: string;
  penaltyHint: string;
  clubsOnly?: boolean;
  nationalOnly?: boolean;
}

export interface ActiveCareerPromise {
  id: string;
  kind: PromiseKind;
  title: string;
  audience: 'Directiva' | 'Vestuario' | 'Afición';
  description: string;
  windowMatches: number;
  targetValue: number;
  unitLabel: string;
  reward: PromiseReward;
  penalty: PromisePenalty;
  rewardHint: string;
  penaltyHint: string;
  startLogCount: number;
  startSeason: number;
  startWeek: number;
  matchesPlayed: number;
  currentValue: number;
  status: 'active' | 'completed' | 'failed';
  resolvedWeek?: number;
  resolvedDeltas?: string[];
}

export const CAREER_PROMISE_TEMPLATES: CareerPromiseTemplate[] = [
  {
    kind: 'points_sprint',
    title: 'Sprint de puntos',
    audience: 'Directiva',
    description: 'Sumar al menos 10 puntos en los próximos 5 partidos oficiales.',
    windowMatches: 5,
    targetValue: 10,
    unitLabel: 'pts',
    reward: { pe: 5, rep: 1.4, morale: 8, boardMomentum: 2 },
    penalty: { morale: -6, boardMomentum: -1 },
    rewardHint: '+5 PE · +1.4 Rep · +8% Moral · +2 Directiva',
    penaltyHint: '-6% Moral · -1 Directiva',
    clubsOnly: true
  },
  {
    kind: 'unbeaten_run',
    title: 'Fortaleza invicta',
    audience: 'Vestuario',
    description: 'Evitar la derrota en los próximos 4 partidos oficiales.',
    windowMatches: 4,
    targetValue: 4,
    unitLabel: 'sin perder',
    reward: { pe: 4, rep: 1.1, morale: 9, boardMomentum: 1 },
    penalty: { morale: -5, boardMomentum: -1 },
    rewardHint: '+4 PE · +1.1 Rep · +9% Moral · +1 Directiva',
    penaltyHint: '-5% Moral · -1 Directiva',
    clubsOnly: true
  },
  {
    kind: 'win_streak_target',
    title: 'Pegada ganadora',
    audience: 'Directiva',
    description: 'Ganar al menos 3 de los próximos 4 partidos oficiales.',
    windowMatches: 4,
    targetValue: 3,
    unitLabel: 'victorias',
    reward: { pe: 6, rep: 1.8, morale: 10, boardMomentum: 2 },
    penalty: { morale: -7, boardMomentum: -2 },
    rewardHint: '+6 PE · +1.8 Rep · +10% Moral · +2 Directiva',
    penaltyHint: '-7% Moral · -2 Directiva',
    clubsOnly: true
  },
  {
    kind: 'clean_sheets',
    title: 'Cerrojo defensivo',
    audience: 'Vestuario',
    description: 'Mantener 2 porterías a cero en los próximos 5 partidos.',
    windowMatches: 5,
    targetValue: 2,
    unitLabel: 'vallas invictas',
    reward: { pe: 5, rep: 1.0, morale: 7, medicalImmunityWeeks: 1 },
    penalty: { morale: -4, boardMomentum: -1 },
    rewardHint: '+5 PE · +1.0 Rep · +7% Moral · +1 sem. inmunidad',
    penaltyHint: '-4% Moral · -1 Directiva',
    clubsOnly: true
  },
  {
    kind: 'goal_fest',
    title: 'Propuesta ofensiva',
    audience: 'Afición',
    description: 'Marcar al menos 8 goles en los próximos 4 partidos.',
    windowMatches: 4,
    targetValue: 8,
    unitLabel: 'goles',
    reward: { pe: 5, rep: 1.2, morale: 8 },
    penalty: { morale: -5 },
    rewardHint: '+5 PE · +1.2 Rep · +8% Moral',
    penaltyHint: '-5% Moral',
    clubsOnly: true
  },
  {
    kind: 'world_cup_push',
    title: 'Impulso mundialista',
    audience: 'Afición',
    description: 'Ganar al menos 2 de los próximos 3 partidos del torneo.',
    windowMatches: 3,
    targetValue: 2,
    unitLabel: 'victorias',
    reward: { pe: 5, rep: 2.0, morale: 10, boardMomentum: 2 },
    penalty: { morale: -6, boardMomentum: -1 },
    rewardHint: '+5 PE · +2.0 Rep · +10% Moral · +2 Directiva',
    penaltyHint: '-6% Moral · -1 Directiva',
    nationalOnly: true
  }
];

export function getAvailablePromiseTemplates(career: any): CareerPromiseTemplate[] {
  const isNational = career?.compId === 'C2';
  const eligible = CAREER_PROMISE_TEMPLATES.filter((t) =>
    isNational ? !t.clubsOnly : !t.nationalOnly
  );
  if (eligible.length <= 3) return eligible;

  const recentKinds = new Set<string>(
    (Array.isArray(career?.promiseHistory) ? career.promiseHistory : [])
      .slice(0, 2)
      .map((p: any) => p?.kind)
  );
  const fresh = eligible.filter((t) => !recentKinds.has(t.kind));
  const pool = fresh.length >= 3 ? fresh : [...fresh, ...eligible.filter((t) => recentKinds.has(t.kind))];
  return pool.slice(0, 3);
}

export function startCareerPromise(
  career: any,
  kind: PromiseKind,
  currentWeek: number,
  seasonNumber?: number
): any {
  if (!career?.active || career?.fired || career?.activePromise) return career;
  const tpl = CAREER_PROMISE_TEMPLATES.find((t) => t.kind === kind);
  if (!tpl) return career;

  const startLogCount = countOfficialSeasonMatches(career.seasonLog);
  const startSeason =
    typeof seasonNumber === 'number' && seasonNumber >= 1
      ? seasonNumber
      : (Number(career.season) || 1);
  const promise: ActiveCareerPromise = {
    id: `${tpl.kind}_s${startSeason}_w${currentWeek}_${startLogCount}`,
    kind: tpl.kind,
    title: tpl.title,
    audience: tpl.audience,
    description: tpl.description,
    windowMatches: tpl.windowMatches,
    targetValue: tpl.targetValue,
    unitLabel: tpl.unitLabel,
    reward: { ...tpl.reward },
    penalty: { ...tpl.penalty },
    rewardHint: tpl.rewardHint,
    penaltyHint: tpl.penaltyHint,
    startLogCount,
    startSeason,
    startWeek: currentWeek,
    matchesPlayed: 0,
    currentValue: 0,
    status: 'active'
  };

  return {
    ...career,
    activePromise: promise,
    lastResolvedPromise: null
  };
}

function computePromiseProgress(
  promise: ActiveCareerPromise,
  matches: any[]
): { currentValue: number; matchesPlayed: number; outcome: 'active' | 'completed' | 'failed' } {
  const slice = matches.slice(0, promise.windowMatches);
  const played = slice.length;
  const remaining = Math.max(0, promise.windowMatches - played);

  let currentValue = 0;
  let maxPossible = 0;

  switch (promise.kind) {
    case 'points_sprint': {
      for (const m of slice) {
        if (m.result === 'W') currentValue += 3;
        else if (m.result === 'D') currentValue += 1;
      }
      maxPossible = currentValue + remaining * 3;
      break;
    }
    case 'unbeaten_run': {
      let lost = false;
      for (const m of slice) {
        if (m.result === 'L') {
          lost = true;
        } else {
          currentValue += 1;
        }
      }
      if (lost) {
        return { currentValue, matchesPlayed: played, outcome: 'failed' };
      }
      maxPossible = currentValue + remaining;
      break;
    }
    case 'win_streak_target':
    case 'world_cup_push': {
      for (const m of slice) {
        if (m.result === 'W') currentValue += 1;
      }
      maxPossible = currentValue + remaining;
      break;
    }
    case 'clean_sheets': {
      for (const m of slice) {
        if (typeof m.ga === 'number' && m.ga === 0) currentValue += 1;
      }
      maxPossible = currentValue + remaining;
      break;
    }
    case 'goal_fest': {
      for (const m of slice) {
        currentValue += Math.max(0, Number(m.gf) || 0);
      }
      maxPossible = Infinity;
      break;
    }
  }

  if (currentValue >= promise.targetValue) {
    return { currentValue, matchesPlayed: played, outcome: 'completed' };
  }
  if (played >= promise.windowMatches || maxPossible < promise.targetValue) {
    return { currentValue, matchesPlayed: played, outcome: 'failed' };
  }
  return { currentValue, matchesPlayed: played, outcome: 'active' };
}

export function evaluateCareerPromiseStep(
  career: any,
  currentWeek: number,
  seasonNumber?: number
): any {
  const active: ActiveCareerPromise | null = career?.activePromise || null;
  if (!career?.active || career?.fired || !active || active.status !== 'active') {
    return career;
  }

  const currentSeason =
    typeof seasonNumber === 'number' && seasonNumber >= 1
      ? seasonNumber
      : (Number(career.season) || 1);
  if (active.startSeason !== currentSeason) {
    return { ...career, activePromise: null };
  }

  const official = getOfficialSeasonMatches(career.seasonLog);
  const deltaCount = Math.max(0, official.length - active.startLogCount);
  if (deltaCount === 0) {
    return career;
  }

  // seasonLog está ordenado de más reciente a más antiguo; tomamos los partidos desde que inició la promesa en orden cronológico
  const matchesSinceStart = official.slice(0, deltaCount).reverse();
  const { currentValue, matchesPlayed, outcome } = computePromiseProgress(active, matchesSinceStart);

  if (outcome === 'active') {
    return {
      ...career,
      activePromise: {
        ...active,
        currentValue,
        matchesPlayed
      }
    };
  }

  const hasDiplomat = hasEquippedTrait(career, 'board_whisperer');
  const hasIron = hasEquippedTrait(career, 'iron_manager');
  const deltas: string[] = [];

  let nextPe = typeof career.pe === 'number' ? career.pe : 0;
  let nextSeasonPe = typeof career.seasonPeEarned === 'number' ? career.seasonPeEarned : 0;
  let nextRep = typeof career.reputation === 'number' ? career.reputation : 10;
  let nextMorale = typeof career.morale === 'number' ? career.morale : 60;
  let nextMomentum = typeof career.boardMoraleMomentum === 'number' ? career.boardMoraleMomentum : 0;
  let nextImmunity = typeof career.medicalImmunityWeeks === 'number' ? career.medicalImmunityWeeks : 0;

  if (outcome === 'completed') {
    const peGain = (active.reward.pe || 0) + (hasIron ? 2 : 0);
    const repGain = active.reward.rep || 0;
    const moraleGain = active.reward.morale || 0;
    const boardGain = (active.reward.boardMomentum || 0) + (hasDiplomat ? 1 : 0);
    const immGain = active.reward.medicalImmunityWeeks
      ? active.reward.medicalImmunityWeeks + (hasIron ? 1 : 0)
      : 0;

    if (peGain > 0) {
      nextPe += peGain;
      nextSeasonPe += peGain;
      deltas.push(`+${peGain} PE`);
    }
    if (repGain > 0) {
      nextRep = clampRep(nextRep + repGain);
      deltas.push(`+${Number(repGain.toFixed(1))} Rep`);
    }
    if (moraleGain > 0) {
      nextMorale = Math.max(0, Math.min(100, nextMorale + moraleGain));
      deltas.push(`+${moraleGain}% Moral`);
    }
    if (boardGain > 0) {
      nextMomentum = Math.max(-4, Math.min(4, nextMomentum + boardGain));
      deltas.push(`+${boardGain} Directiva`);
    }
    if (immGain > 0) {
      nextImmunity += immGain;
      deltas.push(`+${immGain} sem. inmunidad`);
    }
  } else {
    const rawMoraleLoss = active.penalty.morale || 0;
    const moraleLoss = hasDiplomat && rawMoraleLoss < 0 ? Math.min(0, rawMoraleLoss + 2) : rawMoraleLoss;
    const rawBoardLoss = active.penalty.boardMomentum || 0;
    const boardLoss = hasDiplomat && rawBoardLoss < 0 ? Math.min(0, rawBoardLoss + 1) : rawBoardLoss;

    if (moraleLoss < 0) {
      nextMorale = Math.max(0, Math.min(100, nextMorale + moraleLoss));
      deltas.push(`${moraleLoss}% Moral`);
    }
    if (boardLoss < 0) {
      nextMomentum = Math.max(-4, Math.min(4, nextMomentum + boardLoss));
      deltas.push(`${boardLoss} Directiva`);
    }
  }

  const resolved: ActiveCareerPromise = {
    ...active,
    currentValue,
    matchesPlayed,
    status: outcome,
    resolvedWeek: currentWeek,
    resolvedDeltas: deltas
  };

  const prevHistory = Array.isArray(career.promiseHistory) ? career.promiseHistory : [];

  return {
    ...career,
    pe: nextPe,
    seasonPeEarned: nextSeasonPe,
    reputation: nextRep,
    morale: nextMorale,
    boardMoraleMomentum: nextMomentum,
    medicalImmunityWeeks: nextImmunity,
    activePromise: null,
    lastResolvedPromise: resolved,
    promiseHistory: [resolved, ...prevHistory].slice(0, 10),
    promisesCompleted: (Number(career.promisesCompleted) || 0) + (outcome === 'completed' ? 1 : 0),
    promisesFailed: (Number(career.promisesFailed) || 0) + (outcome === 'failed' ? 1 : 0)
  };
}
