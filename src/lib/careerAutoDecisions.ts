import {
  applyCareerDilemmaChoice,
  type ActiveCareerDilemma,
  type DilemmaEffects,
  type DilemmaOption
} from './careerDilemmas';
import {
  applyCareerBoardEventChoice,
  dismissCareerBoardEvent,
  type ActiveBoardEvent,
  type BoardEventOption
} from './careerBoardEvents';
import {
  getAvailablePromiseTemplates,
  startCareerPromise,
  type PromiseKind
} from './careerPromises';
import {
  getEquippedTraitIds,
  getMaxEquippedTraits,
  getUnlockedTraitIds,
  toggleManagerTrait,
  type ManagerTraitId
} from './careerTraits';
import { FATIGUE_DEFAULT } from './careerFatigue';
import { MORALE_DEFAULT } from './careerMorale';

export interface AiDecisionLogEntry {
  kind: 'dilemma' | 'board_event' | 'promise' | 'trait';
  week: number;
  title: string;
  choiceLabel: string;
  deltas?: string[];
}

function getRecentFormMetrics(career: any) {
  const log = Array.isArray(career?.seasonLog) ? career.seasonLog : [];
  const official = log.filter(
    (m: any) =>
      m &&
      typeof m === 'object' &&
      !(m.rival === 'UEFA' && !m.homeName && !m.awayName) &&
      (m.result === 'W' || m.result === 'D' || m.result === 'L')
  );
  const recent = official.slice(0, 5);
  const n = recent.length;
  if (n === 0) {
    return {
      count: 0,
      winRate: 0.45,
      unbeatenRate: 0.65,
      avgGf: 1.4,
      cleanSheetRate: 0.25,
      ppg: 1.5
    };
  }
  let wins = 0;
  let draws = 0;
  let gf = 0;
  let cleanSheets = 0;
  for (const m of recent) {
    if (m.result === 'W') wins += 1;
    else if (m.result === 'D') draws += 1;
    gf += Math.max(0, Number(m.gf) || 0);
    if (typeof m.ga === 'number' && m.ga === 0) cleanSheets += 1;
  }
  return {
    count: n,
    winRate: wins / n,
    unbeatenRate: (wins + draws) / n,
    avgGf: gf / n,
    cleanSheetRate: cleanSheets / n,
    ppg: (wins * 3 + draws) / n
  };
}

/**
 * Evalúa numéricamente el valor esperado de un conjunto de efectos según el estado actual
 * del club (fatiga, moral, ultimátum/directiva, PE, reputación e inmunidad médica).
 */
