import {
  CHAMPIONS_MATCH_WEEKS,
  CONFERENCE_LEAGUE_MATCH_WEEKS,
  EUROPA_LEAGUE_MATCH_WEEKS,
  getCompetitionWeekStatus,
  getExpectedCupMatchdayForWeek,
  getLatestExpectedCupMatchdayUpToWeek,
  getLeagueMatchdayForWeek,
  isChampionsMatchWeek,
  isConferenceLeagueMatchWeek,
  isEuropaLeagueMatchWeek,
  isNationalCupMatchWeek,
  isWorldCupMatchWeek,
  isWorldCupSeason,
  getNextWorldCupSeason
} from './seasonCalendar';
import { getNationalCupMatchWeeks, resolveNationalCupMatchForTeam } from './nationalCups';

export const isCupTournamentFinished = (comp: any): boolean => {
  if (!comp || !Array.isArray(comp.teams) || comp.teams.length === 0) return false;
  if (comp.phase === 'Terminado' || comp.showWinner === true) return true;
  const finalRaw = comp.bracket?.Final;
  const finalMatch = Array.isArray(finalRaw) ? finalRaw[0] : finalRaw;
  if (!finalMatch) return false;
  const hasScore =
    finalMatch.sh !== null &&
    finalMatch.sh !== undefined &&
    finalMatch.sa !== null &&
    finalMatch.sa !== undefined;
  if (!hasScore) return false;
  if (finalMatch.sh !== finalMatch.sa) return true;
  return (
    finalMatch.penH !== null &&
    finalMatch.penH !== undefined &&
    finalMatch.penA !== null &&
    finalMatch.penA !== undefined &&
    finalMatch.penH !== finalMatch.penA
  );
};

export const isWorldCupActive = (c2Comp: any): boolean => {
  if (!c2Comp || c2Comp.inactiveForSeason) return false;
  return Boolean(Array.isArray(c2Comp.teams) && c2Comp.teams.length > 0 && !isCupTournamentFinished(c2Comp));
};

export const isWorldCupCareerEnded = ({
  careerCompId,
  wcComp,
  wcInfo
}: {
  careerCompId?: string | null;
  wcComp?: any;
  wcInfo?: {
    alive?: boolean;
    eliminated?: boolean;
    champion?: boolean;
    awaitingFinal?: boolean;
    notQualified?: boolean;
  } | null;
}): boolean => {
  if (careerCompId !== 'C2') return false;
  if (isCupTournamentFinished(wcComp)) return true;
  if (!wcInfo || wcInfo.notQualified) return false;
  if (wcInfo.champion) return true;
  return Boolean(wcInfo.eliminated && !wcInfo.alive && !wcInfo.awaitingFinal);
};

export const isGlobalSeasonComplete = ({
  currentWeek,
  comps,
  allLeaguesFinished,
  careerWorldCupEliminated = false,
  gameMode = 'technical'
}: {
  currentWeek: number;
  comps: Record<string, any>;
  allLeaguesFinished: boolean;
  careerWorldCupEliminated?: boolean;
  gameMode?: 'technical' | 'worldcup' | 'custom';
}): boolean => {
  if (gameMode === 'worldcup' && careerWorldCupEliminated) return true;
  const wk = Number(currentWeek) || 1;
  if (!allLeaguesFinished) return false;
  if (!isCupTournamentFinished(comps?.C1)) return false;
  if (!isCupTournamentFinished(comps?.C3)) return false;
  if (comps?.C4?.teams?.length > 0 && !isCupTournamentFinished(comps?.C4)) return false;
  if (isWorldCupActive(comps?.C2)) return false;
  if (comps && typeof comps === 'object') {
    for (const [id, c] of Object.entries(comps)) {
      if ((id.startsWith('NC') || c?.isNationalCup) && !isCupTournamentFinished(c)) {
        return false;
      }
    }
  }
  return wk >= 42;
};

export const isCupDateActiveForWeek = ({
  compId,
  currentWeek,
  comp,
  allComps,
  seasonNumber
}: {
  compId: string;
  currentWeek: number;
  comp?: any;
  allComps?: Record<string, any>;
  seasonNumber?: number;
}): boolean => {
  const wk = Math.max(1, Number(currentWeek) || 1);
  if (compId === 'C2') {
    const c2 = comp ?? allComps?.C2;
    if (c2?.inactiveForSeason || (seasonNumber != null && !isWorldCupSeason(seasonNumber))) return false;
    if (isCupTournamentFinished(c2)) return false;
    const latestExp = getLatestExpectedCupMatchdayUpToWeek('C2', wk);
    const md = c2?.matchday || 0;
    return (latestExp > 0 && md < latestExp) || (isWorldCupMatchWeek(wk) && md < latestExp);
  }

  const targetComp = comp ?? allComps?.[compId];
  if (isCupTournamentFinished(targetComp)) return false;

  if (compId.startsWith('NC') || targetComp?.isNationalCup) {
    const latestExp = getLatestExpectedCupMatchdayUpToWeek(compId, wk);
    const md = targetComp?.matchday || 0;
    return (latestExp > 0 && md < latestExp) || (isNationalCupMatchWeek(wk, compId) && md < latestExp);
  }

  if (compId === 'C1') {
    const latestExp = getLatestExpectedCupMatchdayUpToWeek('C1', wk);
    const md = targetComp?.matchday || 0;
    return (latestExp > 0 && md < latestExp) || (isChampionsMatchWeek(wk) && md < latestExp);
  }

  if (compId === 'C4') {
    const latestExp = getLatestExpectedCupMatchdayUpToWeek('C4', wk);
    const md = targetComp?.matchday || 0;
    return (latestExp > 0 && md < latestExp) || (isConferenceLeagueMatchWeek(wk) && md < latestExp);
  }

  // C3 (UEFA Europa League)
  const isUelSwiss = Boolean(
    targetComp?.customFormat === 'swiss' ||
    targetComp?.format === 'swiss' ||
    targetComp?.phase === 'swiss' ||
    Array.isArray(targetComp?.swissSchedule)
  );
  if (!isUelSwiss) {
    const c1 = allComps?.C1;
    const isClGroupsDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
    const uelPhase = targetComp?.phase || 'Dieciseisavos';
    if (uelPhase !== 'Dieciseisavos' && !isClGroupsDone) return false;
  }
  const latestExp = getLatestExpectedCupMatchdayUpToWeek('C3', wk);
  const md = targetComp?.matchday || 0;
  return (latestExp > 0 && md < latestExp) || (isEuropaLeagueMatchWeek(wk) && md < latestExp);
};

