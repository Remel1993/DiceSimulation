import { clampRep, normalizeCareerStats } from './career';
import { FATIGUE_DEFAULT } from './careerFatigue';
import { MORALE_DEFAULT } from './careerMorale';
import { formatDilemmaDeltaBadges, type DilemmaEffects } from './careerDilemmas';

export type BoardEventKind =
  | 'midseason_praise'
  | 'midseason_warning'
  | 'board_challenge'
  | 'early_renewal'
  | 'challenge_passed'
  | 'challenge_failed';

export interface BoardEventOption {
  id: 'A' | 'B';
  label: string;
  hint: string;
  effects: DilemmaEffects;
  outcomeText: string;
  startsChallenge?: {
    targetPoints: number;
    matchesTotal: number;
    rewardPe: number;
    rewardRep: number;
    failBoardDelta: number;
    failMoraleDelta: number;
  };
  extendsContractYears?: number;
}

export interface ActiveBoardChallenge {
  id: string;
  targetPoints: number;
  matchesTotal: number;
  matchesLeft: number;
  pointsEarned: number;
  results: Array<'W' | 'D' | 'L'>;
  matchLabels?: string[];
  lastMatchCount: number;
  baselineHeadKeys?: string[];
  baselineLogLength?: number;
  rewardPe: number;
  rewardRep: number;
  failBoardDelta: number;
  failMoraleDelta: number;
}

export interface ActiveBoardEvent {
  id: string;
  kind: BoardEventKind;
  badge: string;
  title: string;
  subtitle: string;
  prompt: string;
  week: number;
  season: number;
  teamName: string;
  isNationalCareer?: boolean;
  boardConfidenceScore: number;
  isResolution?: boolean;
  challengeMeta?: {
    targetPoints: number;
    matchesTotal: number;
    pointsEarned: number;
    matchesLeft: number;
    results: Array<'W' | 'D' | 'L'>;
    matchLabels?: string[];
  };
  optionA?: BoardEventOption;
  optionB?: BoardEventOption;
  resolvedChoice?: 'A' | 'B' | null;
  resolvedText?: string | null;
  resolvedDeltas?: string[];
}

export const BOARD_EVENT_FIRST_ELIGIBLE_WEEK = 14;
export const BOARD_EVENT_COOLDOWN_WEEKS = 13;
export const BOARD_EVENT_MAX_PER_SEASON = 2;

function estimateBoardScoreFromCareer(career: any): number {
  let score = 68;
  const momentum = typeof career?.boardMoraleMomentum === 'number' ? career.boardMoraleMomentum : 0;
  score += momentum * 4;
  if (typeof career?.morale === 'number') {
    if (career.morale >= 80) score += 5;
    else if (career.morale < 30) score -= 8;
  }
  const log = Array.isArray(career?.seasonLog) ? career.seasonLog : [];
  const recent = log.slice(0, 5);
  const wins = recent.filter((m: any) => m?.result === 'W').length;
  const losses = recent.filter((m: any) => m?.result === 'L').length;
  score += wins * 4 - losses * 6;
  if (career?.activeUltimatum) score -= 24;
  if ((career?.badStreak || 0) >= 2) score -= 12;
  return Math.max(5, Math.min(99, Math.round(score)));
}

function isOfficialMatchLogEntry(entry: any): boolean {
  if (!entry || typeof entry !== 'object') return false;
  if (entry.rival === 'UEFA' && !entry.homeName && !entry.awayName) return false;
  return entry.result === 'W' || entry.result === 'D' || entry.result === 'L';
}

function getSeasonLogEntryKey(entry: any): string {
  if (!entry || typeof entry !== 'object') return '';
  const compTag = entry.isChampions
    ? 'cl'
    : entry.isEuropaLeague || entry.isUel
    ? 'uel'
    : entry.isConferenceLeague || entry.isUecl
    ? 'uecl'
    : entry.isNationalCup || entry.isNc
    ? `nc:${entry.ncCompId || ''}`
    : entry.isWorldCup
    ? 'wc'
    : 'lg';
  return [
    compTag,
    String(entry.matchday ?? ''),
    String(entry.phase ?? ''),
    String(entry.rival ?? ''),
    String(entry.homeName ?? ''),
    String(entry.awayName ?? ''),
    String(entry.isHome ?? ''),
    String(entry.gf ?? ''),
    String(entry.ga ?? ''),
    String(entry.result ?? ''),
    String(entry.pe ?? ''),
    String(entry.rep ?? '')
  ].join('|');
}