export function scoreDecisionEffects(
  effects: DilemmaEffects | undefined | null,
  career: any
): number {
  const fx = effects || {};
  const morale = typeof career?.morale === 'number' ? career.morale : MORALE_DEFAULT;
  const fatigue = typeof career?.fatigue === 'number' ? career.fatigue : FATIGUE_DEFAULT;
  const pe = typeof career?.pe === 'number' ? career.pe : 0;
  const rep = typeof career?.reputation === 'number' ? career.reputation : 10;
  const momentum = typeof career?.boardMoraleMomentum === 'number' ? career.boardMoraleMomentum : 0;
  const immunity = typeof career?.medicalImmunityWeeks === 'number' ? career.medicalImmunityWeeks : 0;
  const hasUltimatum = Boolean(career?.activeUltimatum);

  let score = 0;

  // 1. Moral (efectivo dentro de [0, 100])
  if (fx.moraleDelta) {
    const nextMorale = Math.max(0, Math.min(100, morale + fx.moraleDelta));
    const effectiveDelta = nextMorale - morale;
    const moraleWeight =
      morale <= 35 ? 1.9 : morale <= 54 ? 1.25 : morale <= 79 ? 0.8 : 0.4;
    score += effectiveDelta * moraleWeight;
    if (nextMorale <= 25 && fx.moraleDelta < 0) {
      score -= 10;
    }
  }

  // 2. Fatiga (bajar fatiga es positivo; subir fatiga cerca de zona extrema se penaliza fuerte)
  if (fx.fatigueDelta) {
    const nextFatigue = Math.max(0, Math.min(100, fatigue + fx.fatigueDelta));
    const effectiveDelta = nextFatigue - fatigue;
    const fatigueWeight =
      fatigue >= 70 ? 2.5 : fatigue >= 50 ? 1.45 : fatigue >= 30 ? 0.75 : 0.35;
    score -= effectiveDelta * fatigueWeight;
    if (nextFatigue >= 80 && fx.fatigueDelta > 0 && immunity <= 0) {
      score -= 22;
    } else if (nextFatigue >= 70 && fx.fatigueDelta > 0 && immunity <= 0) {
      score -= 10;
    }
  }

  // 3. PE (progresión directa de plantilla)
  if (fx.peDelta) {
    const nextPe = Math.max(0, pe + fx.peDelta);
    const effectiveDelta = nextPe - pe;
    const peWeight = pe < 5 ? 4.2 : 3.5;
    score += effectiveDelta * peWeight;
  }

  // 4. Reputación
  if (fx.repDelta) {
    const repWeight = rep < 25 ? 5.0 : 3.8;
    score += fx.repDelta * repWeight;
  }

  // 5. Apoyo de la directiva (prioridad máxima si hay ultimátum o momento negativo)
  if (fx.boardMomentumDelta) {
    const nextMom = Math.max(-4, Math.min(4, momentum + fx.boardMomentumDelta));
    const effectiveDelta = nextMom - momentum;
    const boardWeight =
      hasUltimatum ? 11.0 : momentum <= -1 ? 8.5 : momentum <= 1 ? 4.8 : 2.6;
    score += effectiveDelta * boardWeight;
  }

  // 6. Inmunidad médica / prevención de lesiones
  if (fx.medicalImmunityWeeks && fx.medicalImmunityWeeks > 0) {
    const immWeight = fatigue >= 60 && immunity === 0 ? 8.5 : fatigue >= 45 ? 5.5 : 3.2;
    score += fx.medicalImmunityWeeks * immWeight;
  }

  return score;
}

export function pickBestDilemmaChoice(
  dilemma: ActiveCareerDilemma,
  career: any
): 'A' | 'B' {
  const scoreOpt = (opt: DilemmaOption) => scoreDecisionEffects(opt?.effects, career);
  const scoreA = scoreOpt(dilemma.optionA);
  const scoreB = scoreOpt(dilemma.optionB);
  return scoreA >= scoreB ? 'A' : 'B';
}

export function pickBestBoardEventChoice(
  event: ActiveBoardEvent,
  career: any,
  seasonNumber?: number
): 'A' | 'B' {
  const form = getRecentFormMetrics(career);
  const fatigue = typeof career?.fatigue === 'number' ? career.fatigue : FATIGUE_DEFAULT;
  const morale = typeof career?.morale === 'number' ? career.morale : MORALE_DEFAULT;
  const hasUltimatum = Boolean(career?.activeUltimatum);

  const scoreBoardOpt = (opt?: BoardEventOption): number => {
    if (!opt) return -Infinity;
    let total = scoreDecisionEffects(opt.effects, career);

    if (opt.extendsContractYears && opt.extendsContractYears > 0) {
      const season =
        typeof seasonNumber === 'number' && seasonNumber >= 1
          ? seasonNumber
          : (typeof career?.season === 'number' ? career.season : 1);
      const start = typeof career?.contractStart === 'number' ? career.contractStart : season;
      const totalSeasons = typeof career?.contractSeasons === 'number' ? career.contractSeasons : 3;
      const left = Math.max(0, start + totalSeasons - season);
      const contractValue = left <= 1 || hasUltimatum ? 15 : 8;
      total += opt.extendsContractYears * contractValue;
    }

    if (opt.startsChallenge) {
      const ch = opt.startsChallenge;
      const requiredPpg = ch.targetPoints / Math.max(1, ch.matchesTotal);
      let passProb = 0.5;
      if (form.count >= 2) {
        passProb = Math.max(0.15, Math.min(0.85, 0.5 + (form.ppg - requiredPpg) * 0.25));
      }
      if (fatigue >= 70) passProb -= 0.15;
      if (morale >= 75) passProb += 0.08;
      if (morale <= 35) passProb -= 0.12;
      passProb = Math.max(0.1, Math.min(0.9, passProb));

      const rewardVal = scoreDecisionEffects(
        { peDelta: ch.rewardPe, repDelta: ch.rewardRep, boardMomentumDelta: 2 },
        career
      );
      const failVal = scoreDecisionEffects(
        { boardMomentumDelta: ch.failBoardDelta, moraleDelta: ch.failMoraleDelta },
        career
      );
      total += passProb * rewardVal + (1 - passProb) * failVal;
    }

    return total;
  };

  return scoreBoardOpt(event.optionA) >= scoreBoardOpt(event.optionB) ? 'A' : 'B';
}