export const shouldContinueCupAutoSim = ({
  cupAutoSim,
  activeComp,
  compView,
  currentWeek,
  allComps,
  seasonNumber,
  ignoreCalendarSchedule
}: {
  cupAutoSim: boolean;
  activeComp?: any;
  compView?: string;
  currentWeek: number;
  allComps?: Record<string, any>;
  seasonNumber?: number;
  ignoreCalendarSchedule?: boolean;
}): { shouldRun: boolean; shouldStop: boolean } => {
  if (!cupAutoSim) return { shouldRun: false, shouldStop: false };
  if (!activeComp || activeComp.type === 'league') return { shouldRun: false, shouldStop: true };
  if (isCupTournamentFinished(activeComp)) return { shouldRun: false, shouldStop: true };
  if (compView !== 'main') return { shouldRun: false, shouldStop: false };
  const weekStatus = getCompetitionWeekStatus(
    activeComp,
    Math.max(1, Number(currentWeek) || 1),
    false,
    allComps,
    { seasonNumber, ignoreCalendarSchedule }
  );
  if (!weekStatus.canPlayOrSimulate) {
    return { shouldRun: false, shouldStop: true };
  }
  return { shouldRun: true, shouldStop: false };
};

export const canAutoOpenCareerEndSeasonModals = ({
  careerActive,
  careerDivisionFinished,
  allLeaguesFinished,
  currentWeek,
  hasPendingUserEuropeanMatches,
  comps,
  reviewDone,
  contractSigned,
  careerReviewOpen = false,
  careerWorldCupEliminated = false,
  gameMode = 'technical'
}: {
  careerActive: boolean;
  careerDivisionFinished: boolean;
  allLeaguesFinished: boolean;
  currentWeek: number;
  hasPendingUserEuropeanMatches: boolean;
  comps: Record<string, any>;
  reviewDone: boolean;
  contractSigned: boolean;
  careerReviewOpen?: boolean;
  careerWorldCupEliminated?: boolean;
  gameMode?: 'technical' | 'worldcup' | 'custom';
}): boolean => {
  if (!careerActive || !careerDivisionFinished) return false;
  if (reviewDone || contractSigned || careerReviewOpen) return false;
  if (hasPendingUserEuropeanMatches) return false;
  if (careerWorldCupEliminated) return true;
  return isGlobalSeasonComplete({
    currentWeek,
    comps,
    allLeaguesFinished,
    careerWorldCupEliminated,
    gameMode
  });
};

export interface PostRemainingLeaguesPlan {
  /** If defined, remaining leagues & cups only advance up to targetLeagueMatchdayForStop (before stopWeek) so user plays stopWeek's European/Cup match */
  stopWeek: number | null;
  targetLeagueMatchday: number;
  targetCupWeekCeiling: number;
  nextCurrentWeek: number;
  targetWeek: number;
  nextGlobalMatchday: number;
}