function buildSeasonLogBaseline(seasonLog: any): { headKeys: string[]; officialCount: number } {
  const official = Array.isArray(seasonLog) ? seasonLog.filter(isOfficialMatchLogEntry) : [];
  return {
    headKeys: official.slice(0, 6).map(getSeasonLogEntryKey),
    officialCount: official.length
  };
}

function matchesPrefix(keys: string[], startIndex: number, prefix: string[]): boolean {
  if (startIndex < 0 || startIndex > keys.length) return false;
  const available = keys.length - startIndex;
  const compareLen = Math.min(prefix.length, available);
  if (compareLen === 0) return false;
  for (let i = 0; i < compareLen; i += 1) {
    if (keys[startIndex + i] !== prefix[i]) return false;
  }
  return true;
}

function extractNewChallengeMatches(
  seasonLog: any,
  activeChallenge: ActiveBoardChallenge,
  deltaMatches: number
): any[] {
  if (deltaMatches <= 0) return [];
  const rawLog = Array.isArray(seasonLog) ? seasonLog : [];
  const official = rawLog.filter(isOfficialMatchLogEntry);
  if (official.length === 0) return [];

  const baselineKeys = Array.isArray(activeChallenge.baselineHeadKeys)
    ? activeChallenge.baselineHeadKeys
    : [];
  if (baselineKeys.length === 0) {
    return official.slice(0, Math.min(deltaMatches, official.length));
  }

  const officialKeys = official.map(getSeasonLogEntryKey);
  const rawLen = rawLog.length;
  const baselineLen = typeof activeChallenge.baselineLogLength === 'number'
    ? activeChallenge.baselineLogLength
    : baselineKeys.length;
  const isTruncatedLog = rawLen >= 60;

  if (!isTruncatedLog && official.length === baselineLen && matchesPrefix(officialKeys, 0, baselineKeys)) {
    return [];
  }

  const candidateShifts: number[] = [];
  if (deltaMatches >= 1 && deltaMatches <= official.length) {
    candidateShifts.push(deltaMatches);
  }
  if (!isTruncatedLog) {
    const lengthShift = official.length - baselineLen;
    if (lengthShift >= 1 && lengthShift <= official.length && !candidateShifts.includes(lengthShift)) {
      candidateShifts.push(lengthShift);
    }
  }
  const maxScan = Math.min(official.length, Math.max(deltaMatches, 6));
  for (let s = 1; s <= maxScan; s += 1) {
    if (!candidateShifts.includes(s)) candidateShifts.push(s);
  }

  for (const shift of candidateShifts) {
    if (matchesPrefix(officialKeys, shift, baselineKeys)) {
      return official.slice(0, Math.min(shift, deltaMatches));
    }
  }

  if (matchesPrefix(officialKeys, 0, baselineKeys)) {
    return [];
  }

  return official.slice(0, Math.min(deltaMatches, official.length));
}

function formatChallengeMatchLabel(entry: any): string {
  if (!entry || typeof entry !== 'object') return '';
  const rival = typeof entry.rival === 'string' ? entry.rival.trim() : '';
  const hasScore = typeof entry.gf === 'number' && typeof entry.ga === 'number';
  const scorePart = hasScore ? `${entry.gf}-${entry.ga}` : '';
  if (rival && scorePart) return `${scorePart} ${rival}`;
  if (rival) return rival;
  return scorePart;
}

function getCareerMatchCount(career: any): number {
  const rawStats = career?.stats;
  if (rawStats && typeof rawStats === 'object') {
    const hasAnyNumericStat = ['matches', 'played', 'p', 'wins', 'w', 'draws', 'd', 'losses', 'l']
      .some((k) => typeof rawStats[k] === 'number' && Number.isFinite(rawStats[k]));
    if (hasAnyNumericStat) {
      return normalizeCareerStats(rawStats).matches;
    }
  }
  return Array.isArray(career?.seasonLog)
    ? career.seasonLog.filter(isOfficialMatchLogEntry).length
    : 0;
}

