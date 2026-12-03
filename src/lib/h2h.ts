export interface H2HRecentMatch {
  season: number;
  competition: string;
  phase?: string;
  isHome: boolean;
  myGf: number;
  myGa: number;
  result: 'W' | 'D' | 'L';
  myPen?: number | null;
  rivalPen?: number | null;
}

export interface H2HHighlight {
  diff: number;
  score: string;
  season: number;
  competition: string;
}

export interface H2HRecord {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  bestWin: H2HHighlight | null;
  worstLoss: H2HHighlight | null;
  recent: H2HRecentMatch[];
}

export interface H2HRecordInput {
  teamName: string;
  rivalName: string;
  myGf: number;
  myGa: number;
  isHome: boolean;
  season: number;
  competition: string;
  phase?: string;
  myPen?: number | null;
  rivalPen?: number | null;
}

const MAX_RECENT_H2H = 5;

export const normalizeH2HName = (name?: string | null): string => {
  if (!name || typeof name !== 'string') return '';
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
};

export const makeH2HKey = (teamName?: string | null, rivalName?: string | null): string => {
  const a = normalizeH2HName(teamName);
  const b = normalizeH2HName(rivalName);
  if (!a || !b) return '';
  return `${a}::${b}`;
};

export const EMPTY_H2H_RECORD: H2HRecord = {
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  gf: 0,
  ga: 0,
  bestWin: null,
  worstLoss: null,
  recent: []
};

export const recordH2HMatch = (
  prevMap: Record<string, H2HRecord> | null | undefined,
  input: H2HRecordInput
): Record<string, H2HRecord> => {
  const baseMap = prevMap && typeof prevMap === 'object' ? prevMap : {};
  const key = makeH2HKey(input.teamName, input.rivalName);
  if (!key) return baseMap;

  const myGf = Math.max(0, Number(input.myGf) || 0);
  const myGa = Math.max(0, Number(input.myGa) || 0);
  const result: 'W' | 'D' | 'L' = myGf > myGa ? 'W' : myGf < myGa ? 'L' : 'D';
  const prev = baseMap[key] || EMPTY_H2H_RECORD;
  const diff = myGf - myGa;
  const scoreStr = `${myGf}-${myGa}`;
  const season = Number(input.season) || 1;
  const competition = input.competition || 'Liga';

  let bestWin = prev.bestWin || null;
  if (diff > 0) {
    const isBetter =
      !bestWin ||
      diff > bestWin.diff ||
      (diff === bestWin.diff && myGf > Number(bestWin.score.split('-')[0] || 0));
    if (isBetter) {
      bestWin = { diff, score: scoreStr, season, competition };
    }
  }

  let worstLoss = prev.worstLoss || null;
  if (diff < 0) {
    const absDiff = Math.abs(diff);
    const isWorse =
      !worstLoss ||
      absDiff > worstLoss.diff ||
      (absDiff === worstLoss.diff && myGa > Number(worstLoss.score.split('-')[1] || 0));
    if (isWorse) {
      worstLoss = { diff: absDiff, score: scoreStr, season, competition };
    }
  }

  const entry: H2HRecentMatch = {
    season,
    competition,
    ...(input.phase ? { phase: input.phase } : {}),
    isHome: Boolean(input.isHome),
    myGf,
    myGa,
    result,
    ...(input.myPen !== null && input.myPen !== undefined ? { myPen: input.myPen } : {}),
    ...(input.rivalPen !== null && input.rivalPen !== undefined ? { rivalPen: input.rivalPen } : {})
  };

  const nextRecord: H2HRecord = {
    played: (prev.played || 0) + 1,
    wins: (prev.wins || 0) + (result === 'W' ? 1 : 0),
    draws: (prev.draws || 0) + (result === 'D' ? 1 : 0),
    losses: (prev.losses || 0) + (result === 'L' ? 1 : 0),
    gf: (prev.gf || 0) + myGf,
    ga: (prev.ga || 0) + myGa,
    bestWin,
    worstLoss,
    recent: [entry, ...(Array.isArray(prev.recent) ? prev.recent : [])].slice(0, MAX_RECENT_H2H)
  };

  return {
    ...baseMap,
    [key]: nextRecord
  };
};

const COMP_LABEL_MAP: Record<string, string> = {
  C1: 'Champions League',
  C3: 'Europa League',
  C2: 'Copa del Mundo'
};

/**
 * Fallback de solo lectura para partidas iniciadas antes de activar career.h2h:
 * reconstruye enfrentamientos de la temporada en curso desde comps[id].history / history2.
 */