export const computePostRemainingLeaguesPlan = ({
  currentWeek,
  comps,
  careerActive = false,
  careerPlaysCl = false,
  careerPlaysUel = false,
  careerPlaysUecl = false,
  careerPlaysWc = false,
  careerPlaysNc = false,
  careerNcId = null,
  maxWeeks = 42
}: {
  currentWeek: number;
  comps: Record<string, any>;
  careerActive?: boolean;
  careerPlaysCl?: boolean;
  careerPlaysUel?: boolean;
  careerPlaysUecl?: boolean;
  careerPlaysWc?: boolean;
  careerPlaysNc?: boolean;
  careerNcId?: string | null;
  maxWeeks?: number;
}): PostRemainingLeaguesPlan => {
  const curWk = Math.max(1, Number(currentWeek) || 1);
  const c1 = comps?.C1;
  const c2 = comps?.C2;
  const c3 = comps?.C3;
  const c4 = comps?.C4;
  const c1Finished = isCupTournamentFinished(c1);
  const c2Finished = isCupTournamentFinished(c2);
  const c3Finished = isCupTournamentFinished(c3);
  const c4Finished = isCupTournamentFinished(c4);

  let earliestUserEuroWeek: number | null = null;
  if (careerActive) {
    if (careerPlaysCl && !c1Finished) {
      const c1Md = c1?.matchday || 0;
      const w = CHAMPIONS_MATCH_WEEKS.find(
        (wk) => wk >= curWk && wk <= 40 && c1Md < getLatestExpectedCupMatchdayUpToWeek('C1', wk)
      );
      if (w !== undefined) {
        earliestUserEuroWeek = earliestUserEuroWeek === null ? w : Math.min(earliestUserEuroWeek, w);
      }
    }
    if (careerPlaysUel && !c3Finished) {
      const c3Md = c3?.matchday || 0;
      const w = EUROPA_LEAGUE_MATCH_WEEKS.find(
        (wk) => wk >= curWk && wk <= 40 && c3Md < getLatestExpectedCupMatchdayUpToWeek('C3', wk)
      );
      if (w !== undefined) {
        earliestUserEuroWeek = earliestUserEuroWeek === null ? w : Math.min(earliestUserEuroWeek, w);
      }
    }
    if (careerPlaysUecl && !c4Finished) {
      const c4Md = c4?.matchday || 0;
      const w = CONFERENCE_LEAGUE_MATCH_WEEKS.find(
        (wk) => wk >= curWk && wk <= 40 && c4Md < getLatestExpectedCupMatchdayUpToWeek('C4', wk)
      );
      if (w !== undefined) {
        earliestUserEuroWeek = earliestUserEuroWeek === null ? w : Math.min(earliestUserEuroWeek, w);
      }
    }
    if (careerPlaysWc && !c2Finished) {
      const c2Md = c2?.matchday || 0;
      const w = [5, 13, 21, 29, 35].find(
        (wk) => wk >= curWk && wk <= 40 && c2Md < getLatestExpectedCupMatchdayUpToWeek('C2', wk)
      );
      if (w !== undefined) {
        earliestUserEuroWeek = earliestUserEuroWeek === null ? w : Math.min(earliestUserEuroWeek, w);
      }
    }
    if (careerPlaysNc && careerNcId) {
      const nc = comps?.[careerNcId];
      if (nc && !isCupTournamentFinished(nc)) {
        const ncMd = nc?.matchday || 0;
        const ncWeeks = getNationalCupMatchWeeks(careerNcId);
        const w = ncWeeks.find(
          (wk) => wk >= curWk && wk <= 40 && ncMd < getLatestExpectedCupMatchdayUpToWeek(careerNcId, wk)
        );
        if (w !== undefined) {
          earliestUserEuroWeek = earliestUserEuroWeek === null ? w : Math.min(earliestUserEuroWeek, w);
        }
      }
    }
  } else if (comps && typeof comps === 'object') {
    for (const [id, nc] of Object.entries(comps)) {
      if ((id.startsWith('NC') || nc?.isNationalCup) && !isCupTournamentFinished(nc)) {
        const ncMd = nc?.matchday || 0;
        const ncWeeks = getNationalCupMatchWeeks(id);
        const w = ncWeeks.find(
          (wk) => wk >= curWk && wk <= 40 && ncMd < getLatestExpectedCupMatchdayUpToWeek(id, wk)
        );
        if (w !== undefined) {
          earliestUserEuroWeek = earliestUserEuroWeek === null ? w : Math.min(earliestUserEuroWeek, w);
        }
      }
    }
  }

  if (earliestUserEuroWeek !== null) {
    const clampedStopWeek = Math.min(maxWeeks, Math.max(curWk, earliestUserEuroWeek));
    const leagueMdAtStop = getLeagueMatchdayForWeek(clampedStopWeek) ?? 38;
    const preStopLeagueMd = Math.max(0, leagueMdAtStop - 1);
    return {
      stopWeek: earliestUserEuroWeek,
      targetLeagueMatchday: preStopLeagueMd,
      targetCupWeekCeiling: Math.max(1, clampedStopWeek - 1),
      nextCurrentWeek: clampedStopWeek,
      targetWeek: clampedStopWeek,
      nextGlobalMatchday: leagueMdAtStop
    };
  }

  // No unplayed career European/Cup fixture inside Weeks [curWk..40]:
  const wcHasW41 = isWorldCupActive(c2) && (c2?.matchday || 0) < 6;
  const wcHasPending = isWorldCupActive(c2) && !c2Finished;

  if (curWk === 41) {
    const userBlocksW41 = careerActive && ((careerPlaysCl && !c1Finished) || (careerPlaysWc && wcHasW41));
    if (userBlocksW41) {
      return {
        stopWeek: 41,
        targetLeagueMatchday: 38,
        targetCupWeekCeiling: 40,
        nextCurrentWeek: 41,
        targetWeek: 41,
        nextGlobalMatchday: 38
      };
    }
    return {
      stopWeek: null,
      targetLeagueMatchday: 38,
      targetCupWeekCeiling: 41,
      nextCurrentWeek: Math.min(maxWeeks, 42),
      targetWeek: Math.min(maxWeeks, 42),
      nextGlobalMatchday: 38
    };
  }

  if (curWk >= 42) {
    const userBlocksW42 = careerActive && careerPlaysWc && wcHasPending;
    if (userBlocksW42) {
      return {
        stopWeek: 42,
        targetLeagueMatchday: 38,
        targetCupWeekCeiling: 41,
        nextCurrentWeek: 42,
        targetWeek: 42,
        nextGlobalMatchday: 38
      };
    }
    const postClosureWeek = Math.max(maxWeeks + 1, 43);
    return {
      stopWeek: null,
      targetLeagueMatchday: 38,
      targetCupWeekCeiling: 42,
      nextCurrentWeek: postClosureWeek,
      targetWeek: postClosureWeek,
      nextGlobalMatchday: 38
    };
  }

  // Finish all domestic leagues (Week 40 = J38) and resolve cups up to Week 40 (including Week 38 NC Final & Week 39 UEL Final if not user-played),
  // landing on Week 41 for UCL Final / WC Semis (or Week 42 if both are already concluded/past Semis).
  const nextWeekAfterLeagues = Math.min(maxWeeks, (c1Finished && !wcHasW41) ? Math.max(curWk, 42) : Math.max(curWk, 41));
  return {
    stopWeek: null,
    targetLeagueMatchday: 38,
    targetCupWeekCeiling: Math.min(maxWeeks, 40),
    nextCurrentWeek: nextWeekAfterLeagues,
    targetWeek: nextWeekAfterLeagues,
    nextGlobalMatchday: 38
  };
};

