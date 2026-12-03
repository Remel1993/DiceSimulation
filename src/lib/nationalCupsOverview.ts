import {
  NATIONAL_CUP_CONFIGS,
  NATIONAL_CUP_IDS,
  NATIONAL_CUP_PHASES,
  NationalCupConfig,
  NationalCupId,
  NationalCupPhase,
  NationalCupTeamSummary,
  ncPhaseLabel,
  resolveNationalCupMatchForTeam
} from './nationalCups';
import {
  getExpectedCupMatchdayForWeek,
  getLatestExpectedCupMatchdayUpToWeek,
  getNextNationalCupWeek,
  isNationalCupMatchWeek,
  NATIONAL_CUP_MATCH_WEEKS
} from './seasonCalendar';
import { isCupTournamentFinished } from './seasonSync';
import { resolveCupFinalWinnerTeam, resolveKnockoutMatchWinnerId } from './cupProgression';

export const NATIONAL_CUP_STAGE_ORDER = [
  'PrimeraRonda',
  'Dieciseisavos',
  'Octavos',
  'Cuartos',
  'Semis',
  'Final'
] as const;

export type NationalCupActiveStage = (typeof NATIONAL_CUP_STAGE_ORDER)[number];

export interface NationalCupOverviewItem {
  id: NationalCupId;
  config: NationalCupConfig;
  leagueName: string;
  comp: any | null;
  isStarted: boolean;
  isFinished: boolean;
  isDateActiveForCup: boolean;
  phase: string;
  phaseLabel: string;
  completedRounds: number;
  totalRounds: number;
  teamsCount: number;
  teams: any[];
  byes: number[];
  champion: any | null;
  runnerUp: any | null;
  userStatus: NationalCupTeamSummary | null;
  isUserCup: boolean;
}

export interface NationalCupsOverviewSummary {
  items: NationalCupOverviewItem[];
  startedCount: number;
  finishedCount: number;
  pendingThisWeekCount: number;
  nextWeek: number | null;
  isMatchWeek: boolean;
  badgeLabel: string;
}

const countCompletedRounds = (comp: any): number => {
  if (!comp) return 0;
  if (isCupTournamentFinished(comp)) return 6;
  const md = Number(comp.matchday || 0);
  if (md > 0) return Math.min(6, md);
  let count = 0;
  for (const stage of NATIONAL_CUP_STAGE_ORDER) {
    const raw = comp.bracket?.[stage];
    const matches = Array.isArray(raw) ? raw : raw ? [raw] : [];
    if (
      matches.length > 0 &&
      matches.every(
        (m: any) =>
          m &&
          m.sh !== null &&
          m.sh !== undefined &&
          m.sa !== null &&
          m.sa !== undefined
      )
    ) {
      count += 1;
    } else {
      break;
    }
  }
  return count;
};

const resolveCupRunnerUpTeam = (comp: any, winner: any): any | null => {
  if (!comp || !winner) return null;
  const finalRaw = comp.bracket?.Final;
  const finalMatch = Array.isArray(finalRaw) ? finalRaw[0] : finalRaw;
  if (!finalMatch) return null;
  const winnerId = resolveKnockoutMatchWinnerId(finalMatch, false) ?? winner.id;
  const runnerUpId =
    finalMatch.hId === winnerId ? finalMatch.aId : finalMatch.hId;
  if (runnerUpId == null) return null;
  return (comp.teams || []).find((t: any) => t.id === runnerUpId) || null;
};

const countLeagueClubPool = (leagueComp: any): number => {
  if (!leagueComp) return 0;
  return (
    (Array.isArray(leagueComp.teams) ? leagueComp.teams.length : 0) +
    (Array.isArray(leagueComp.teams2) ? leagueComp.teams2.length : 0) +
    (Array.isArray(leagueComp.teams3) ? leagueComp.teams3.length : 0)
  );
};