const AI_TRAIT_PRIORITY: ManagerTraitId[] = [
  'tactician',
  'cup_hunter',
  'fitness_guru',
  'motivator',
  'iron_manager',
  'board_whisperer'
];

export function pickBestPromiseKind(career: any): PromiseKind | null {
  const templates = getAvailablePromiseTemplates(career);
  if (templates.length === 0) return null;

  const form = getRecentFormMetrics(career);
  const fatigue = typeof career?.fatigue === 'number' ? career.fatigue : FATIGUE_DEFAULT;

  let bestKind: PromiseKind | null = null;
  let bestScore = -Infinity;

  for (const tpl of templates) {
    let prob = 0.45;
    switch (tpl.kind) {
      case 'points_sprint':
        prob = Math.max(0.2, Math.min(0.82, 0.35 + (form.ppg - 1.7) * 0.35));
        break;
      case 'unbeaten_run':
        prob = Math.max(0.2, Math.min(0.8, Math.pow(form.unbeatenRate, 2.2)));
        break;
      case 'win_streak_target':
        prob = Math.max(0.15, Math.min(0.8, 0.25 + (form.winRate - 0.5) * 0.7));
        break;
      case 'clean_sheets':
        prob = Math.max(0.2, Math.min(0.82, 0.28 + form.cleanSheetRate * 0.9));
        break;
      case 'goal_fest':
        prob = Math.max(0.2, Math.min(0.85, 0.3 + (form.avgGf - 1.6) * 0.4));
        break;
      case 'world_cup_push':
        prob = Math.max(0.25, Math.min(0.8, 0.35 + (form.winRate - 0.45) * 0.6));
        break;
    }
    if (fatigue >= 65) prob = Math.max(0.15, prob - 0.1);

    const rewardVal = scoreDecisionEffects(
      {
        peDelta: tpl.reward.pe,
        repDelta: tpl.reward.rep,
        moraleDelta: tpl.reward.morale,
        boardMomentumDelta: tpl.reward.boardMomentum,
        medicalImmunityWeeks: tpl.reward.medicalImmunityWeeks
      },
      career
    );
    const penaltyVal = scoreDecisionEffects(
      {
        moraleDelta: tpl.penalty.morale,
        boardMomentumDelta: tpl.penalty.boardMomentum
      },
      career
    );
    const ev = prob * rewardVal + (1 - prob) * penaltyVal;
    if (ev > bestScore) {
      bestScore = ev;
      bestKind = tpl.kind;
    }
  }

  // Solo aceptar promesa si el valor esperado es positivo (evita arriesgar en crisis severa)
  return bestScore > 2 ? bestKind : null;
}

/**
 * Resuelve automáticamente las decisiones de DT (dilemas, eventos de directiva,
 * huecos vacíos de rasgos y promesas cortas con EV positivo) cuando el usuario
 * simula desde la interfaz general (fuera de la vista Modo Carrera).
 */