export const computeNextWeekAfterCupRound = ({
  cupId,
  currentWeek,
  nextCupMatchday
}: {
  cupId: string;
  currentWeek: number;
  nextCupMatchday: number;
}): { nextWeek: number; nextGlobalMatchday: number | null; shouldAdvanceWeek: boolean } => {
  const curWk = Math.max(1, Number(currentWeek) || 1);
  const latestExp = getLatestExpectedCupMatchdayUpToWeek(cupId, curWk);
  const shouldAdvanceWeek = nextCupMatchday >= latestExp;
  const nextWeek = shouldAdvanceWeek ? Math.min(43, curWk + 1) : curWk;
  const expLeagueNow = getLeagueMatchdayForWeek(curWk);
  const nextGlobalMatchday =
    getLeagueMatchdayForWeek(nextWeek) ||
    (shouldAdvanceWeek && expLeagueNow ? Math.min(38, expLeagueNow + 1) : null);

  return {
    nextWeek,
    nextGlobalMatchday,
    shouldAdvanceWeek
  };
};

export const formatCupPhaseLabel = (phase?: string | null, isSwiss?: boolean): string => {
  if (!phase) return 'Por Definir';
  if (phase === 'groups') return 'Fase de Grupos';
  if (phase === 'swiss') return 'Fase de Liga';
  if (phase === 'Dieciseisavos') return isSwiss ? 'Play-offs (1/16)' : 'Dieciseisavos (1/16)';
  if (phase === 'TercerPuesto') return '3º Puesto';
  if (phase === 'Final') return 'Gran Final';
  if (phase === 'Terminado') return 'Finalizado';
  return phase;
};

export const getHubCupBadgeMeta = ({
  compId,
  comp,
  isDateActive,
  nextWeek,
  finishedOverride = false,
  seasonNumber
}: {
  compId: 'C1' | 'C3' | 'C4' | 'C2';
  comp?: any;
  isDateActive?: boolean;
  nextWeek?: number | null;
  finishedOverride?: boolean;
  seasonNumber?: number;
}): { label: string; isFinished: boolean } => {
  const isFinished = Boolean(
    finishedOverride ||
    comp?.phase === 'Terminado' ||
    comp?.showWinner === true ||
    isCupTournamentFinished(comp)
  );
  if (isFinished) {
    return { label: 'Info', isFinished: true };
  }

  if (compId === 'C2') {
    if (comp?.inactiveForSeason || (seasonNumber != null && !isWorldCupSeason(seasonNumber))) {
      const nextWc = comp?.nextWorldCupSeason || getNextWorldCupSeason(seasonNumber);
      return { label: `T.${nextWc}`, isFinished: false };
    }
    if (!Array.isArray(comp?.teams) || comp.teams.length === 0) {
      return { label: '32 Sel.', isFinished: false };
    }
    if (isDateActive === false && nextWeek) {
      return { label: `S.${nextWeek}`, isFinished: false };
    }
    const phase = comp?.phase;
    const label =
      phase === 'groups'
        ? 'Grupos'
        : phase === 'TercerPuesto'
          ? '3º Puesto'
          : (phase || '32 Sel.');
    return { label, isFinished: false };
  }

  if (isDateActive) {
    const phase = comp?.phase;
    const isSwiss = Boolean(
      comp?.customFormat === 'swiss' ||
      comp?.format === 'swiss' ||
      phase === 'swiss' ||
      Array.isArray(comp?.swissSchedule)
    );
    if (compId === 'C1' || compId === 'C4') {
      return {
        label: phase === 'swiss' ? 'Liga' : phase === 'Dieciseisavos' ? 'Play-offs' : phase === 'groups' ? 'Grupos' : (phase || 'Jugar'),
        isFinished: false
      };
    }
    return {
      label: phase === 'swiss' ? 'Liga' : phase === 'Dieciseisavos' ? (isSwiss ? 'Play-offs' : '1/16') : (phase || 'Jugar'),
      isFinished: false
    };
  }

  if (nextWeek) {
    return { label: `S.${nextWeek}`, isFinished: false };
  }

  return {
    label: comp?.phase === 'Final' ? 'Final' : 'Pend.',
    isFinished: false
  };
};

export interface PostCareerWcWeekAdvancePlan {
  shouldAutoResolveFinal: boolean;
  userStillBehindInWc: boolean;
  shouldAdvanceWeek: boolean;
}

