// Pure cup / knockout resolution helpers (penalties, finals, World Cup Semis -> TercerPuesto/Final)

export const hasValidDistinctPenalties = (match: any): boolean => {
  if (!match) return false;
  const { penH, penA } = match;
  if (penH === null || penH === undefined || penA === null || penA === undefined) {
    return false;
  }
  const nH = Number(penH);
  const nA = Number(penA);
  if (!Number.isFinite(nH) || !Number.isFinite(nA)) {
    return false;
  }
  return nH !== nA;
};

/**
 * Resolves the winning team ID of a single-leg or two-leg knockout match.
 * Never falls back to `aId` when tied without valid, distinct penalty scores.
 */
export const resolveKnockoutMatchWinnerId = (
  match: any,
  isTwoLegged: boolean = false
): number | string | null => {
  if (!match) return null;
  if (match.sh === null || match.sh === undefined || match.sa === null || match.sa === undefined) {
    return null;
  }
  if (isTwoLegged && (match.sh2 === null || match.sh2 === undefined || match.sa2 === null || match.sa2 === undefined)) {
    return null;
  }

  const totalH = isTwoLegged ? (Number(match.sh) || 0) + (Number(match.sh2) || 0) : Number(match.sh);
  const totalA = isTwoLegged ? (Number(match.sa) || 0) + (Number(match.sa2) || 0) : Number(match.sa);

  if (!Number.isFinite(totalH) || !Number.isFinite(totalA)) return null;
  if (totalH > totalA) return match.hId ?? null;
  if (totalA > totalH) return match.aId ?? null;

  if (hasValidDistinctPenalties(match)) {
    return Number(match.penH) > Number(match.penA) ? (match.hId ?? null) : (match.aId ?? null);
  }
  return null;
};

/**
 * Resolves the winning team object from a cup's Final match.
 * Returns null if the Final has not been played or ended tied without valid distinct penalties.
 */
export const resolveCupFinalWinnerTeam = (comp: any): any | null => {
  if (!comp) return null;
  const finalRaw = comp.bracket?.Final;
  const finalMatch = Array.isArray(finalRaw) ? finalRaw[0] : finalRaw;
  const winnerId = resolveKnockoutMatchWinnerId(finalMatch, false);
  if (winnerId === null || winnerId === undefined) return null;
  return (comp.teams || []).find((t: any) => t && t.id === winnerId) || null;
};

export interface PostSemisCupTransition {
  nextPhase: string;
  shouldAutoResolveThirdPlace: boolean;
  suppressEliminatedModal: boolean;
  autoSimNextUserTeamPool: 'winners' | 'finalists' | 'none';
}

/**
 * Determines the next phase, 3rd-place auto-resolution, and elimination-modal behavior
 * when finishing a knockout round in C2 (World Cup) or other cups.
 */
export const resolvePostSemisCupTransition = ({
  phase,
  isWorldCup,
  isStandaloneView,
  userTeamId,
  winners,
  losers
}: {
  phase: string;
  isWorldCup: boolean;
  isStandaloneView: boolean;
  userTeamId: number | string | null | undefined;
  winners: Array<number | string | null>;
  losers: Array<number | string | null>;
}): PostSemisCupTransition => {
  if (phase === 'Semis' && isWorldCup) {
    const userWonSemi = userTeamId != null && winners.includes(userTeamId);
    const userLostSemi = userTeamId != null && losers.includes(userTeamId);

    if (isStandaloneView && userWonSemi) {
      return {
        nextPhase: 'Final',
        shouldAutoResolveThirdPlace: true,
        suppressEliminatedModal: true,
        autoSimNextUserTeamPool: 'none'
      };
    }

    if (userLostSemi) {
      return {
        nextPhase: 'TercerPuesto',
        shouldAutoResolveThirdPlace: false,
        suppressEliminatedModal: true,
        autoSimNextUserTeamPool: 'none'
      };
    }

    return {
      nextPhase: 'TercerPuesto',
      shouldAutoResolveThirdPlace: false,
      suppressEliminatedModal: false,
      autoSimNextUserTeamPool: 'finalists'
    };
  }

  if (phase === 'TercerPuesto') {
    return {
      nextPhase: 'Final',
      shouldAutoResolveThirdPlace: false,
      suppressEliminatedModal: true,
      autoSimNextUserTeamPool: 'finalists'
    };
  }

  return {
    nextPhase: phase,
    shouldAutoResolveThirdPlace: false,
    suppressEliminatedModal: false,
    autoSimNextUserTeamPool: 'winners'
  };
};

export interface CupKnockoutUserOverrideInput {
  homeId: number | string;
  awayId: number | string;
  sh: number;
  sa: number;
  penH?: number | null;
  penA?: number | null;
}

export interface ResolvedCupKnockoutMatchScores {
  /** Goals scored in this leg by bracket slot `m.hId` */
  matchSh: number;
  /** Goals scored in this leg by bracket slot `m.aId` */
  matchSa: number;
  /** Penalty shootout score for bracket slot `m.hId` */
  penH: number | null;
  /** Penalty shootout score for bracket slot `m.aId` */
  penA: number | null;
}

/**
 * Maps a user match override (which uses actual leg home/away teams: e.g. in a 2nd leg `isVuelta`,
 * `homeId === m.aId` and `awayId === m.hId`) back onto canonical bracket slots (`m.hId` / `m.aId`).
 */
export const resolveCupKnockoutUserOverride = (
  bracketMatch: { hId: number | string; aId: number | string },
  userOverride: CupKnockoutUserOverrideInput
): ResolvedCupKnockoutMatchScores => {
  const hSlotIsOverrideHome = bracketMatch.hId === userOverride.homeId;
  const aSlotIsOverrideHome = bracketMatch.aId === userOverride.homeId;

  const matchSh = hSlotIsOverrideHome ? userOverride.sh : userOverride.sa;
  const matchSa = aSlotIsOverrideHome ? userOverride.sh : userOverride.sa;
  const penH = hSlotIsOverrideHome ? (userOverride.penH ?? null) : (userOverride.penA ?? null);
  const penA = aSlotIsOverrideHome ? (userOverride.penH ?? null) : (userOverride.penA ?? null);

  return { matchSh, matchSa, penH, penA };
};

