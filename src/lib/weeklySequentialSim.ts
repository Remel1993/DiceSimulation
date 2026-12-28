import {
  getExpectedCupMatchdayForWeek,
  getLatestExpectedCupMatchdayUpToWeek,
  getLeagueMatchdayForWeek,
  getSemanaCalendario,
  isWorldCupSeason
} from './seasonCalendar';
import { isCupTournamentFinished } from './seasonSync';
import { NATIONAL_CUP_CONFIGS, NATIONAL_CUP_IDS } from './nationalCups';
import { divTotalRounds, LEAGUE_IDS } from './leagueEngine';

export type WeeklySimCompetitionKey =
  | 'CHAMPIONS'
  | 'EUROPA_LEAGUE'
  | 'CONFERENCE_LEAGUE'
  | 'COPA_NACIONAL'
  | 'MUNDIAL'
  | 'LIGA';

export interface WeeklySimQueueStatus {
  pendingSteps: WeeklySimCompetitionKey[];
  nextStep: WeeklySimCompetitionKey | null;
  remainingAfterNext: WeeklySimCompetitionKey[];
  totalPendingCount: number;
  nextLabel: string;
  nextShortLabel: string;
  pendingLabels: string[];
}

export const COMPETITION_STEP_LABELS: Record<
  WeeklySimCompetitionKey,
  { label: string; shortLabel: string }
> = {
  CHAMPIONS: { label: 'Champions League', shortLabel: 'Champions' },
  EUROPA_LEAGUE: { label: 'Europa League', shortLabel: 'Europa' },
  CONFERENCE_LEAGUE: { label: 'Conference League', shortLabel: 'Conference' },
  COPA_NACIONAL: { label: 'Copa Nacional', shortLabel: 'Copa' },
  MUNDIAL: { label: 'Copa del Mundo', shortLabel: 'Mundial' },
  LIGA: { label: 'Liga Regular', shortLabel: 'Liga' }
};

export const WEEKLY_COMPETITION_ORDER: readonly WeeklySimCompetitionKey[] = [
  'CHAMPIONS',
  'EUROPA_LEAGUE',
  'CONFERENCE_LEAGUE',
  'COPA_NACIONAL',
  'MUNDIAL',
  'LIGA'
];

export const buildWeeklySimQueueStatus = (
  pendingSteps: WeeklySimCompetitionKey[]
): WeeklySimQueueStatus => {
  const ordered = WEEKLY_COMPETITION_ORDER.filter((key) =>
    pendingSteps.includes(key)
  );
  const nextStep = ordered[0] ?? null;
  const remainingAfterNext = ordered.slice(1);
  return {
    pendingSteps: ordered,
    nextStep,
    remainingAfterNext,
    totalPendingCount: ordered.length,
    nextLabel: nextStep ? COMPETITION_STEP_LABELS[nextStep].label : '',
    nextShortLabel: nextStep ? COMPETITION_STEP_LABELS[nextStep].shortLabel : '',
    pendingLabels: ordered.map((key) => COMPETITION_STEP_LABELS[key].label)
  };
};

export const resolveCareerWeeklyPendingQueue = ({
  userPendingCl,
  userPendingUel,
  userPendingNc,
  userPendingWc,
  userPendingLeague
}: {
  userPendingCl: boolean;
  userPendingUel: boolean;
  userPendingNc: boolean;
  userPendingWc: boolean;
  userPendingLeague: boolean;
}): WeeklySimQueueStatus => {
  const pending: WeeklySimCompetitionKey[] = [];
  if (userPendingCl) pending.push('CHAMPIONS');
  if (userPendingUel) pending.push('EUROPA_LEAGUE');
  if (userPendingNc) pending.push('COPA_NACIONAL');
  if (userPendingWc) pending.push('MUNDIAL');
  if (userPendingLeague) pending.push('LIGA');
  return buildWeeklySimQueueStatus(pending);
};