export const resolvePostCareerWcMatchWeekAdvance = ({
  prePhase,
  postC2Comp,
  userTeamId,
  currentWeek
}: {
  prePhase: string;
  postC2Comp: any;
  userTeamId: string | number | null | undefined;
  currentWeek: number;
}): PostCareerWcWeekAdvancePlan => {
  const curWk = Math.max(1, Number(currentWeek) || 1);
  const expWcMd = getLatestExpectedCupMatchdayUpToWeek('C2', curWk);

  const finalMatches = (
    Array.isArray(postC2Comp?.bracket?.Final)
      ? postC2Comp.bracket.Final
      : [postC2Comp?.bracket?.Final]
  ).filter(Boolean);
  const isUserInFinal = Boolean(
    userTeamId !== null &&
    userTeamId !== undefined &&
    finalMatches.some((m: any) => m && (m.hId === userTeamId || m.aId === userTeamId))
  );

  const shouldAutoResolveFinal = Boolean(
    prePhase === 'TercerPuesto' &&
    postC2Comp &&
    postC2Comp.phase === 'Final' &&
    !isCupTournamentFinished(postC2Comp) &&
    !isUserInFinal
  );

  const postMd = Number(postC2Comp?.matchday || 0);
  const effectiveAfterMd = shouldAutoResolveFinal ? Math.max(postMd + 1, 8) : postMd;

  const userStillBehindInWc =
    !shouldAutoResolveFinal &&
    prePhase !== 'Final' &&
    prePhase !== 'Terminado' &&
    effectiveAfterMd < expWcMd;

  return {
    shouldAutoResolveFinal,
    userStillBehindInWc,
    shouldAdvanceWeek: !userStillBehindInWc
  };
};

export const resolveStandaloneWorldCupResetPlan = ({
  c2Comp,
  currentSeason
}: {
  c2Comp: any;
  currentSeason?: number;
}): { nextEdition: number; isCompleted: boolean } => {
  const baseSeason = Math.max(1, Number(currentSeason) || 1, Number(c2Comp?.season) || 1);
  const isCompleted = Boolean(
    c2Comp && (
      isCupTournamentFinished(c2Comp) ||
      (Array.isArray(c2Comp.championsHistory) && c2Comp.championsHistory.some((r: any) => Number(r?.season) === baseSeason))
    )
  );
  return {
    nextEdition: isCompleted ? baseSeason + 1 : baseSeason,
    isCompleted
  };
};

export interface DivisionAdvanceResult {
  updatedTeams: any[];
  nextMatchday: number;
  newHistory: any[];
  isFinished: boolean;
}

export const syncOtherLeagueDivisions = ({
  comp,
  compId,
  userDiv,
  targetMatchday,
  advanceDivision
}: {
  comp: any;
  compId: string;
  userDiv: 1 | 2 | 3;
  targetMatchday: number;
  advanceDivision: (
    teams: any[],
    currentMd: number,
    history: any[],
    compId: string,
    div: 1 | 2 | 3,
    targetMd: number
  ) => DivisionAdvanceResult;
}) => {
  if (!comp || comp.type !== 'league') return comp;
  let upd = { ...comp };
  ([1, 2, 3] as const)
    .filter((d) => d !== userDiv)
    .forEach((otherDiv) => {
      const tK = otherDiv === 3 ? 'teams3' : otherDiv === 2 ? 'teams2' : 'teams';
      const mK = otherDiv === 3 ? 'matchday3' : otherDiv === 2 ? 'matchday2' : 'matchday';
      const hK = otherDiv === 3 ? 'history3' : otherDiv === 2 ? 'history2' : 'history';
      const wK = otherDiv === 3 ? 'showWinner3' : otherDiv === 2 ? 'showWinner2' : 'showWinner';
      const divTeams = upd[tK];
      if (!Array.isArray(divTeams) || divTeams.length < 2) return;
      const res = advanceDivision(divTeams, upd[mK] || 0, upd[hK] || [], compId, otherDiv, targetMatchday);
      upd = {
        ...upd,
        [tK]: res.updatedTeams,
        [mK]: res.nextMatchday,
        [hK]: res.newHistory,
        [wK]: res.isFinished ? true : upd[wK]
      };
    });
  return upd;
};

export type CareerMainViewMode =
  | 'fired'
  | 'preseason'
  | 'pending_match'
  | 'season_over'
  | 'waiting_post_league'
  | 'idle_week';

export const resolveCareerMainViewMode = ({
  fired,
  isPreseasonWeek,
  totalPendingMatchesThisWeek,
  isGlobalSeasonOver,
  divisionFinished,
  detachedFromCurrentClub = false
}: {
  fired: boolean;
  isPreseasonWeek: boolean;
  totalPendingMatchesThisWeek: number;
  isGlobalSeasonOver: boolean;
  divisionFinished: boolean;
  detachedFromCurrentClub?: boolean;
}): CareerMainViewMode => {
  if (fired) return 'fired';
  if (detachedFromCurrentClub) {
    return isGlobalSeasonOver ? 'season_over' : 'waiting_post_league';
  }
  if (isPreseasonWeek) return 'preseason';
  if (totalPendingMatchesThisWeek > 0) return 'pending_match';
  if (isGlobalSeasonOver) return 'season_over';
  if (divisionFinished) return 'waiting_post_league';
  return 'idle_week';
};

export const isDetachedFromCurrentClub = (career: any): boolean => {
  if (!career) return false;
  return Boolean(career.fired || career.pendingNextSeasonContract?.wasFiredBeforeSigning);
};

export type ContractTakeoverMode = 'immediate' | 'next_season';

export type ContractTakeoverReasonCode =
  | 'preseason'
  | 'wc_fallback'
  | 'midseason_window'
  | 'midseason_rescue'
  | 'end_of_season'
  | 'late_season'
  | 'target_finished'
  | 'wc_next_cycle';

export interface ContractTakeoverTimingResult {
  mode: ContractTakeoverMode;
  startSeason: number;
  isCountryOffer: boolean;
  targetDivisionFinished: boolean;
  targetRemainingRounds: number;
  reasonCode: ContractTakeoverReasonCode;
  badgeLabel: string;
}