export const extractCurrentSeasonH2HFromComps = (
  allComps: Record<string, any> | null | undefined,
  teamName?: string | null,
  rivalName?: string | null,
  currentSeason = 1
): H2HRecord => {
  if (!allComps || !teamName || !rivalName) return EMPTY_H2H_RECORD;
  const normMy = normalizeH2HName(teamName);
  const normRival = normalizeH2HName(rivalName);
  if (!normMy || !normRival) return EMPTY_H2H_RECORD;

  let acc: Record<string, H2HRecord> = {};
  const compIds = Object.keys(allComps);

  for (const compId of compIds) {
    const comp = allComps[compId];
    if (!comp) continue;
    const compLabel = COMP_LABEL_MAP[compId] || comp.name || 'Liga';

    const scanPool = (teamsPool: any[], historyList: any[]) => {
      if (!Array.isArray(teamsPool) || !Array.isArray(historyList) || historyList.length === 0) return;
      const myTeam = teamsPool.find((t: any) => normalizeH2HName(t?.name) === normMy);
      const rivalTeam = teamsPool.find((t: any) => normalizeH2HName(t?.name) === normRival);
      if (!myTeam || !rivalTeam) return;

      // history está ordenada más reciente primero -> recorremos de más antigua a más reciente
      for (let i = historyList.length - 1; i >= 0; i--) {
        const round = historyList[i];
        const results = Array.isArray(round?.results) ? round.results : [];
        for (const r of results) {
          if (!r || r.sh == null || r.sa == null) continue;
          const isMyHome = r.hId === myTeam.id && r.aId === rivalTeam.id;
          const isMyAway = r.aId === myTeam.id && r.hId === rivalTeam.id;
          if (!isMyHome && !isMyAway) continue;

          const myGf = isMyHome ? Number(r.sh) : Number(r.sa);
          const myGa = isMyHome ? Number(r.sa) : Number(r.sh);
          const hasPens = r.penH != null && r.penA != null;
          acc = recordH2HMatch(acc, {
            teamName,
            rivalName,
            myGf,
            myGa,
            isHome: isMyHome,
            season: currentSeason,
            competition: compLabel,
            phase: typeof round?.day === 'string' ? round.day : undefined,
            myPen: hasPens ? (isMyHome ? Number(r.penH) : Number(r.penA)) : null,
            rivalPen: hasPens ? (isMyHome ? Number(r.penA) : Number(r.penH)) : null
          });
        }
      }
    };

    scanPool(comp.teams || [], comp.history || []);
    if (Array.isArray(comp.teams2) && Array.isArray(comp.history2)) {
      scanPool(comp.teams2, comp.history2);
    }
    if (Array.isArray(comp.teams3) && Array.isArray(comp.history3)) {
      scanPool(comp.teams3, comp.history3);
    }
  }

  return acc[makeH2HKey(teamName, rivalName)] || EMPTY_H2H_RECORD;
};

export const getH2HSummary = (
  h2hMap: Record<string, H2HRecord> | null | undefined,
  teamName?: string | null,
  rivalName?: string | null,
  fallbackComps?: Record<string, any> | null,
  currentSeason = 1
): H2HRecord => {
  const key = makeH2HKey(teamName, rivalName);
  if (!key) return EMPTY_H2H_RECORD;
  const stored = h2hMap && typeof h2hMap === 'object' ? h2hMap[key] : null;
  if (stored && stored.played > 0) {
    return {
      ...EMPTY_H2H_RECORD,
      ...stored,
      recent: Array.isArray(stored.recent) ? stored.recent : []
    };
  }
  if (fallbackComps) {
    return extractCurrentSeasonH2HFromComps(fallbackComps, teamName, rivalName, currentSeason);
  }
  return EMPTY_H2H_RECORD;
};

export const computeH2HStreakLabel = (recent: H2HRecentMatch[] | null | undefined): string | null => {
  if (!Array.isArray(recent) || recent.length === 0) return null;
  const first = recent[0]?.result;
  if (!first) return null;

  let sameCount = 0;
  for (const m of recent) {
    if (m.result === first) sameCount++;
    else break;
  }

  if (sameCount >= 2) {
    if (first === 'W') return `${sameCount} victorias seguidas`;
    if (first === 'L') return `${sameCount} derrotas seguidas`;
    return `${sameCount} empates seguidos`;
  }

  let unbeaten = 0;
  for (const m of recent) {
    if (m.result !== 'L') unbeaten++;
    else break;
  }
  if (unbeaten >= 2) return `${unbeaten} partidos invicto`;

  let winless = 0;
  for (const m of recent) {
    if (m.result !== 'W') winless++;
    else break;
  }
  if (winless >= 2) return `${winless} sin ganar`;

  return null;
};