export const resolveGeneralWeeklyPendingQueue = ({
  comps,
  currentWeek,
  seasonNumber = 1,
  gameMode = 'technical'
}: {
  comps: Record<string, any>;
  currentWeek: number;
  seasonNumber?: number;
  gameMode?: 'technical' | 'worldcup';
}): WeeklySimQueueStatus => {
  const wk = Math.max(1, Number(currentWeek) || 1);
  if (wk > 42) return buildWeeklySimQueueStatus([]);

  const weekData = getSemanaCalendario(wk, seasonNumber);
  const wcAllowed = gameMode === 'worldcup' || isWorldCupSeason(seasonNumber);

  const hasChampions = Boolean(
    weekData?.fixtures?.some((f) => f.competicion === 'CHAMPIONS' && f.esPartido)
  );
  const hasEuropa = Boolean(
    weekData?.fixtures?.some(
      (f) => f.competicion === 'EUROPA_LEAGUE' && f.esPartido
    )
  );
  const hasNc = Boolean(
    weekData?.fixtures?.some(
      (f) => f.competicion === 'COPA_NACIONAL' && f.esPartido
    )
  );
  const hasWorldCup = Boolean(
    wcAllowed &&
      weekData?.fixtures?.some((f) => f.competicion === 'MUNDIAL' && f.esPartido)
  );
  const hasLeague = Boolean(
    weekData?.fixtures?.some((f) => f.competicion === 'LIGA' && f.esPartido)
  );

  const expClMd = getExpectedCupMatchdayForWeek('C1', wk);
  const latestExpCl = getLatestExpectedCupMatchdayUpToWeek('C1', wk);
  const latestExpUel = getLatestExpectedCupMatchdayUpToWeek('C3', wk);
  const latestExpUecl = getLatestExpectedCupMatchdayUpToWeek('C4', wk);
  const latestExpWc = wcAllowed
    ? getLatestExpectedCupMatchdayUpToWeek('C2', wk)
    : 0;
  const expLeagueMd = getLeagueMatchdayForWeek(wk);

  const pending: WeeklySimCompetitionKey[] = [];

  // 1. Champions League
  const c1 = comps?.['C1'];
  if (
    !isCupTournamentFinished(c1) &&
    latestExpCl > 0 &&
    (hasChampions || expClMd !== null || (c1?.matchday || 0) < latestExpCl) &&
    (c1?.matchday || 0) < latestExpCl
  ) {
    const hasTeamsOrSource = Boolean(
      c1?.teams?.length ||
        LEAGUE_IDS.some((lid) => (comps?.[lid]?.teams?.length || 0) > 0)
    );
    if (hasTeamsOrSource) {
      pending.push('CHAMPIONS');
    }
  }

  // 2. Europa League
  const c3 = comps?.['C3'];
  const isUelSwiss = Boolean(
    c3?.customFormat === 'swiss' ||
    c3?.format === 'swiss' ||
    c3?.phase === 'swiss' ||
    Array.isArray(c3?.swissSchedule)
  );
  const isClGroupsDone = !c1 || c1.phase !== 'groups' || (c1.matchday || 0) >= 6;
  const uelPhase = c3?.phase || 'Dieciseisavos';
  const isUelReady = isUelSwiss || uelPhase === 'Dieciseisavos' || isClGroupsDone;
  if (
    !isCupTournamentFinished(c3) &&
    latestExpUel > 0 &&
    isUelReady &&
    (c3?.matchday || 0) < latestExpUel
  ) {
    const hasTeamsOrSource = Boolean(
      c3?.teams?.length ||
        LEAGUE_IDS.some((lid) => (comps?.[lid]?.teams?.length || 0) > 0)
    );
    if (hasTeamsOrSource) {
      pending.push('EUROPA_LEAGUE');
    }
  }

  // 2b. Conference League
  const c4 = comps?.['C4'];
  if (
    !isCupTournamentFinished(c4) &&
    latestExpUecl > 0 &&
    (c4?.matchday || 0) < latestExpUecl
  ) {
    const hasTeamsOrSource = Boolean(
      c4?.teams?.length ||
        LEAGUE_IDS.some((lid) => (comps?.[lid]?.teams?.length || 0) > 0)
    );
    if (hasTeamsOrSource) {
      pending.push('CONFERENCE_LEAGUE');
    }
  }

  // 3. Copas Nacionales (NC1..NC8)
  const ncPending = NATIONAL_CUP_IDS.some((ncId) => {
    const expNc = getLatestExpectedCupMatchdayUpToWeek(ncId, wk);
    if (expNc <= 0 && !hasNc) return false;
    const nc = comps?.[ncId];
    if (isCupTournamentFinished(nc)) return false;
    const cfg = NATIONAL_CUP_CONFIGS[ncId];
    const hasCupOrParent = Boolean(
      nc?.teams?.length || comps?.[cfg.leagueId]?.teams?.length
    );
    if (!hasCupOrParent) return false;
    return expNc > 0 && (nc?.matchday || 0) < expNc;
  });
  if (ncPending) {
    pending.push('COPA_NACIONAL');
  }

  // 4. Copa del Mundo
  if (wcAllowed) {
    const c2 = comps?.['C2'];
    if (
      !c2?.inactiveForSeason &&
      !isCupTournamentFinished(c2) &&
      latestExpWc > 0 &&
      (hasWorldCup || (c2?.matchday || 0) < latestExpWc) &&
      (c2?.matchday || 0) < latestExpWc &&
      (c2?.teams?.length || 0) > 0
    ) {
      pending.push('MUNDIAL');
    }
  }

  // 5. Ligas Nacionales
  if ((hasLeague || !weekData) && expLeagueMd !== null && wk >= 3 && wk <= 40) {
    const anyLeaguePending = LEAGUE_IDS.some((compId) => {
      const comp = comps?.[compId];
      if (!comp || comp.type !== 'league') return false;
      return ([1, 2, 3] as const).some((div) => {
        const teams =
          div === 3 ? comp.teams3 : div === 2 ? comp.teams2 : comp.teams;
        const md =
          (div === 3
            ? comp.matchday3
            : div === 2
              ? comp.matchday2
              : comp.matchday) || 0;
        if (!Array.isArray(teams) || teams.length === 0) return false;
        const total = divTotalRounds(teams);
        return md < Math.min(expLeagueMd, total);
      });
    });
    if (anyLeaguePending) {
      pending.push('LIGA');
    }
  }

  return buildWeeklySimQueueStatus(pending);
};