export const resolveContractTakeoverTiming = ({
  offer,
  targetComp,
  currentSeason,
  currentWeek,
  careerFired = false,
  allLeaguesFinished = false,
  hasActiveCareerReview = false,
  gameMode = 'technical'
}: {
  offer: any;
  targetComp?: any;
  currentSeason: number;
  currentWeek: number;
  careerFired?: boolean;
  allLeaguesFinished?: boolean;
  hasActiveCareerReview?: boolean;
  gameMode?: 'technical' | 'worldcup' | 'custom';
}): ContractTakeoverTimingResult => {
  const season = Math.max(1, Number(currentSeason) || 1);
  const wk = Math.max(1, Number(currentWeek) || 1);
  const isCountryOffer = offer?.compId === 'C2';
  const isExplicitEndOfSeason = Boolean(
    offer?.isEndOfSeason || hasActiveCareerReview || allLeaguesFinished || wk >= 40
  );

  if (isCountryOffer) {
    const currentSeasonHasWc = gameMode === 'worldcup' || isWorldCupSeason(season);
    const nextSeasonHasWc = gameMode === 'worldcup' || isWorldCupSeason(season + 1);
    const wcFinished = isCupTournamentFinished(targetComp);
    const wcStarted = Boolean(
      (targetComp?.matchday || 0) > 0 || (targetComp?.phase && targetComp.phase !== 'groups')
    );

    if (
      currentSeasonHasWc &&
      !targetComp?.inactiveForSeason &&
      !wcFinished &&
      !wcStarted &&
      !isExplicitEndOfSeason &&
      wk <= 4
    ) {
      const reasonCode: ContractTakeoverReasonCode = offer?.isWorldCupFallback ? 'wc_fallback' : 'preseason';
      return {
        mode: 'immediate',
        startSeason: season,
        isCountryOffer: true,
        targetDivisionFinished: false,
        targetRemainingRounds: Math.max(0, 7 - (targetComp?.matchday || 0)),
        reasonCode,
        badgeLabel: `Inicio Inmediato · Mundial Temp. ${season}`
      };
    }

    if (nextSeasonHasWc || isExplicitEndOfSeason || wk >= 5 || wcStarted || wcFinished || !currentSeasonHasWc) {
      return {
        mode: 'next_season',
        startSeason: season + 1,
        isCountryOffer: true,
        targetDivisionFinished: wcFinished,
        targetRemainingRounds: 0,
        reasonCode: 'wc_next_cycle',
        badgeLabel: `Precontrato · Inicio Temp. ${season + 1}`
      };
    }
  }

  const resolvedDiv: 1 | 2 | 3 = offer?.div === 3 ? 3 : offer?.div === 2 ? 2 : 1;
  const targetTeams =
    resolvedDiv === 3 ? targetComp?.teams3 : resolvedDiv === 2 ? targetComp?.teams2 : targetComp?.teams;
  const targetMd =
    (resolvedDiv === 3 ? targetComp?.matchday3 : resolvedDiv === 2 ? targetComp?.matchday2 : targetComp?.matchday) || 0;
  const targetTotalRounds =
    Array.isArray(targetTeams) && targetTeams.length >= 2 ? (targetTeams.length - 1) * 2 : 38;
  const targetRemainingRounds = Math.max(0, targetTotalRounds - targetMd);
  const targetShowWinner = Boolean(
    resolvedDiv === 3 ? targetComp?.showWinner3 : resolvedDiv === 2 ? targetComp?.showWinner2 : targetComp?.showWinner
  );
  const targetDivisionFinished = Boolean(
    targetShowWinner || (targetTotalRounds > 0 && targetMd >= targetTotalRounds)
  );

  if (offer?.isWorldCupFallback && !targetDivisionFinished) {
    return {
      mode: 'immediate',
      startSeason: season,
      isCountryOffer: false,
      targetDivisionFinished,
      targetRemainingRounds,
      reasonCode: 'wc_fallback',
      badgeLabel: `Incorporación Inmediata · Temp. ${season}`
    };
  }

  if (wk <= 2 && !targetDivisionFinished && !isExplicitEndOfSeason) {
    return {
      mode: 'immediate',
      startSeason: season,
      isCountryOffer: false,
      targetDivisionFinished,
      targetRemainingRounds,
      reasonCode: 'preseason',
      badgeLabel: `Inicio Temp. ${season} (Pretemporada)`
    };
  }

  if (
    (careerFired || offer?.isRescue) &&
    !isExplicitEndOfSeason &&
    !targetDivisionFinished &&
    targetRemainingRounds >= 6 &&
    wk <= 34
  ) {
    return {
      mode: 'immediate',
      startSeason: season,
      isCountryOffer: false,
      targetDivisionFinished,
      targetRemainingRounds,
      reasonCode: 'midseason_rescue',
      badgeLabel: `Rescate Inmediato (${targetRemainingRounds} J. restantes)`
    };
  }

  if (!isExplicitEndOfSeason && !targetDivisionFinished && wk <= 29 && targetRemainingRounds >= 8) {
    return {
      mode: 'immediate',
      startSeason: season,
      isCountryOffer: false,
      targetDivisionFinished,
      targetRemainingRounds,
      reasonCode: 'midseason_window',
      badgeLabel: `Incorporación Inmediata (${targetRemainingRounds} J. restantes)`
    };
  }

  const reasonCode: ContractTakeoverReasonCode = isExplicitEndOfSeason
    ? 'end_of_season'
    : targetDivisionFinished
      ? 'target_finished'
      : 'late_season';

  return {
    mode: 'next_season',
    startSeason: season + 1,
    isCountryOffer: false,
    targetDivisionFinished,
    targetRemainingRounds,
    reasonCode,
    badgeLabel: `Precontrato · Inicio Temp. ${season + 1}`
  };
};