export const getNationalCupsOverview = ({
  comps,
  currentWeek = 1,
  careerActive = false,
  careerNcId = null,
  careerTeamName = null,
  careerTeamId = null
}: {
  comps: Record<string, any>;
  currentWeek?: number;
  careerActive?: boolean;
  careerNcId?: string | null;
  careerTeamName?: string | null;
  careerTeamId?: number | null;
}): NationalCupsOverviewSummary => {
  const wk = Math.max(1, Number(currentWeek) || 1);
  const isMatchWeek = isNationalCupMatchWeek(wk);
  const nextWeek = getNextNationalCupWeek(wk);

  let startedCount = 0;
  let finishedCount = 0;
  let pendingThisWeekCount = 0;

  const items: NationalCupOverviewItem[] = NATIONAL_CUP_IDS.map((ncId) => {
    const config = NATIONAL_CUP_CONFIGS[ncId];
    const comp = comps?.[ncId] || null;
    const leagueComp = comps?.[config.leagueId] || null;
    const leagueName = leagueComp?.name || config.country;
    const isStarted = Boolean(comp && Array.isArray(comp.teams) && comp.teams.length > 0);
    const isFinished = Boolean(isStarted && isCupTournamentFinished(comp));
    const latestExp = getLatestExpectedCupMatchdayUpToWeek(ncId, wk);
    const md = comp?.matchday || 0;
    const isDateActiveForCup = Boolean(
      !isFinished && latestExp > 0 && md < latestExp
    );

    if (isStarted) startedCount += 1;
    if (isFinished) finishedCount += 1;
    if (isDateActiveForCup) pendingThisWeekCount += 1;

    const phase = isStarted ? comp.phase || 'PrimeraRonda' : 'PrimeraRonda';
    const phaseLabel = isFinished
      ? 'Campeón'
      : isStarted
        ? ncPhaseLabel(phase)
        : 'Inicia S.6';
    const completedRounds = isStarted ? countCompletedRounds(comp) : 0;
    const teams: any[] = isStarted ? comp.teams : [];
    const teamsCount = isStarted ? teams.length : countLeagueClubPool(leagueComp);
    const byes: number[] = Array.isArray(comp?.bracket?.byeTeamIds)
      ? comp.bracket.byeTeamIds
      : [];
    const champion = isFinished ? resolveCupFinalWinnerTeam(comp) : null;
    const runnerUp = isFinished ? resolveCupRunnerUpTeam(comp, champion) : null;
    const isUserCup = Boolean(careerActive && careerNcId === ncId);
    const userStatus =
      isUserCup && isStarted
        ? resolveNationalCupMatchForTeam(comp, careerTeamName, careerTeamId)
        : null;

    return {
      id: ncId,
      config,
      leagueName,
      comp,
      isStarted,
      isFinished,
      isDateActiveForCup,
      phase,
      phaseLabel,
      completedRounds,
      totalRounds: 6,
      teamsCount,
      teams,
      byes,
      champion,
      runnerUp,
      userStatus,
      isUserCup
    };
  });

  let badgeLabel = '8 Copas';
  if (finishedCount === NATIONAL_CUP_IDS.length) {
    badgeLabel = '8/8 Fin';
  } else if (pendingThisWeekCount > 0) {
    const activePhase = items.find((i) => i.isDateActiveForCup)?.phase;
    badgeLabel =
      activePhase === 'PrimeraRonda'
        ? '1ª Ronda'
        : activePhase === 'Dieciseisavos'
          ? '1/16'
          : activePhase === 'Final'
            ? 'Final'
            : activePhase || 'En juego';
  } else if (startedCount > 0 && nextWeek) {
    badgeLabel = `S.${nextWeek}`;
  } else if (nextWeek) {
    badgeLabel = `S.${nextWeek}`;
  }

  return {
    items,
    startedCount,
    finishedCount,
    pendingThisWeekCount,
    nextWeek,
    isMatchWeek,
    badgeLabel
  };
};

export const getNationalCupStageWeek = (phase: NationalCupActiveStage): number => {
  const idx = NATIONAL_CUP_STAGE_ORDER.indexOf(phase);
  return NATIONAL_CUP_MATCH_WEEKS[idx] ?? 6;
};

export const getNationalCupExpectedMatchday = (week: number): number | null =>
  getExpectedCupMatchdayForWeek('NC1', week);

export type { NationalCupPhase };
export { NATIONAL_CUP_PHASES };