function buildBoardEventTemplate(params: {
  kind: Exclude<BoardEventKind, 'challenge_passed' | 'challenge_failed'>;
  week: number;
  season: number;
  teamName: string;
  isNationalCareer: boolean;
  boardConfidenceScore: number;
}): ActiveBoardEvent {
  const { kind, week, season, teamName, isNationalCareer, boardConfidenceScore } = params;
  const orgLabel = isNationalCareer ? 'Federación' : 'Directiva';

  if (kind === 'early_renewal') {
    return {
      id: `board-renewal-${season}-${week}`,
      kind,
      badge: 'Despacho · Renovación',
      title: 'Propuesta de renovación anticipada',
      subtitle: `${teamName} quiere blindar tu proyecto`,
      prompt: `Estás en tu último año de contrato con ${teamName} y la cúpula valora tu trabajo (${boardConfidenceScore}% de respaldo). Te citan al palco para ofrecerte ampliar el proyecto dos temporadas más antes de llegar al verano.`,
      week,
      season,
      teamName,
      isNationalCareer,
      boardConfidenceScore,
      optionA: {
        id: 'A',
        label: 'Firmar ampliación de 2 temporadas',
        hint: '+2 años contrato · +6% moral · +1.0 rep · +2 directiva',
        effects: { moraleDelta: 6, repDelta: 1.0, boardMomentumDelta: 2 },
        extendsContractYears: 2,
        outcomeText: 'Estampas la firma en el despacho: tranquilidad total en el vestuario y respaldo pleno del palco.'
      },
      optionB: {
        id: 'B',
        label: 'Esperar al cierre de temporada',
        hint: '-1 directiva · +0.5 rep · Mantienes libertad en verano',
        effects: { boardMomentumDelta: -1, repDelta: 0.5 },
        outcomeText: 'Agradeces la oferta pero prefieres evaluar opciones en junio. La junta toma nota con frialdad.'
      }
    };
  }

  if (kind === 'midseason_praise') {
    return {
      id: `board-midseason-praise-${season}-${week}`,
      kind,
      badge: `${orgLabel} · Balance de curso`,
      title: 'El palco aplaude tu gestión',
      subtitle: `Respaldo sólido en ${teamName}`,
      prompt: `La cúpula de ${teamName} revisó la marcha del proyecto a mitad de camino (${boardConfidenceScore}% de confianza) y está encantada con tu dirección. Te abren la puerta para elegir el premio de mitad de curso.`,
      week,
      season,
      teamName,
      isNationalCareer,
      boardConfidenceScore,
      optionA: {
        id: 'A',
        label: 'Pedir presupuesto deportivo extra',
        hint: '+4 PE · +1.0 rep · -1 directiva',
        effects: { peDelta: 4, repDelta: 1.0, boardMomentumDelta: -1 },
        outcomeText: 'Arrancas un impulso fuerte de evolución para la plantilla, aunque el palco sube el listón de exigencia.'
      },
      optionB: {
        id: 'B',
        label: 'Reforzar sintonía con club y vestuario',
        hint: '+8% moral · +2 PE · +1 directiva',
        effects: { moraleDelta: 8, peDelta: 2, boardMomentumDelta: 1 },
        outcomeText: 'El vestuario recibe el guiño institucional con ilusión y la junta celebra la unidad del proyecto.'
      }
    };
  }

  if (kind === 'midseason_warning') {
    return {
      id: `board-midseason-warning-${season}-${week}`,
      kind,
      badge: `${orgLabel} · Toque preventivo`,
      title: 'Reunión de control en el palco',
      subtitle: `La cúpula pide un paso adelante en ${teamName}`,
      prompt: `La confianza en los despachos bajó al ${boardConfidenceScore}%. Sin llegar a un ultimátum formal, ${isNationalCareer ? 'la federación' : 'la directiva'} quiere escuchar qué rumbo vas a tomar para enderezar la campaña.`,
      week,
      season,
      teamName,
      isNationalCareer,
      boardConfidenceScore,
      optionA: {
        id: 'A',
        label: 'Prometer reacción inmediata en el campo',
        hint: '+1 directiva · +4% moral · +8% fatiga',
        effects: { boardMomentumDelta: 1, moraleDelta: 4, fatigueDelta: 8 },
        outcomeText: 'Calmas al palco con un compromiso firme y subes la intensidad semanal del plantel.'
      },
      optionB: {
        id: 'B',
        label: 'Pedir paciencia y proteger al vestuario',
        hint: '-1 directiva · +6% moral · -8% fatiga',
        effects: { boardMomentumDelta: -1, moraleDelta: 6, fatigueDelta: -8 },
        outcomeText: 'Aíslas al grupo de la presión ejecutiva para recuperar piernas y cabeza, asumiendo desgaste arriba.'
      }
    };
  }

  // board_challenge
  return {
    id: `board-challenge-${season}-${week}`,
    kind: 'board_challenge',
    badge: `${orgLabel} · Reto del palco`,
    title: 'La directiva lanza un desafío corto',
    subtitle: 'Meta: 4 puntos en los próximos 2 partidos',
    prompt: `Antes del tramo que viene para ${teamName}, ${isNationalCareer ? 'la federación' : 'la presidencia'} te propone un reto público: sumar al menos 4 puntos en los próximos 2 partidos oficiales para demostrar ambición.`,
    week,
    season,
    teamName,
    isNationalCareer,
    boardConfidenceScore,
    challengeMeta: {
      targetPoints: 4,
      matchesTotal: 2,
      pointsEarned: 0,
      matchesLeft: 2,
      results: []
    },
    optionA: {
      id: 'A',
      label: 'Aceptar el reto (4 pts en 2 partidos)',
      hint: 'Al aceptar: +4% moral · +1 dir · Cumplido: +5 PE · +1.5 rep · +6% moral · +2 dir · Fallo: -2 dir · -6% moral',
      effects: { moraleDelta: 4, boardMomentumDelta: 1 },
      startsChallenge: {
        targetPoints: 4,
        matchesTotal: 2,
        rewardPe: 5,
        rewardRep: 1.5,
        failBoardDelta: -2,
        failMoraleDelta: -6
      },
      outcomeText: 'Aceptas el desafío cara a cara: el vestuario siente el pulso competitivo (+4% Moral, +1 Directiva).'
    },
    optionB: {
      id: 'B',
      label: 'Rechazar apuestas y proteger al grupo',
      hint: '-1 directiva · +5% moral · -5% fatiga',
      effects: { boardMomentumDelta: -1, moraleDelta: 5, fatigueDelta: -5 },
      outcomeText: 'Evitas atar al plantel a metas de corto plazo; la junta frunce el ceño, pero el grupo respira.'
    }
  };
}