export const resolveOfferDivisionStatus = ({
  targetComp,
  resolvedDiv,
  isCountryOffer,
  prevCompId,
  prevDivisionFinished,
  allLeaguesFinished,
  currentWeek,
  hasActiveCareerReview,
  offerIsEndOfSeason
}: {
  targetComp: any;
  resolvedDiv: 1 | 2 | 3;
  isCountryOffer: boolean;
  prevCompId?: string | null;
  prevDivisionFinished?: boolean;
  allLeaguesFinished: boolean;
  currentWeek: number;
  hasActiveCareerReview?: boolean;
  offerIsEndOfSeason?: boolean;
}): {
  targetDivisionFinished: boolean;
  isActiveLeagueClubTransition: boolean;
  effectiveDivisionFinished: boolean;
  effectiveIsEndOfSeasonOffer: boolean;
} => {
  const wk = Math.max(1, Number(currentWeek) || 1);
  if (isCountryOffer) {
    const wcFinished = isCupTournamentFinished(targetComp);
    return {
      targetDivisionFinished: wcFinished,
      isActiveLeagueClubTransition: false,
      effectiveDivisionFinished: Boolean(prevDivisionFinished && wcFinished),
      effectiveIsEndOfSeasonOffer: Boolean(hasActiveCareerReview || offerIsEndOfSeason)
    };
  }

  const targetTeams =
    resolvedDiv === 3 ? targetComp?.teams3 : resolvedDiv === 2 ? targetComp?.teams2 : targetComp?.teams;
  const targetMd =
    (resolvedDiv === 3 ? targetComp?.matchday3 : resolvedDiv === 2 ? targetComp?.matchday2 : targetComp?.matchday) || 0;
  const targetTotalRounds =
    Array.isArray(targetTeams) && targetTeams.length >= 2 ? (targetTeams.length - 1) * 2 : 38;
  const targetFinishedByRounds = targetTotalRounds > 0 && targetMd >= targetTotalRounds;
  const targetShowWinner = Boolean(
    resolvedDiv === 3 ? targetComp?.showWinner3 : resolvedDiv === 2 ? targetComp?.showWinner2 : targetComp?.showWinner
  );
  const targetDivisionFinished = Boolean(targetShowWinner || targetFinishedByRounds);

  // Al pasar de C2 o de una liga de 18 clubes ya terminada (Sem. 36-39) a un club cuya liga de 20 aún tiene jornadas pendientes:
  // no debe heredar el estado de temporada cerrada ni marcar signedForSeason antes de J38/Sem. 40.
  const isActiveLeagueClubTransition = Boolean(
    !allLeaguesFinished &&
    wk < 40 &&
    !targetDivisionFinished &&
    (prevCompId === 'C2' || Boolean(prevDivisionFinished))
  );

  return {
    targetDivisionFinished,
    isActiveLeagueClubTransition,
    effectiveDivisionFinished: isActiveLeagueClubTransition ? false : targetDivisionFinished,
    effectiveIsEndOfSeasonOffer: isActiveLeagueClubTransition ? false : Boolean(hasActiveCareerReview || offerIsEndOfSeason)
  };
};

export const hasPlayableUserMatchInNationalCup = (
  cup: any,
  teamName?: string | null,
  teamId?: string | number | null
): boolean => {
  if (!cup || !Array.isArray(cup.teams) || cup.teams.length === 0 || isCupTournamentFinished(cup)) {
    return false;
  }
  if (!teamName && (teamId === null || teamId === undefined)) return false;
  const numericTeamId = typeof teamId === 'number'
    ? teamId
    : (teamId !== null && teamId !== undefined && teamId !== '' && Number.isFinite(Number(teamId))
        ? Number(teamId)
        : undefined);
  const summary = resolveNationalCupMatchForTeam(cup, teamName || '', numericTeamId);
  return Boolean(
    summary?.alive &&
    !summary?.champion &&
    !summary?.eliminated &&
    !summary?.hasByeThisRound &&
    summary?.roundMatch
  );
};

export const isUserPendingNationalCupInWeek = ({
  ncComp,
  ncId,
  currentWeek,
  careerActive = true,
  detached = false,
  teamName,
  teamId
}: {
  ncComp: any;
  ncId?: string | null;
  currentWeek: number;
  careerActive?: boolean;
  detached?: boolean;
  teamName?: string | null;
  teamId?: string | number | null;
}): boolean => {
  if (!careerActive || detached || !ncId || currentWeek > 42) return false;
  if (!hasPlayableUserMatchInNationalCup(ncComp, teamName, teamId)) return false;
  const expNcMd = getExpectedCupMatchdayForWeek(ncId, currentWeek);
  const latestExpNc = getLatestExpectedCupMatchdayUpToWeek(ncId, currentWeek);
  const md = ncComp?.matchday || 0;
  return (expNcMd !== null && md < expNcMd) || md < latestExpNc;
};

const resolveCupMember = (
  cup: any,
  teamName?: string | null,
  teamId?: string | number | null
): any | null => {
  if (!cup || !Array.isArray(cup.teams) || cup.teams.length === 0) return null;
  const normalizedName = teamName ? String(teamName).trim().toLowerCase() : '';
  return normalizedName
    ? cup.teams.find((t: any) => String(t?.name || '').trim().toLowerCase() === normalizedName) || null
    : (teamId !== null && teamId !== undefined
        ? cup.teams.find((t: any) => String(t?.id) === String(teamId)) || null
        : null);
};