export function autoResolveGeneralSimDecisions(
  career: any,
  currentWeek: number,
  seasonNumber?: number
): any {
  if (!career?.active || career?.fired) return career;

  let next = career;
  const decisionsMade: AiDecisionLogEntry[] = [];

  // 1. Llenar huecos vacíos de rasgos DT desbloqueados sin sobrescribir elecciones previas del jugador
  const maxTraits = getMaxEquippedTraits(next);
  let equipped = getEquippedTraitIds(next);
  if (equipped.length < maxTraits) {
    const unlocked = new Set(getUnlockedTraitIds(next));
    for (const candidate of AI_TRAIT_PRIORITY) {
      if (equipped.length >= maxTraits) break;
      if (unlocked.has(candidate) && !equipped.includes(candidate)) {
        next = toggleManagerTrait(next, candidate);
        equipped = getEquippedTraitIds(next);
        decisionsMade.push({
          kind: 'trait',
          week: currentWeek,
          title: 'Rasgo DT',
          choiceLabel: candidate
        });
      }
    }
  }

  // 2. Resolver Dilema DT activo eligiendo la opción con mayor puntuación contextual
  if (next.activeDilemma) {
    const active: ActiveCareerDilemma = next.activeDilemma;
    if (!active.resolvedChoice && active.optionA && active.optionB) {
      const bestChoice = pickBestDilemmaChoice(active, next);
      const pickedLabel = bestChoice === 'A' ? active.optionA.label : active.optionB.label;
      next = applyCareerDilemmaChoice(next, bestChoice);
      decisionsMade.push({
        kind: 'dilemma',
        week: currentWeek,
        title: active.title,
        choiceLabel: pickedLabel,
        deltas: next.activeDilemma?.resolvedDeltas || []
      });
    }
    next = { ...next, activeDilemma: null };
  }

  // 3. Resolver Evento de Directiva pendiente eligiendo la mejor opción (o cerrando resoluciones)
  if (next.pendingBoardEvent) {
    const ev: ActiveBoardEvent = next.pendingBoardEvent;
    if (ev.isResolution || ev.resolvedChoice) {
      next = dismissCareerBoardEvent(next, currentWeek, false);
    } else if (ev.optionA && ev.optionB) {
      const bestChoice = pickBestBoardEventChoice(ev, next, seasonNumber);
      const pickedLabel = bestChoice === 'A' ? ev.optionA.label : ev.optionB.label;
      next = applyCareerBoardEventChoice(next, bestChoice);
      decisionsMade.push({
        kind: 'board_event',
        week: currentWeek,
        title: ev.title,
        choiceLabel: pickedLabel,
        deltas: next.pendingBoardEvent?.resolvedDeltas || []
      });
      next = { ...next, pendingBoardEvent: null };
    } else {
      next = dismissCareerBoardEvent(next, currentWeek, false);
    }
  }

  // 4. Tomar una promesa corta rentable si no hay una activa y queda margen en la temporada
  if (!next.activePromise && !next.activeUltimatum && currentWeek >= 3 && currentWeek <= 36) {
    const bestPromise = pickBestPromiseKind(next);
    if (bestPromise) {
      next = startCareerPromise(next, bestPromise, currentWeek, seasonNumber);
      if (next.activePromise) {
        decisionsMade.push({
          kind: 'promise',
          week: currentWeek,
          title: 'Promesa asumida',
          choiceLabel: next.activePromise.title
        });
      }
    }
  }

  if (decisionsMade.length === 0) {
    return next;
  }

  const prevLog: AiDecisionLogEntry[] = Array.isArray(next.aiDecisionLog)
    ? next.aiDecisionLog
    : [];

  return {
    ...next,
    aiDecisionLog: [...decisionsMade, ...prevLog].slice(0, 12),
    lastAiDecision: decisionsMade[0]
  };
}