export function evaluateCareerBoardEventStep(params: {
  career: any;
  currentWeek: number;
  teamName: string;
  isNationalCareer?: boolean;
  hasBlockingModal?: boolean;
  seasonNumber?: number;
  rng?: () => number;
}): any {
  const {
    career,
    currentWeek,
    teamName,
    isNationalCareer = false,
    hasBlockingModal = false,
    seasonNumber,
    rng = Math.random
  } = params;

  if (!career?.active || career?.fired) return career;

  let workingCareer = career;
  const season =
    typeof seasonNumber === 'number' && seasonNumber >= 1
      ? seasonNumber
      : (typeof career?.season === 'number' ? career.season : 1);
  const resolvedTeamName = teamName || career?.teamName || (isNationalCareer ? 'Tu Selección' : 'Tu Club');
  const boardScore = estimateBoardScoreFromCareer(career);

  // 1) Evaluar progreso de un Reto del Palco activo únicamente con partidos oficiales posteriores a aceptarlo
  const activeChallenge: ActiveBoardChallenge | null = workingCareer?.activeBoardChallenge || null;
  const matchCount = getCareerMatchCount(workingCareer);
  if (activeChallenge && activeChallenge.matchesLeft > 0 && matchCount > activeChallenge.lastMatchCount) {
    const deltaMatches = matchCount - activeChallenge.lastMatchCount;
    const newMatches = extractNewChallengeMatches(workingCareer?.seasonLog, activeChallenge, deltaMatches)
      .slice(0, activeChallenge.matchesLeft);

    if (newMatches.length === 0) {
      const syncedBaseline = buildSeasonLogBaseline(workingCareer?.seasonLog);
      workingCareer = {
        ...workingCareer,
        activeBoardChallenge: {
          ...activeChallenge,
          lastMatchCount: matchCount,
          baselineHeadKeys: syncedBaseline.headKeys,
          baselineLogLength: syncedBaseline.officialCount
        }
      };
    } else {
      let nextPts = activeChallenge.pointsEarned || 0;
      let nextLeft = activeChallenge.matchesLeft;
      const nextResults: Array<'W' | 'D' | 'L'> = [...(activeChallenge.results || [])];
      const nextLabels: string[] = [...(activeChallenge.matchLabels || [])];
      let resolvedState: 'passed' | 'failed' | null = null;

      for (const entry of newMatches) {
        const resRaw = entry?.result;
        const res: 'W' | 'D' | 'L' = resRaw === 'W' || resRaw === 'D' || resRaw === 'L' ? resRaw : 'L';
        const ptsGained = res === 'W' ? 3 : res === 'D' ? 1 : 0;
        nextPts += ptsGained;
        nextLeft = Math.max(0, nextLeft - 1);
        nextResults.push(res);
        nextLabels.push(formatChallengeMatchLabel(entry));

        if (nextPts >= activeChallenge.targetPoints) {
          resolvedState = 'passed';
          break;
        }
        if (nextLeft <= 0) {
          resolvedState = 'failed';
          break;
        }
      }

      if (resolvedState === 'passed') {
        const prevPe = typeof workingCareer?.pe === 'number' ? workingCareer.pe : 0;
        const nextPe = Math.max(0, prevPe + activeChallenge.rewardPe);
        const prevRep = typeof workingCareer?.reputation === 'number' ? workingCareer.reputation : 10;
        const nextRep = clampRep(prevRep + activeChallenge.rewardRep);
        const prevMorale = typeof workingCareer?.morale === 'number' ? workingCareer.morale : MORALE_DEFAULT;
        const nextMorale = Math.max(0, Math.min(100, prevMorale + 6));
        const prevMom = typeof workingCareer?.boardMoraleMomentum === 'number' ? workingCareer.boardMoraleMomentum : 0;
        const nextMom = Math.max(-4, Math.min(4, prevMom + 2));
        const appliedMomDelta = nextMom - prevMom;

        const fx: DilemmaEffects = {
          peDelta: activeChallenge.rewardPe,
          repDelta: activeChallenge.rewardRep,
          moraleDelta: 6,
          boardMomentumDelta: 2
        };

        const passedEvent: ActiveBoardEvent = {
          id: `board-challenge-pass-${season}-${currentWeek}`,
          kind: 'challenge_passed',
          badge: isNationalCareer ? 'Federación · Reto cumplido' : 'Directiva · Reto cumplido',
          title: '¡Reto del palco superado!',
          subtitle: `${nextPts}/${activeChallenge.targetPoints} puntos conseguidos`,
          prompt: `Cumpliste con la palabra empeñada ante la cúpula de ${resolvedTeamName}. La junta libera el premio prometido para seguir impulsando el proyecto.`,
          week: currentWeek,
          season,
          teamName: resolvedTeamName,
          isNationalCareer,
          boardConfidenceScore: Math.max(5, Math.min(99, boardScore + appliedMomDelta)),
          isResolution: true,
          challengeMeta: {
            targetPoints: activeChallenge.targetPoints,
            matchesTotal: activeChallenge.matchesTotal,
            pointsEarned: nextPts,
            matchesLeft: nextLeft,
            results: nextResults,
            matchLabels: nextLabels
          },
          resolvedDeltas: formatDilemmaDeltaBadges(fx, { boardMomentumDelta: appliedMomDelta }),
          resolvedText: 'El despacho respalda tu ambición y el plantel sale reforzado tras responder en el campo.'
        };

        workingCareer = {
          ...workingCareer,
          pe: nextPe,
          seasonPeEarned: (workingCareer?.seasonPeEarned || 0) + activeChallenge.rewardPe,
          reputation: nextRep,
          morale: nextMorale,
          boardMoraleMomentum: nextMom,
          activeBoardChallenge: null,
          pendingBoardEvent: workingCareer?.pendingBoardEvent || passedEvent
        };
        return workingCareer;
      }

      if (resolvedState === 'failed') {
        const prevMorale = typeof workingCareer?.morale === 'number' ? workingCareer.morale : MORALE_DEFAULT;
        const nextMorale = Math.max(0, Math.min(100, prevMorale + activeChallenge.failMoraleDelta));
        const prevMom = typeof workingCareer?.boardMoraleMomentum === 'number' ? workingCareer.boardMoraleMomentum : 0;
        const nextMom = Math.max(-4, Math.min(4, prevMom + activeChallenge.failBoardDelta));
        const appliedMomDelta = nextMom - prevMom;

        const fx: DilemmaEffects = {
          moraleDelta: activeChallenge.failMoraleDelta,
          boardMomentumDelta: activeChallenge.failBoardDelta
        };

        const failedEvent: ActiveBoardEvent = {
          id: `board-challenge-fail-${season}-${currentWeek}`,
          kind: 'challenge_failed',
          badge: isNationalCareer ? 'Federación · Reto fallido' : 'Directiva · Reto fallido',
          title: 'El palco pasa factura tras el reto',
          subtitle: `${nextPts}/${activeChallenge.targetPoints} puntos logrados`,
          prompt: `No alcanzaste la meta pactada con la cúpula de ${resolvedTeamName}. Aunque sigues al frente del banquillo, la relación con los despachos se enfría.`,
          week: currentWeek,
          season,
          teamName: resolvedTeamName,
          isNationalCareer,
          boardConfidenceScore: Math.max(5, Math.min(99, boardScore + appliedMomDelta)),
          isResolution: true,
          challengeMeta: {
            targetPoints: activeChallenge.targetPoints,
            matchesTotal: activeChallenge.matchesTotal,
            pointsEarned: nextPts,
            matchesLeft: 0,
            results: nextResults,
            matchLabels: nextLabels
          },
          resolvedDeltas: formatDilemmaDeltaBadges(fx, { boardMomentumDelta: appliedMomDelta }),
          resolvedText: 'Toca reconstruir crédito en las próximas jornadas para recuperar la confianza arriba.'
        };

        workingCareer = {
          ...workingCareer,
          morale: nextMorale,
          boardMoraleMomentum: nextMom,
          activeBoardChallenge: null,
          pendingBoardEvent: workingCareer?.pendingBoardEvent || failedEvent
        };
        return workingCareer;
      }

      const nextBaseline = buildSeasonLogBaseline(workingCareer?.seasonLog);
      workingCareer = {
        ...workingCareer,
        activeBoardChallenge: {
          ...activeChallenge,
          pointsEarned: nextPts,
          matchesLeft: nextLeft,
          results: nextResults,
          matchLabels: nextLabels,
          lastMatchCount: matchCount,
          baselineHeadKeys: nextBaseline.headKeys,
          baselineLogLength: nextBaseline.officialCount
        }
      };
    }
  }

  // 2) Evaluar si corresponde lanzar un nuevo modal espontáneo de la directiva
  if (
    workingCareer?.pendingBoardEvent ||
    workingCareer?.activeDilemma ||
    workingCareer?.pendingDismissalModal ||
    workingCareer?.pendingUltimatumModal ||
    workingCareer?.pendingAppResolutionModal ||
    workingCareer?.pendingWcPlayoff ||
    hasBlockingModal
  ) {
    return workingCareer;
  }

  const prevCheckedWeek = typeof workingCareer?.lastBoardEventCheckedWeek === 'number'
    ? workingCareer.lastBoardEventCheckedWeek
    : 0;
  const prevNextWeek = typeof workingCareer?.nextBoardEventWeek === 'number'
    ? workingCareer.nextBoardEventWeek
    : BOARD_EVENT_FIRST_ELIGIBLE_WEEK;
  const eventsThisSeason = typeof workingCareer?.boardEventsThisSeason === 'number'
    ? workingCareer.boardEventsThisSeason
    : 0;
  const seasonMatches = Array.isArray(workingCareer?.seasonLog)
    ? workingCareer.seasonLog.filter(isOfficialMatchLogEntry).length
    : 0;

  if (
    seasonMatches < 4 ||
    eventsThisSeason >= BOARD_EVENT_MAX_PER_SEASON ||
    currentWeek <= prevCheckedWeek ||
    currentWeek < prevNextWeek ||
    currentWeek >= 39
  ) {
    return {
      ...workingCareer,
      lastBoardEventCheckedWeek: Math.max(prevCheckedWeek, currentWeek)
    };
  }

  const overdueWeeks = currentWeek - prevNextWeek;
  const triggerChance = overdueWeeks >= 4 ? 0.75 : overdueWeeks >= 2 ? 0.45 : 0.25;
  if (rng() > triggerChance) {
    return {
      ...workingCareer,
      lastBoardEventCheckedWeek: currentWeek
    };
  }

  const usedKinds = new Set<string>(Array.isArray(workingCareer?.boardEventTypesUsed) ? workingCareer.boardEventTypesUsed : []);
  const seasonsLeft = Math.max(0, (workingCareer?.contractStart || season) + (workingCareer?.contractSeasons || 3) - season);

  let chosenKind: Exclude<BoardEventKind, 'challenge_passed' | 'challenge_failed'> | null = null;

  if (
    !isNationalCareer &&
    seasonsLeft <= 1 &&
    currentWeek >= 14 &&
    currentWeek <= 36 &&
    boardScore >= 74 &&
    !workingCareer?.activeUltimatum &&
    (workingCareer?.earlyRenewalRespondedSeason || 0) < season &&
    !usedKinds.has('early_renewal')
  ) {
    chosenKind = 'early_renewal';
  } else if (
    currentWeek >= 18 &&
    currentWeek <= 27 &&
    boardScore >= 78 &&
    !workingCareer?.activeUltimatum &&
    !usedKinds.has('midseason_praise') &&
    !usedKinds.has('midseason_warning')
  ) {
    chosenKind = 'midseason_praise';
  } else if (
    currentWeek >= 18 &&
    currentWeek <= 27 &&
    boardScore >= 44 &&
    boardScore <= 62 &&
    !workingCareer?.activeUltimatum &&
    !usedKinds.has('midseason_warning') &&
    !usedKinds.has('midseason_praise')
  ) {
    chosenKind = 'midseason_warning';
  } else if (
    currentWeek >= 10 &&
    currentWeek <= 33 &&
    !workingCareer?.activeUltimatum &&
    !workingCareer?.activeBoardChallenge &&
    boardScore >= 46 &&
    boardScore <= 86 &&
    !usedKinds.has('board_challenge')
  ) {
    chosenKind = 'board_challenge';
  }

  if (!chosenKind) {
    return {
      ...workingCareer,
      lastBoardEventCheckedWeek: currentWeek
    };
  }

  const eventObj = buildBoardEventTemplate({
    kind: chosenKind,
    week: currentWeek,
    season,
    teamName: resolvedTeamName,
    isNationalCareer,
    boardConfidenceScore: boardScore
  });

  return {
    ...workingCareer,
    pendingBoardEvent: eventObj,
    nextBoardEventWeek: currentWeek + BOARD_EVENT_COOLDOWN_WEEKS,
    lastBoardEventCheckedWeek: currentWeek
  };
}