export const getSwissDirectTargetPhase = (cup: any): 'Octavos' | 'Cuartos' => {
  if (cup?.bracket?.swissDirectPhase === 'Cuartos') return 'Cuartos';
  if (cup?.bracket?.swissDirectPhase === 'Octavos') return 'Octavos';
  if (Array.isArray(cup?.bracket?.Octavos) && cup.bracket.Octavos.length > 0) return 'Octavos';
  return 'Cuartos';
};

export const isCupCompSwiss = (cup: any): boolean => Boolean(
  cup && (
    cup.format === 'swiss' ||
    cup.customFormat === 'swiss' ||
    (Array.isArray(cup.swissSchedule) && cup.swissSchedule.length > 0) ||
    Array.isArray(cup.bracket?.swissTopSeedIds) ||
    cup.bracket?.swissDirectPhase === 'Octavos' ||
    cup.bracket?.swissDirectPhase === 'Cuartos'
  )
);

const hasMemberInCupBracketRound = (cup: any, roundKey: string, memberId: any): boolean => {
  if (!cup?.bracket || memberId === null || memberId === undefined) return false;
  const rawMatches = cup.bracket?.[roundKey];
  const matches = Array.isArray(rawMatches) ? rawMatches : [rawMatches].filter(Boolean);
  return matches.some((m: any) =>
    m && (String(m.hId) === String(memberId) || String(m.aId) === String(memberId))
  );
};

export const isUserSwissPlayoffBye = (
  cup: any,
  teamName?: string | null,
  teamId?: string | number | null
): boolean => {
  if (!cup || isCupTournamentFinished(cup) || !isCupCompSwiss(cup)) return false;
  if (cup.phase !== 'Dieciseisavos') return false;
  const member = resolveCupMember(cup, teamName, teamId);
  if (!member) return false;
  if (hasMemberInCupBracketRound(cup, 'Dieciseisavos', member.id)) return false;
  const topSeedIds = Array.isArray(cup.bracket?.swissTopSeedIds) ? cup.bracket.swissTopSeedIds : [];
  if (topSeedIds.some((id: any) => id !== null && id !== undefined && String(id) === String(member.id))) {
    return true;
  }
  const directPhase = getSwissDirectTargetPhase(cup);
  return hasMemberInCupBracketRound(cup, directPhase, member.id);
};

export const isUserAliveInCupComp = (
  cup: any,
  teamName?: string | null,
  teamId?: string | number | null
): boolean => {
  if (!cup || !Array.isArray(cup.teams) || cup.teams.length === 0 || isCupTournamentFinished(cup)) {
    return false;
  }
  const member = resolveCupMember(cup, teamName, teamId);
  if (!member) return false;
  const phase = cup.phase;
  if (!phase || phase === 'Terminado') return false;
  if (phase === 'groups' || phase === 'swiss') return true;
  if (phase === 'Dieciseisavos' && isUserSwissPlayoffBye(cup, teamName, teamId)) {
    return true;
  }
  return hasMemberInCupBracketRound(cup, phase, member.id);
};

export const hasPlayableUserMatchInCupComp = (
  cup: any,
  teamName?: string | null,
  teamId?: string | number | null
): boolean => {
  if (!cup || !Array.isArray(cup.teams) || cup.teams.length === 0 || isCupTournamentFinished(cup)) {
    return false;
  }
  const member = resolveCupMember(cup, teamName, teamId);
  if (!member) return false;
  const phase = cup.phase;
  if (!phase || phase === 'Terminado') return false;
  if (phase === 'groups' || phase === 'swiss') return true;
  if (phase === 'Dieciseisavos' && isUserSwissPlayoffBye(cup, teamName, teamId)) {
    return false;
  }
  return hasMemberInCupBracketRound(cup, phase, member.id);
};

export const syncNationalCupToWeekSafe = <T = any>({
  cup,
  ncId,
  targetMatchday,
  simulateStage,
  userTeamName = null,
  userTeamId = null,
  initialUserMatchOverride = null,
  maxSteps = 10
}: {
  cup: T;
  ncId: string;
  targetMatchday: number;
  simulateStage: (cupState: T, cupId: string, userMatchOverride: any) => T;
  userTeamName?: string | null;
  userTeamId?: string | number | null;
  initialUserMatchOverride?: any;
  maxSteps?: number;
}): { cup: T; changed: boolean; stoppedForUserMatch: boolean } => {
  let current: any = cup;
  let override = initialUserMatchOverride;
  let changed = false;
  let stoppedForUserMatch = false;
  let guard = 0;

  while (
    current &&
    Array.isArray(current.teams) &&
    current.teams.length > 0 &&
    !isCupTournamentFinished(current) &&
    (current.matchday || 0) < targetMatchday &&
    guard++ < maxSteps
  ) {
    if (
      (userTeamName || (userTeamId !== null && userTeamId !== undefined)) &&
      !override &&
      hasPlayableUserMatchInNationalCup(current, userTeamName, userTeamId)
    ) {
      stoppedForUserMatch = true;
      break;
    }
    const prevMd = current.matchday;
    current = simulateStage(current, ncId, override);
    override = null;
    if (current?.matchday === prevMd) break;
    changed = true;
  }

  return { cup: current as T, changed, stoppedForUserMatch };
};