export function applyCareerBoardEventChoice(career: any, choice: 'A' | 'B'): any {
  const active: ActiveBoardEvent | null = career?.pendingBoardEvent || null;
  if (!active || active.isResolution || active.resolvedChoice) return career;

  const pickedOption = choice === 'A' ? active.optionA : active.optionB;
  if (!pickedOption) return career;

  const fx = pickedOption.effects || {};
  const prevMorale = typeof career?.morale === 'number' ? career.morale : MORALE_DEFAULT;
  const nextMorale = Math.max(0, Math.min(100, prevMorale + (fx.moraleDelta || 0)));

  const prevFatigue = typeof career?.fatigue === 'number' ? career.fatigue : FATIGUE_DEFAULT;
  const nextFatigue = Math.max(0, Math.min(100, prevFatigue + (fx.fatigueDelta || 0)));

  const prevPe = typeof career?.pe === 'number' ? career.pe : 0;
  const nextPe = Math.max(0, prevPe + (fx.peDelta || 0));
  const nextSeasonPeEarned = (career?.seasonPeEarned || 0) + Math.max(0, fx.peDelta || 0);

  const prevRep = typeof career?.reputation === 'number' ? career.reputation : 10;
  const nextRep = fx.repDelta ? clampRep(prevRep + fx.repDelta) : prevRep;

  const prevMom = typeof career?.boardMoraleMomentum === 'number' ? career.boardMoraleMomentum : 0;
  const nextMom = Math.max(-4, Math.min(4, prevMom + (fx.boardMomentumDelta || 0)));

  const nextContractSeasons = pickedOption.extendsContractYears
    ? (career?.contractSeasons || 3) + pickedOption.extendsContractYears
    : career?.contractSeasons;

  const challengeBaseline = pickedOption.startsChallenge
    ? buildSeasonLogBaseline(career?.seasonLog)
    : null;

  const nextChallenge: ActiveBoardChallenge | null = pickedOption.startsChallenge
    ? {
        id: active.id,
        targetPoints: pickedOption.startsChallenge.targetPoints,
        matchesTotal: pickedOption.startsChallenge.matchesTotal,
        matchesLeft: pickedOption.startsChallenge.matchesTotal,
        pointsEarned: 0,
        results: [],
        matchLabels: [],
        lastMatchCount: getCareerMatchCount(career),
        baselineHeadKeys: challengeBaseline?.headKeys || [],
        baselineLogLength: challengeBaseline?.officialCount || 0,
        rewardPe: pickedOption.startsChallenge.rewardPe,
        rewardRep: pickedOption.startsChallenge.rewardRep,
        failBoardDelta: pickedOption.startsChallenge.failBoardDelta,
        failMoraleDelta: pickedOption.startsChallenge.failMoraleDelta
      }
    : (career?.activeBoardChallenge ?? null);

  const usedKinds = Array.isArray(career?.boardEventTypesUsed) ? career.boardEventTypesUsed : [];
  const nextUsedKinds = usedKinds.includes(active.kind) ? usedKinds : [...usedKinds, active.kind];

  const resolvedDeltas = formatDilemmaDeltaBadges(
    fx,
    fx.boardMomentumDelta ? { boardMomentumDelta: nextMom - prevMom } : undefined
  );
  if (pickedOption.extendsContractYears) {
    resolvedDeltas.unshift(`+${pickedOption.extendsContractYears} años contrato`);
  }
  if (pickedOption.startsChallenge) {
    resolvedDeltas.push(`Reto activo: ${pickedOption.startsChallenge.targetPoints} pts / ${pickedOption.startsChallenge.matchesTotal} partidos`);
  }

  return {
    ...career,
    morale: nextMorale,
    fatigue: nextFatigue,
    pe: nextPe,
    seasonPeEarned: nextSeasonPeEarned,
    reputation: nextRep,
    boardMoraleMomentum: nextMom,
    ...(typeof nextContractSeasons === 'number' ? { contractSeasons: nextContractSeasons } : {}),
    ...(active.kind === 'early_renewal' ? { earlyRenewalRespondedSeason: active.season } : {}),
    activeBoardChallenge: nextChallenge,
    boardEventsThisSeason: (career?.boardEventsThisSeason || 0) + 1,
    boardEventTypesUsed: nextUsedKinds,
    lastMoraleEvent: fx.moraleDelta
      ? {
          delta: nextMorale - prevMorale,
          reason: `Directiva (${pickedOption.label})`,
          source: 'board_event'
        }
      : career.lastMoraleEvent,
    lastFatigueEvent: fx.fatigueDelta
      ? {
          delta: nextFatigue - prevFatigue,
          reason: `Directiva (${pickedOption.label})`,
          scoreAfter: nextFatigue
        }
      : career.lastFatigueEvent,
    pendingBoardEvent: {
      ...active,
      resolvedChoice: choice,
      resolvedText: pickedOption.outcomeText,
      resolvedDeltas
    }
  };
}

export function dismissCareerBoardEvent(career: any, currentWeek: number, wasSkipped: boolean = false): any {
  const active: ActiveBoardEvent | null = career?.pendingBoardEvent || null;
  if (!active) return career;

  if (!wasSkipped || active.isResolution || active.resolvedChoice) {
    return {
      ...career,
      pendingBoardEvent: null
    };
  }

  const usedKinds = Array.isArray(career?.boardEventTypesUsed) ? career.boardEventTypesUsed : [];
  const nextUsedKinds = usedKinds.includes(active.kind) ? usedKinds : [...usedKinds, active.kind];
  const prevNextWeek = typeof career?.nextBoardEventWeek === 'number'
    ? career.nextBoardEventWeek
    : BOARD_EVENT_FIRST_ELIGIBLE_WEEK;

  return {
    ...career,
    ...(active.kind === 'early_renewal' ? { earlyRenewalRespondedSeason: active.season } : {}),
    boardEventsThisSeason: (career?.boardEventsThisSeason || 0) + 1,
    boardEventTypesUsed: nextUsedKinds,
    pendingBoardEvent: null,
    nextBoardEventWeek: Math.max(prevNextWeek, currentWeek + 5)
  };
}
